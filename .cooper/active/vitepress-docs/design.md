# Design: VitePress Documentation Site (`vitepress-docs`)

## Architecture Overview
The documentation site is built with **VitePress** inside the root `docs/` directory and consumes the local library directly via a Vite alias (`jigggle` -> `../src/index.ts`) so interactive examples and the playground always execute against the live source without requiring a prior library build step.

```
docs/
├── .vitepress/
│   ├── config.ts                 # VitePress site config (base: '/useJiggle/', nav, sidebar, Vite alias)
│   └── theme/
│       └── index.ts              # DefaultTheme extension registering global playground components
├── components/
│   ├── JigglePlayground.vue      # Interactive live + simulated playground component
│   └── simulator.ts              # Pure helper generating synthetic oscillation DeviceMotionEvent bursts
├── guide/
│   ├── getting-started.md        # Installation, basic usage, peer dependencies
│   ├── api.md                    # Complete API reference for useJiggle, detector, permissions, types
│   ├── ios-and-ssr.md            # iOS 13+ requestPermission() flow, SSR/Nuxt safety, browser support
│   └── examples.md               # Practical recipes (rage-shake feedback modal, analytics, tuning)
├── playground.md                 # Dedicated page hosting <JigglePlayground />
└── index.md                      # Home / landing page (hero + features)

.github/
└── workflows/
    └── deploy-docs.yml           # Build & deploy docs/.vitepress/dist to GitHub Pages on push to main
```

## Key Technical Decisions

### 1. VitePress Configuration & Base Path
- `base: '/useJiggle/'` matching the repository `twoBoots/useJiggle` on GitHub Pages.
- Vite resolve alias mapping `'jigggle'` to `fileURLToPath(new URL('../../src/index.ts', import.meta.url))` so docs components import directly from `'jigggle'` just like end users.
- Clean URLs (`cleanUrls: true`) and standard top navigation (`Guide`, `API`, `Examples`, `Playground`) plus structured sidebar.

### 2. Interactive Live Playground (`JigglePlayground.vue` + `simulator.ts`)
- **Reactive Controls**: Sliders / numeric inputs for `threshold`, `windowMs`, `minReversals`, `cooldownMs`, and `quietTimeoutMs` (initialized from `DEFAULT_JIGGLE_OPTIONS`). Because `useJiggle` reads options on setup, changing options re-instantiates a nested effect scope (or keys the inner composable wrapper) cleanly so users immediately see parameter changes take effect.
- **Live Status Display**: Visual jiggle indicator (animated shake feedback when `isJiggling` is `true`), normalized `intensity` meter (`0%–100%`), `count` badge, `isSupported` & `permissionState` status pills, recent event log, and `Reset` button.
- **iOS Permission Action**: When `permissionState === 'prompt'`, display a prominent "Enable Motion Sensors" button calling `requestPermission()`.
- **Desktop Simulator (`simulator.ts`)**:
  - Exports a pure, testable `simulateJiggleBurst(targetWindow, options)` helper that dispatches a timed sequence of alternating positive/negative `DeviceMotionEvent` (or `Event` fallback with `acceleration` property in environments lacking `DeviceMotionEvent` constructor) impulses across the target `window`.
  - Supports triggering a **Valid Jiggle Burst** (alternating impulses above threshold) and a **Single Bump** (isolated spike that demonstrates false-positive rejection).
  - Returns a cancel/cleanup handle so timers are cleared on component unmount.

### 3. Tech Stack & Quality Gates
- Update `.cooper/definition/tech-stack.md` to record **VitePress** for documentation and **GitHub Pages** for docs hosting.
- Add `vitepress` as a `devDependency` in `package.json`, along with `docs:dev`, `docs:build`, and `docs:preview` npm scripts.
- Add `docs/.vitepress/cache` and `docs/.vitepress/dist` to `.gitignore`.
- Ensure `npm run docs:build` succeeds cleanly with zero broken links or SSR hydration errors (playground wrapped in `<ClientOnly>` or SSR-safe via `useJiggle`'s built-in SSR guard).
- Write Vitest unit tests in `tests/docs/simulator.test.ts` covering `simulateJiggleBurst` (valid burst triggers `useJiggle`, single bump does not trigger, cleanup cancels pending timers) to maintain >80% coverage.

### 4. GitHub Actions Deployment (`.github/workflows/deploy-docs.yml`)
- Triggers on `push` to `main` and `workflow_dispatch`.
- Permissions: `contents: read`, `pages: write`, `id-token: write`.
- Concurrency group `pages` with `cancel-in-progress: false`.
- Jobs:
  1. `build`: checkout, setup Node 20 with npm cache, `npm ci`, `npm run docs:build`, `actions/upload-pages-artifact` pointing to `docs/.vitepress/dist`.
  2. `deploy`: uses `github-pages` environment and `actions/deploy-pages@v4`.
