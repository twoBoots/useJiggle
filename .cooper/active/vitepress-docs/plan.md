# Implementation Plan: VitePress Documentation Site (`vitepress-docs`)

## Phase 1: VitePress Foundation & Tech Stack Update
- [x] Task: Update Tech Stack Definition (3e64698)
  - [x] Sub-task: Document VitePress and GitHub Pages in `.cooper/definition/tech-stack.md`
- [x] Task: Install & Configure VitePress in `docs/` (ff10139)
  - [x] Sub-task: Add `vitepress` devDependency and `docs:dev`, `docs:build`, `docs:preview` scripts to `package.json`
  - [x] Sub-task: Add `docs/.vitepress/cache` and `docs/.vitepress/dist` to `.gitignore`
  - [x] Sub-task: Create `docs/.vitepress/config.ts` with `base: '/useJiggle/'`, navigation, sidebar, and Vite alias for `jigggle`
  - [x] Sub-task: Create `docs/.vitepress/theme/index.ts` extending VitePress `DefaultTheme`
- [x] Task: Phase 1 Verification & Checkpoint [checkpoint: 5e6b620]

## Phase 2: Documentation Content (Landing, Guides, API, Examples)
- [x] Task: Author Landing Page & Core Guides (bf0bec4)
  - [x] Sub-task: Write `docs/index.md` (Hero, CTAs, feature highlights)
  - [x] Sub-task: Write `docs/guide/getting-started.md` (Installation, peer dependencies, quick start)
  - [x] Sub-task: Write `docs/guide/api.md` (Full API reference for `useJiggle`, `createJiggleDetector`, permission helpers, `DEFAULT_JIGGLE_OPTIONS`, and TypeScript types)
  - [x] Sub-task: Write `docs/guide/ios-and-ssr.md` (iOS 13+ `requestPermission()` flow, SSR/Nuxt safety, fallback behavior)
  - [x] Sub-task: Write `docs/guide/examples.md` (Rage-shake feedback modal, analytics tracking, threshold tuning recipes)
- [x] Task: Phase 2 Verification & Checkpoint [checkpoint: f7d3d41]

## Phase 3: Interactive Live Playground & Simulator (TDD)
- [x] Task: Jiggle Burst Simulator Helper (`docs/components/simulator.ts`) (7838385)
  - [x] Sub-task: Write unit tests in `tests/docs/simulator.test.ts` covering jiggle burst triggering `useJiggle`, single bump non-trigger, and cancellation cleanup (Red)
  - [x] Sub-task: Implement `simulateJiggleBurst` in `docs/components/simulator.ts` (Green)
  - [x] Sub-task: Refactor & verify >80% coverage and passing lint/typecheck (Refactor)
- [x] Task: Interactive Playground Component (`docs/components/JigglePlayground.vue` & `docs/playground.md`) (ca9aff9)
  - [x] Sub-task: Implement `JigglePlayground.vue` with live `useJiggle` bindings, reactive option controls, iOS permission button, simulated jiggle/bump triggers, intensity meter, event log, and reset action
  - [x] Sub-task: Register `JigglePlayground` in `docs/.vitepress/theme/index.ts` and create `docs/playground.md`
  - [x] Sub-task: Verify `npm run docs:build` compiles cleanly with zero SSR or link errors
- [x] Task: Phase 3 Verification & Checkpoint [checkpoint: cc5d521]

## Phase 4: GitHub Pages Deployment Workflow & Final Verification
- [x] Task: GitHub Actions Pages Workflow (7897ab1)
  - [x] Sub-task: Create `.github/workflows/deploy-docs.yml` to build `docs/.vitepress/dist` and deploy via `actions/deploy-pages@v4` on pushes to `main` and `workflow_dispatch`
  - [x] Sub-task: Verify full suite (`CI=true npm test`, `npm run typecheck`, `npm run lint`, `npm run build`, `npm run docs:build`)
- [x] Task: Phase 4 Verification & Checkpoint [checkpoint: 66f0f2f]
