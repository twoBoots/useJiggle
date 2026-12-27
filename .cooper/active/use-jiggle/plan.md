# Implementation Plan: `useJiggle` Core Composable (`use-jiggle`)

## Phase 1: Package Scaffolding & Tooling
- [x] Task: Initialize npm package, TypeScript, Vite library build, Vitest, and Oxc (441a95e)
  - [x] Sub-task: Create `package.json` with `vue` and `@vueuse/core` peer dependencies, Vite, Vitest (`@vitest/coverage-v8`, `happy-dom`), TypeScript, and Oxc (`oxlint`, `oxfmt`) dev dependencies and scripts (`test`, `test:coverage`, `build`, `lint`, `format`, `typecheck`)
  - [x] Sub-task: Configure `tsconfig.json` (strict mode, ESM, declaration output) and `vite.config.ts` (library mode + Vitest coverage thresholds >80%)
  - [x] Sub-task: Install dependencies (`npm install`) and verify `npm run lint`, `npm run typecheck`, and `CI=true npm test` run cleanly
- [x] Task: Phase 1 Verification & Checkpoint [checkpoint: 7823ddd]

## Phase 2: Pure Signal Engine & Permission Adapter
- [x] Task: Shared Types & Defaults (`src/types.ts`) (ff2f4fc)
  - [x] Sub-task: Define `JigglePermissionState`, `JiggleEvent`, `AccelerationSample`, `UseJiggleOptions`, `UseJiggleReturn`, and `DEFAULT_JIGGLE_OPTIONS`
- [x] Task: Oscillation & Intensity Signal Engine (`src/detector.ts`) (d8e7f21)
  - [x] Sub-task: Write unit tests in `tests/detector.test.ts` covering rapid reversals, single bumps, sub-threshold motion, 3-axis orientation independence, gravity high-pass fallback, normalized intensity, quiet timeout, cooldown suppression, and reset (Red)
  - [x] Sub-task: Implement `createJiggleDetector` in `src/detector.ts` to pass all detector tests (Green)
  - [x] Sub-task: Refactor `src/detector.ts` and verify >80% coverage and zero Oxc lint warnings (Refactor)
- [x] Task: SSR-Safe Support & iOS Permission Adapter (`src/permission.ts`) (7e287a7)
  - [x] Sub-task: Write unit tests in `tests/permission.test.ts` covering SSR (`window` undefined), unsupported browsers, standard browsers (`granted`), and iOS `DeviceMotionEvent.requestPermission()` (`prompt` -> `granted` / `denied` / error handling) (Red)
  - [x] Sub-task: Implement `detectMotionSupport`, `getInitialPermissionState`, and `requestMotionPermission` in `src/permission.ts` (Green)
  - [x] Sub-task: Refactor `src/permission.ts` and verify >80% coverage and zero Oxc lint warnings (Refactor)
- [x] Task: Phase 2 Verification & Checkpoint [checkpoint: 54dc234]

## Phase 3: `useJiggle` Composable & Library Build
- [x] Task: `useJiggle` Vue 3 Composable (`src/useJiggle.ts`) (e40f497)
  - [x] Sub-task: Write unit tests in `tests/useJiggle.test.ts` covering `@vueuse/core` `useDeviceMotion` integration, reactive `isJiggling` / `intensity` / `count`, `onJiggle` / `onJiggleStart` / `onJiggleEnd` callbacks, quiet timer expiration, `requestPermission()`, `reset()`, SSR safety, and Vue effect scope disposal cleanup (Red)
  - [x] Sub-task: Implement `useJiggle` in `src/useJiggle.ts` wrapping `@vueuse/core`'s `useDeviceMotion` and `tryOnScopeDispose` (Green)
  - [x] Sub-task: Refactor `src/useJiggle.ts` and verify >80% coverage and zero Oxc lint warnings (Refactor)
- [x] Task: Public Barrel Exports & Library Build (`src/index.ts`) (9e16f60)
  - [x] Sub-task: Export `useJiggle`, `createJiggleDetector`, `DEFAULT_JIGGLE_OPTIONS`, and all public TypeScript types from `src/index.ts`
  - [x] Sub-task: Verify `npm run build` outputs tree-shakeable ESM bundle + `.d.ts` declarations, `npm run lint` passes, and `CI=true npm run test:coverage` exceeds 80% across all modules
- [x] Task: Phase 3 Verification & Checkpoint [checkpoint: 9942037]
