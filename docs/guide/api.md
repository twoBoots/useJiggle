# API Reference

All public functions, constants, and TypeScript types are exported from the package root `jigggle`.

## `useJiggle(options?)`

Reactive Vue 3 composable that binds `@vueuse/core`'s `useDeviceMotion` to a jiggle detector instance and cleans up pending timers automatically when the enclosing Vue effect scope is disposed.

```ts
function useJiggle(options?: UseJiggleOptions): UseJiggleReturn
```

### `UseJiggleOptions`

Extends `JiggleDetectorOptions` with window injection and lifecycle callbacks:

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `threshold` | `number` | `12` | Minimum linear acceleration magnitude (m/s²) required for a sample to qualify as a peak impulse. |
| `windowMs` | `number` | `600` | Rolling time window (ms) in which qualifying direction reversals are counted. |
| `minReversals` | `number` | `4` | Minimum direction reversals within `windowMs` required to trigger a jiggle burst. |
| `cooldownMs` | `number` | `1000` | Minimum delay (ms) between distinct jiggle burst triggers. |
| `quietTimeoutMs` | `number` | `350` | Quiet period (ms) after the last qualifying peak before `isJiggling` returns to `false`. |
| `window` | `Window` | Global `window` | Custom `Window` instance (useful for iframes, tests, or explicit `undefined` in SSR). |
| `onJiggle` | `(event: JiggleEvent) => void` | `undefined` | Fired once when a jiggle burst triggers (`count` increments). |
| `onJiggleStart` | `(event: JiggleEvent) => void` | `undefined` | Fired when `isJiggling` transitions from `false` to `true`. |
| `onJiggleEnd` | `(event: JiggleEvent) => void` | `undefined` | Fired when `isJiggling` transitions from `true` to `false` after `quietTimeoutMs`. |

### `UseJiggleReturn`

| Property | Type | Description |
| --- | --- | --- |
| `isJiggling` | `Readonly<Ref<boolean>>` | `true` while an active jiggle burst is ongoing. |
| `intensity` | `Readonly<Ref<number>>` | Normalized jiggle intensity in `[0, 1]` while jiggling (`0` when idle). |
| `count` | `Readonly<Ref<number>>` | Total number of detected jiggle bursts since initialization or last `reset()`. |
| `isSupported` | `Readonly<Ref<boolean>>` | Whether `DeviceMotionEvent` is available on the target window. |
| `permissionState` | `Readonly<Ref<JigglePermissionState>>` | Current motion sensor permission state (`'prompt'`, `'granted'`, `'denied'`, or `'unsupported'`). |
| `requestPermission` | `() => Promise<JigglePermissionState>` | Requests iOS 13+ `DeviceMotionEvent.requestPermission()` if applicable and updates `permissionState`. |
| `reset` | `() => void` | Cancels active quiet timers and resets `isJiggling`, `intensity`, `count`, and internal detector state. |

---

## `DEFAULT_JIGGLE_OPTIONS`

Default configuration values used by both `useJiggle` and `createJiggleDetector`:

```ts
export const DEFAULT_JIGGLE_OPTIONS: Required<JiggleDetectorOptions> = {
  threshold: 12,
  windowMs: 600,
  minReversals: 4,
  cooldownMs: 1000,
  quietTimeoutMs: 350,
}
```

---

## `createJiggleDetector(options?)`

Framework-agnostic, pure TypeScript state machine powering `useJiggle`. Useful for unit testing, Web Workers, or non-Vue integrations.

```ts
function createJiggleDetector(options?: JiggleDetectorOptions): JiggleDetector
```

```ts
import { createJiggleDetector } from 'jigggle'

const detector = createJiggleDetector({ threshold: 14, minReversals: 4 })

const result = detector.push({
  acceleration: { x: 18, y: 0, z: 0 },
  timestamp: Date.now(),
})

if (result.triggered && result.event) {
  console.log('Triggered:', result.event)
}

// Periodically check whether quietTimeoutMs has elapsed
const quiet = detector.checkQuiet(Date.now())
if (quiet.ended) {
  console.log('Jiggle ended')
}
```

