# Getting Started

`jigggle` exports the `useJiggle` Vue 3 composable and the framework-agnostic `createJiggleDetector` engine for detecting phone jiggles (physical rage shakes) via `DeviceMotionEvent`.

## Installation

Install `jigggle` with its peer dependencies (`vue` and `@vueuse/core`):

::: code-group

```bash [npm]
npm install jigggle @vueuse/core vue
```

```bash [pnpm]
pnpm add jigggle @vueuse/core vue
```

```bash [yarn]
yarn add jigggle @vueuse/core vue
```

:::

### Peer Dependencies

| Package | Required Version |
| --- | --- |
| `vue` | `^3.4.0` |
| `@vueuse/core` | `>=11.0.0` |

## Quick Start

Call `useJiggle()` inside `<script setup>` to track jiggle state, intensity, and iOS motion permission:

```vue
<script setup lang="ts">
import { useJiggle } from 'jigggle'

const {
  isJiggling,
  intensity,
  count,
  isSupported,
  permissionState,
  requestPermission,
  reset,
} = useJiggle({
  onJiggle(event) {
    console.log(`Jiggle #${event.count} detected (intensity: ${event.intensity.toFixed(2)})`)
  },
})
</script>

<template>
  <div>
    <button v-if="permissionState === 'prompt'" @click="requestPermission">
      Enable Motion Sensors
    </button>

    <p>Supported: {{ isSupported }}</p>
    <p>Permission: {{ permissionState }}</p>
    <p>Jiggling: {{ isJiggling }}</p>
    <p>Intensity: {{ Math.round(intensity * 100) }}%</p>
    <p>Total Count: {{ count }}</p>

    <button @click="reset">Reset Counter</button>
  </div>
</template>
```

## How Detection Works

`useJiggle` tracks **oscillation reversals** rather than single magnitude spikes:

1. Each `DeviceMotionEvent` sample resolves to linear acceleration (`acceleration`, or high-pass filtered `accelerationIncludingGravity` when linear acceleration is unavailable).
2. Samples with 3D Euclidean magnitude (`Math.hypot(x, y, z)`) at or above `threshold` (default `12` m/s²) are compared against the previous peak vector.
3. A negative dot product with the previous peak records a direction reversal inside the rolling `windowMs` interval (default `600` ms).
4. Once `minReversals` (default `4`) accumulate within the window and outside `cooldownMs` (default `1000` ms), `isJiggling` becomes `true`, `count` increments, and `intensity` updates in `[0, 1]`.
5. After `quietTimeoutMs` (default `350` ms) without a qualifying peak, `isJiggling` returns to `false`, `intensity` resets to `0`, and `onJiggleEnd` fires.

## Next Steps

- [API Reference](/guide/api) - options, helpers, and TypeScript types
- [iOS Permissions & SSR](/guide/ios-and-ssr) - Safari permission prompts, Nuxt/SSR guards, and gravity fallback
- [Examples & Recipes](/guide/examples) - feedback modal, analytics tracking, and threshold presets
- [Live Playground](/playground) - test live sensors or desktop simulation
