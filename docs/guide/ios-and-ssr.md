# iOS Permissions & SSR

Motion sensor APIs differ across iOS Safari, Android browsers, desktop browsers, and SSR runtimes. `useJiggle` tracks support and permission state explicitly so components can gate sensor access without throwing.

## iOS 13+ Permission Flow

iOS 13+ Safari requires `DeviceMotionEvent.requestPermission()` to be called directly inside a **user gesture** (such as a button `@click` handler). Calling it on mount or outside a user interaction rejects and resolves to `'denied'`.

`useJiggle` checks `DeviceMotionEvent.requestPermission` on initialisation and sets `permissionState`:

| Environment | Initial `permissionState` | Behaviour |
| --- | --- | --- |
| iOS 13+ Safari (`requestPermission` present) | `'prompt'` | Wait for a button tap and call `requestPermission()`. |
| Android Chrome / browsers without `requestPermission` | `'granted'` | Motion events stream immediately when `DeviceMotionEvent` is supported. |
| Unsupported browser or SSR (`window` undefined) | `'unsupported'` | `isSupported` is `false`; no listeners are attached. |

### Recommended Permission Pattern

Render an activation button when `permissionState === 'prompt'`, and display a settings recovery message when `permissionState === 'denied'`:

```vue
<script setup lang="ts">
import { useJiggle } from 'jigggle'

const { isSupported, permissionState, requestPermission, isJiggling } = useJiggle()

async function enableShake() {
  const result = await requestPermission()
  if (result === 'denied') {
    // Direct the user to Safari / Site Settings to re-enable motion access
    console.warn('Motion sensor permission was denied.')
  }
}
</script>

<template>
  <div v-if="isSupported">
    <button v-if="permissionState === 'prompt'" @click="enableShake">
      Enable Shake Detection
    </button>
    <p v-else-if="permissionState === 'denied'">
      Motion access was denied. Re-enable Motion &amp; Orientation Access in browser settings.
    </p>
    <p v-else>
      {{ isJiggling ? 'Shaking!' : 'Shake your phone to test.' }}
    </p>
  </div>
</template>
```

::: tip HTTPS Requirement
Mobile browsers only expose `DeviceMotionEvent` in **secure contexts** (`https://` or `http://localhost`). Serve over HTTPS when testing via a local LAN IP on a phone.
:::

## SSR & Nuxt Safety

`useJiggle` guards all `window` and `DeviceMotionEvent` access during SSR (including Nuxt 3 and VitePress static builds):

- When `typeof window === 'undefined'` (or `options.window` is `undefined`), `isSupported` initialises to `false` and `permissionState` initialises to `'unsupported'`.
- `useDeviceMotion` runs only when both `targetWindow` and `isSupported.value` are truthy, preventing SSR reference errors and leaked listeners.
- Calling `requestPermission()` during SSR resolves to `'unsupported'`.

In Nuxt apps, wrap UI that depends on `isSupported` or `permissionState` in `<ClientOnly>` to prevent hydration mismatches between `'unsupported'` (server) and `'prompt'`/`'granted'` (client).

## Gravity-Included Acceleration Fallback

Some devices omit `DeviceMotionEvent.acceleration` (linear acceleration without gravity) and only populate `DeviceMotionEvent.accelerationIncludingGravity` (which includes a constant `~9.81 m/s²` gravity vector).

`createJiggleDetector()` handles both:

1. If `sample.acceleration` has at least one numeric axis (`x`, `y`, or `z`), it is used directly.
2. Otherwise, if `sample.accelerationIncludingGravity` has numeric axes, a high-pass filter (`alpha = 0.8`) estimates and subtracts gravity:
   - The first gravity-only sample seeds the baseline gravity estimate and outputs `{ x: 0, y: 0, z: 0 }`.
   - Subsequent samples subtract the smoothed gravity vector so holding the phone steady at any angle does not trigger false positives.