### `JiggleDetector` Methods

| Method | Signature | Description |
| --- | --- | --- |
| `push` | `(sample: AccelerationSample) => JigglePushResult` | Evaluates an acceleration sample and returns transition flags and event payload. |
| `checkQuiet` | `(now: number) => JiggleQuietResult` | Ends the active jiggle if `now - lastPeakAt >= quietTimeoutMs`. |
| `getState` | `() => JiggleDetectorState` | Returns a snapshot `{ isJiggling, intensity, count }`. |
| `reset` | `() => void` | Resets all detector counters, reversal history, cooldown, and gravity estimate. |

---

## Permission & Support Helpers

Standalone helpers exported for custom permission UIs or preflight checks:

### `detectMotionSupport(targetWindow)`

```ts
function detectMotionSupport(targetWindow: Window | undefined): boolean
```

Returns `true` when `targetWindow` is defined and exposes `DeviceMotionEvent`.

### `getInitialPermissionState(targetWindow)`

```ts
function getInitialPermissionState(targetWindow: Window | undefined): JigglePermissionState
```

- Returns `'unsupported'` when `DeviceMotionEvent` is unavailable.
- Returns `'prompt'` when `DeviceMotionEvent.requestPermission` is a function (iOS 13+ Safari).
- Returns `'granted'` when `DeviceMotionEvent` exists without `requestPermission` (Android / desktop browsers).

### `requestMotionPermission(targetWindow)`

```ts
function requestMotionPermission(targetWindow: Window | undefined): Promise<JigglePermissionState>
```

Calls `DeviceMotionEvent.requestPermission()` when present and normalizes the outcome to `'granted'`, `'denied'`, or `'unsupported'`. Catches rejected promises (for example, when called outside a user gesture) and returns `'denied'`.

---

## Exported TypeScript Types

```ts
export type JigglePermissionState = 'prompt' | 'granted' | 'denied' | 'unsupported'

export interface AccelerationVector {
  x: number | null
  y: number | null
  z: number | null
}

export interface AccelerationSample {
  /** Linear acceleration without gravity (m/s²), if provided by the device. */
  acceleration?: AccelerationVector | null
  /** Acceleration including gravity (m/s²), used as high-pass fallback when linear acceleration is unavailable. */
  accelerationIncludingGravity?: AccelerationVector | null
  /** Sample timestamp in milliseconds. */
  timestamp: number
}

export interface JiggleEvent {
  /** Normalized jiggle intensity in the range [0, 1]. */
  intensity: number
  /** Total number of detected jiggle bursts since initialization or last reset. */
  count: number
  /** Number of qualifying direction reversals in the active rolling window. */
  reversals: number
  /** Timestamp (ms) when the event occurred. */
  timestamp: number
}

export interface JiggleDetectorOptions {
  threshold?: number
  windowMs?: number
  minReversals?: number
  cooldownMs?: number
  quietTimeoutMs?: number
}

export interface UseJiggleOptions extends JiggleDetectorOptions {
  window?: Window
  onJiggle?: (event: JiggleEvent) => void
  onJiggleStart?: (event: JiggleEvent) => void
  onJiggleEnd?: (event: JiggleEvent) => void
}

export interface UseJiggleReturn {
  isJiggling: Readonly<Ref<boolean>>
  intensity: Readonly<Ref<number>>
  count: Readonly<Ref<number>>
  isSupported: Readonly<Ref<boolean>>
  permissionState: Readonly<Ref<JigglePermissionState>>
  requestPermission: () => Promise<JigglePermissionState>
  reset: () => void
}

export interface JiggleDetectorState {
  isJiggling: boolean
  intensity: number
  count: number
}

export interface JigglePushResult {
  started: boolean
  triggered: boolean
  ended: boolean
  event: JiggleEvent | null
}

export interface JiggleQuietResult {
  ended: boolean
  event: JiggleEvent | null
}

export interface JiggleDetector {
  push: (sample: AccelerationSample) => JigglePushResult
  checkQuiet: (now: number) => JiggleQuietResult
  getState: () => JiggleDetectorState
  reset: () => void
}
```
