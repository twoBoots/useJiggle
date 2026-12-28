# Examples & Recipes

Practical patterns for integrating `useJiggle` into Vue 3 applications.

## Rage-Shake Feedback Modal

Open a bug report or feedback dialog whenever a user vigorously shakes their phone, while respecting iOS permissions:

```vue
<script setup lang="ts">
import { ref } from 'vue'
import { useJiggle } from 'jigggle'

const showFeedbackModal = ref(false)
const lastIntensity = ref(0)

const { permissionState, requestPermission } = useJiggle({
  threshold: 14,
  minReversals: 4,
  cooldownMs: 3000,
  onJiggle(event) {
    lastIntensity.value = event.intensity
    showFeedbackModal.value = true
  },
})
</script>

<template>
  <button v-if="permissionState === 'prompt'" @click="requestPermission">
    Enable Shake-to-Report
  </button>

  <dialog :open="showFeedbackModal">
    <h3>Something not working?</h3>
    <p>Shake detected at {{ Math.round(lastIntensity * 100) }}% intensity.</p>
    <textarea placeholder="Describe what happened..." />
    <button @click="showFeedbackModal = false">Close</button>
  </dialog>
</template>
```

## Analytics & Frustration Tracking

Track shake bursts and total shake duration using `onJiggleStart` and `onJiggleEnd`:

```ts
import { useJiggle } from 'jigggle'

let burstStartedAt: number | null = null

export function useRageShakeAnalytics(track: (name: string, props: Record<string, unknown>) => void) {
  return useJiggle({
    onJiggleStart(event) {
      burstStartedAt = event.timestamp
      track('rage_shake_started', {
        intensity: event.intensity,
        count: event.count,
      })
    },
    onJiggleEnd(event) {
      const durationMs = burstStartedAt !== null ? event.timestamp - burstStartedAt : 0
      burstStartedAt = null
      track('rage_shake_ended', {
        count: event.count,
        reversals: event.reversals,
        durationMs,
      })
    },
  })
}
```

## Tuning Sensitivity Thresholds

Adjust `threshold`, `windowMs`, `minReversals`, `cooldownMs`, and `quietTimeoutMs` to fit your gesture feel:

### Gentle Wrist Flick (Easy to Trigger)

```ts
const jiggle = useJiggle({
  threshold: 8,
  windowMs: 700,
  minReversals: 3,
  cooldownMs: 800,
  quietTimeoutMs: 300,
})
```

### Vigorous Rage Shake (High False-Positive Rejection)

```ts
const jiggle = useJiggle({
  threshold: 18,
  windowMs: 500,
  minReversals: 5,
  cooldownMs: 2000,
  quietTimeoutMs: 400,
})
```

### Option Tuning Cheat Sheet

| Goal | Adjustment |
| --- | --- |
| Require harder shakes | Increase `threshold` (e.g., `12` → `18`) |
| Require sustained shaking | Increase `minReversals` (e.g., `4` → `6`) |
| Allow slower back-and-forth motion | Increase `windowMs` (e.g., `600` → `900`) |
| Prevent rapid repeat triggers | Increase `cooldownMs` (e.g., `1000` → `3000`) |
| Keep `isJiggling` active longer after stopping | Increase `quietTimeoutMs` (e.g., `350` → `600`) |
