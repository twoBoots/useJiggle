# Proposal: `useJiggle` Core Composable & Library Scaffolding

## Summary
Scaffold the `jigggle` TypeScript/Vue 3 library package (repository: `twoBoots/jiggle`; npm, Vite library mode, Vitest, Oxc) and implement the `useJiggle` Vue composable built on `@vueuse/core`'s `useDeviceMotion` utility to measure and detect when a mobile user jiggles their phone (the physical mobile equivalent of a mouse rage click or rage shake).

## Motivation
Desktop analytics and UX libraries commonly detect user frustration via "rage clicks" or rapid mouse shaking. On mobile devices, users express the same frustration by jiggling or shaking their phone. While `@vueuse/core` provides low-level reactive access to device accelerometers (`useDeviceMotion`), translating raw 3-axis acceleration streams into reliable "rage jiggle" detection requires:
- Distinguishing rapid oscillatory jiggles from single drops/bumps or normal walking.
- Computing a normalized jiggle intensity score and tracking jiggle bursts with cooldowns.
- Handling SSR environments, unsupported browsers, and iOS 13+ `DeviceMotionEvent.requestPermission()` user-gesture requirements.

`jigggle` packages this into a zero-friction, tree-shakeable Vue 3 composable (`useJiggle`).

## Scope

### In Scope
- **Package Scaffolding**: `package.json` (ESM + TypeScript declarations, `vue` & `@vueuse/core` peer dependencies), `tsconfig.json` (strict), Vite library build config, Vitest test + v8 coverage config (>80% target), and Oxc (`oxlint` / `oxfmt`) lint/format scripts.
- **Pure Signal-Processing Core**: Deterministic, framework-independent jiggle detector that processes timestamped 3-axis acceleration samples, counts rapid direction reversals above a threshold within a rolling window, computes normalized intensity (`0..1`), and enforces burst cooldown/quiet-timeout semantics.
- **`useJiggle` Vue Composable**: Built on `@vueuse/core`'s `useDeviceMotion`, exposing:
  - Reactive state: `isJiggling`, `intensity`, `count`, `isSupported`, `permissionState`
  - Controls: `requestPermission()`, `reset()`
  - Lifecycle callbacks (via options): `onJiggle`, `onJiggleStart`, `onJiggleEnd`
  - Automatic cleanup via Vue scope disposal (`tryOnScopeDispose`).

### Out of Scope
- Nuxt module auto-import wrapper (can be a follow-up track).
- Demo playground web app / documentation site.
- Non-Vue framework adapters.

## Success Criteria
- `npm test` runs Vitest with >80% statement/branch/function/line coverage across all source modules.
- `npm run build` outputs tree-shakeable ESM bundle + `.d.ts` type declarations via Vite library mode.
- `npm run lint` passes with zero Oxc errors.
- All requirements in `spec-deltas/jiggle-detection/spec.md` are verified by deterministic unit tests.
