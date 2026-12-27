# Product Definition: `jigggle` (`useJiggle`)

## Vision
`jigggle` (repository: `twoBoots/jiggle`) provides a lightweight, reactive Vue 3 composable (`useJiggle`) built on VueUse's device motion / accelerometer utilities to measure and detect when a user jiggles or shakes their phone — the physical mobile counterpart to a mouse rage click or rage shake.

## Target Audience
- **Vue 3 & Nuxt Developers**: Teams building mobile web applications who want to detect physical user frustration (rage jiggles) without writing raw accelerometer signal-processing logic.
- **UX & Product Engineers**: Teams triggering contextual recovery flows, bug/feedback prompts, analytics events, or playful interactions in response to phone jiggles.

## Core Capabilities & Initial Scope
- **Jiggle Detection & Measurement (`useJiggle`)**: Reactive composable consuming accelerometer/device-motion data (`@vueuse/core`'s `useDeviceMotion`) to compute jiggle intensity/energy, detect burst or sustained jiggle gestures, and expose reactive state (e.g., `isJiggling`, `intensity`, `jiggleCount`) and callbacks with configurable thresholds, windows, and cooldowns.
- **Browser & Permission Resilience**: Graceful fallback in unsupported environments (SSR, desktop browsers, missing `DeviceMotionEvent`), ergonomic support for iOS 13+ `DeviceMotionEvent.requestPermission()`, and automatic listener cleanup on component unmount.
- **Ergonomic Vue Library DX**: Strict TypeScript definitions, tree-shakeable ESM library build via Vite, and minimal runtime footprint (`vue` and `@vueuse/core` as peer dependencies).

## Quality & Non-Functional Goals
- **Deterministic Testability**: >80% unit test coverage using simulated device-motion event streams in Vitest.
- **Performance**: Minimal per-event allocation and computation overhead on high-frequency accelerometer streams (60Hz+).
- **Reliability & Safety**: SSR-safe by default, zero memory leaks on unmount, and predictable behavior across mobile Safari, Chrome, and desktop browsers.
