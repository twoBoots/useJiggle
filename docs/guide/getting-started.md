# Getting Started

`jigggle` provides the `useJiggle` Vue 3 composable and the framework-agnostic `createJiggleDetector` engine for detecting intentional phone jiggles (physical rage shakes) via the Web `DeviceMotionEvent` API.

## Installation

Install `jigggle` along with its peer dependencies `vue` and `@vueuse/core`:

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

Call `useJiggle()` inside a Vue `<script setup>` block to reactively observe device jiggles, intensity, and iOS motion permission state:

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

Unlike naive shake detectors that trigger on any acceleration spike above a threshold, `useJiggle` tracks **oscillation reversals**:

1. Each `DeviceMotionEvent` sample is converted to linear acceleration (`acceleration`, or high-pass filtered `accelerationIncludingGravity` when linear acceleration is unavailable).
2. Samples whose 3D Euclidean magnitude (`Math.hypot(x, y, z)`) meets or exceeds `threshold` (default `12` m/s²) are evaluated against the previous peak vector.
3. When the acceleration vector reverses direction (negative dot product with the previous peak), a reversal is recorded in a rolling `windowMs` window (default `600` ms).
4. Once `minReversals` (default `4`) reversals accumulate within the window (and outside `cooldownMs`, default `1000` ms), `isJiggling` transitions to `true`, `count` increments, and `intensity` is computed in `[0, 1]`.
5. After `quietTimeoutMs` (default `350` ms) with no qualifying peak, `isJiggling` returns to `false`, `intensity` resets to `0`, and `onJiggleEnd` fires.

## Next Steps

- Explore all options, helpers, and TypeScript types in the [API Reference](/guide/api).
- Learn how to handle Safari's permission prompt and Nuxt/SSR in [iOS Permissions & SSR](/guide/ios-and-ssr).
- See real-world patterns in [Examples & Recipes](/guide/examples).
- Experiment directly in your browser using the [Live Playground](/playground).
