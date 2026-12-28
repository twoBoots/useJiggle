# iOS Permissions & SSR

Mobile motion sensors behave differently across iOS Safari, Android browsers, desktop browsers, and server-side rendering (SSR) environments. `useJiggle` handles these differences safely out of the box.

## iOS 13+ Permission Flow

Starting with iOS 13, Safari requires an explicit call to `DeviceMotionEvent.requestPermission()` triggered directly inside a **user gesture** (such as a button `@click` handler). Calling it on mount or outside a user interaction will reject and resolve to `'denied'`.

`useJiggle` inspects `DeviceMotionEvent.requestPermission` on initialization and sets `permissionState` accordingly:

| Environment | Initial `permissionState` | Behavior |
| --- | --- | --- |
| iOS 13+ Safari (`requestPermission` present) | `'prompt'` | Wait for a button tap and call `requestPermission()`. |
| Android Chrome / browsers without `requestPermission` | `'granted'` | Motion events stream immediately when `DeviceMotionEvent` is supported. |
| Unsupported browser or SSR (`window` undefined) | `'unsupported'` | `isSupported` is `false`; no listeners are attached. |

### Recommended Permission Pattern

Render an explicit activation button whenever `permissionState === 'prompt'`, and handle `'denied'` gracefully:

```vue
<script setup lang="ts">
import { useJiggle } from 'jigggle'

const { isSupported, permissionState, requestPermission, isJiggling } = useJiggle()

async function enableShake() {
  const result = await requestPermission()
  if (result === 'denied') {
    // Guide the user to Safari / Site Settings if motion access was declined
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
Modern mobile browsers only expose `DeviceMotionEvent` in **secure contexts** (`https://` or `http://localhost`). When testing over a local Wi-Fi IP on your phone, serve your app over HTTPS.
:::

## SSR & Nuxt Safety

`useJiggle` guards all `window` and `DeviceMotionEvent` access so it can be imported and called safely during server-side rendering (including Nuxt 3 and VitePress static builds):

- When `typeof window === 'undefined'` (or `options.window` is `undefined`), `isSupported` initializes to `false` and `permissionState` initializes to `'unsupported'`.
- `useDeviceMotion` is only invoked when both `targetWindow` and `isSupported.value` are truthy, preventing SSR reference errors or leaked listeners.
- Calling `requestPermission()` during SSR resolves safely to `'unsupported'`.

If you are building a Nuxt app and want `isSupported` and `permissionState` to reflect client capabilities after hydration, initialize `useJiggle()` in a client-capable component or wrap UI indicators that depend on `window.DeviceMotionEvent` in `<ClientOnly>` to avoid hydration mismatches between `'unsupported'` (server) and `'prompt'`/`'granted'` (client).

## Gravity-Included Acceleration Fallback

Not all devices populate `DeviceMotionEvent.acceleration` (pure linear acceleration with gravity removed). Some devices only provide `DeviceMotionEvent.accelerationIncludingGravity`, which includes a steady `~9.81 m/s²` gravitational component.

`createJiggleDetector()` handles this automatically:

1. If `sample.acceleration` has at least one numeric axis (`x`, `y`, or `z`), it is used directly.
2. Otherwise, if `sample.accelerationIncludingGravity` has numeric axes, the detector applies a high-pass filter (`alpha = 0.8`) to estimate and subtract gravity:
   - The very first gravity-only sample seeds the baseline gravity estimate and yields `{ x: 0, y: 0, z: 0 }`.
   - Subsequent samples subtract the smoothed gravity estimate so holding the phone steady at any angle does not trigger false positives.
