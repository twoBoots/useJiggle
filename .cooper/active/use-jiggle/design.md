# Technical Design: `useJiggle` Core Composable

## Architecture Overview

To keep sensor math 100% deterministic, fast, and trivially testable while staying idiomatic to VueUse, the library is split into three focused layers:

```mermaid
flowchart LR
    DM["@vueuse/core useDeviceMotion"] --> UJ["useJiggle (Vue Composable)"]
    PERM["DeviceMotionEvent.requestPermission"] --> UJ
    UJ --> DET["JiggleDetector (Pure Signal Engine)"]
    DET --> UJ
    UJ --> OUT["Reactive State & Callbacks"]
```

1. **Pure Signal Engine (`src/detector.ts`)**:
   - Stateless/stateful TypeScript class or factory (`createJiggleDetector`) with zero DOM or Vue dependencies.
   - Accepts timestamped 3-axis acceleration samples `{ x, y, z, timestamp }`.
   - Computes dominant-axis sign transitions (direction reversals) and rolling-window oscillation energy.
2. **Permission & Environment Adapter (`src/permission.ts`)**:
   - SSR-safe feature detection (`typeof window !== 'undefined' && 'DeviceMotionEvent' in window`).
   - Detects whether `DeviceMotionEvent.requestPermission` exists (iOS 13+ Safari).
   - Maps to `JigglePermissionState = 'prompt' | 'granted' | 'denied' | 'unsupported'`.
3. **Vue Composable (`src/useJiggle.ts`)**:
   - Wraps `@vueuse/core`'s `useDeviceMotion({ window })` and feeds linear acceleration (`acceleration`, falling back to high-pass filtered `accelerationIncludingGravity` when `acceleration` axes are `null`) into `JiggleDetector`.
   - Manages quiet-period timeout (to transition `isJiggling` back to `false` and fire `onJiggleEnd` when motion stops) and cleans up timers on scope disposal (`tryOnScopeDispose`).

## Signal Processing Algorithm (`JiggleDetector`)

### Inputs & Acceleration Fallback
- Prefer linear `acceleration` (`x`, `y`, `z` in m/s²).
- If linear `acceleration` is `null` (common on some mobile browsers/devices), apply a simple first-order high-pass filter (`alpha = 0.8`) on `accelerationIncludingGravity` to strip the static 9.81 m/s² gravity vector.

### Oscillation & Direction-Reversal Detection
1. **Per-sample magnitude**: `mag = Math.hypot(ax, ay, az)`.
2. **Threshold gating**: Samples with `mag < threshold` (default `12` m/s²) do not register as active jiggle peaks.
3. **Direction reversal counting**:
   - Track the signed projection along the active dominant axis (the axis with largest `|a|` above threshold) or dot product with the previous peak vector (`prevVec · currVec < 0`).
   - Using vector dot-product sign reversal (`dot(prevPeak, currSample) < 0`) makes detection **orientation-independent** (works whether the user jiggles left-right, up-down, or diagonally).
   - Record each reversal timestamp in a rolling buffer pruned to `[now - windowMs, now]` (default `windowMs = 600` ms).
4. **Intensity calculation**:
   - `intensity` is a normalized `number` in `[0, 1]` derived from the ratio of current reversal rate and peak magnitude relative to `minReversals` and `maxIntensityAcceleration` (clamped to `[0, 1]`), decaying to `0` when jiggling ends.
5. **State transitions & Cooldown**:
   - When `reversalsInWindow >= minReversals` (default `4` reversals within `600` ms):
     - If not currently jiggling and not in cooldown (`now - lastTriggerAt >= cooldownMs`, default `1000` ms):
       - Transition `isJiggling = true`, increment `count`, record `lastTriggerAt = now`, emit `onJiggleStart` and `onJiggle`.
     - While already jiggling, update `intensity` and refresh the quiet timer (`quietTimeoutMs`, default `350` ms).
   - When no qualifying reversals occur for `quietTimeoutMs`:
     - Transition `isJiggling = false`, reset `intensity = 0`, emit `onJiggleEnd`.

## Public API Contract (`src/types.ts` & `src/index.ts`)

```ts
export type JigglePermissionState = 'prompt' | 'granted' | 'denied' | 'unsupported'

export interface JiggleEvent {
  intensity: number
  count: number
  reversals: number
  timestamp: number
}

export interface UseJiggleOptions {
  /** Minimum acceleration magnitude (m/s²) to count a jiggle impulse. Default: 12 */
  threshold?: number
  /** Rolling time window (ms) in which reversals are counted. Default: 600 */
  windowMs?: number
  /** Minimum direction reversals within windowMs to trigger jiggle. Default: 4 */
  minReversals?: number
  /** Minimum delay (ms) between distinct jiggle triggers. Default: 1000 */
  cooldownMs?: number
  /** Quiet period (ms) after last peak before isJiggling becomes false. Default: 350 */
  quietTimeoutMs?: number
  /** Custom Window instance (useful for iframes/testing). */
  window?: Window
  /** Fired once when a jiggle burst is triggered. */
  onJiggle?: (event: JiggleEvent) => void
  /** Fired when isJiggling transitions from false to true. */
  onJiggleStart?: (event: JiggleEvent) => void
  /** Fired when isJiggling transitions from true to false. */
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
```

## Module Layout

```
src/
├── index.ts          # Public barrel exports (useJiggle, createJiggleDetector, types)
├── types.ts          # Shared TypeScript interfaces & defaults
├── detector.ts       # Pure signal-processing & oscillation engine
├── permission.ts     # SSR-safe DeviceMotion support & iOS permission helper
└── useJiggle.ts      # Vue 3 composable integrating @vueuse/core useDeviceMotion
tests/
├── detector.test.ts
├── permission.test.ts
└── useJiggle.test.ts
```

## Build & Tooling Configuration
- **Vite (`vite.config.ts`)**: Library mode (`src/index.ts`), ESM output (`dist/index.mjs`), externalizing `vue` and `@vueuse/core`, generating `.d.ts` declarations (`vite-plugin-dts` or `tsc --emitDeclarationOnly`).
- **Vitest (`vitest.config.ts` or in `vite.config.ts`)**: `happy-dom` or `jsdom` environment for `useJiggle` tests, `@vitest/coverage-v8` with 80%+ thresholds.
- **Oxc**: `oxlint` for linting and `oxfmt` (or `oxlint --fix`) configured in `package.json` scripts.
