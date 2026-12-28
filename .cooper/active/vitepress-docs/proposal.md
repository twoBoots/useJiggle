# Proposal: VitePress Documentation Site (`vitepress-docs`)

## Rationale
`jigggle` (`useJiggle`) provides a reactive Vue 3 composable for oscillation-based phone jiggle detection, but currently lacks a developer-facing documentation site. Developers adopting `useJiggle` need clear installation instructions, API reference documentation, iOS 13+ permission and SSR guidance, real-world usage recipes, and an interactive playground to test detection parameters both on mobile devices (live accelerometer) and desktop browsers (simulated jiggle bursts).

## User Benefit
- **Fast Onboarding**: A polished landing page and Getting Started guide let Vue 3 and Nuxt developers integrate `useJiggle` in minutes.
- **Interactive Tuning**: A live playground lets developers feel how `threshold`, `windowMs`, `minReversals`, `cooldownMs`, and `quietTimeoutMs` affect `isJiggling`, `intensity`, and `count` using either a real phone accelerometer or a desktop burst simulator.
- **Production Confidence**: Dedicated documentation for iOS 13+ `DeviceMotionEvent.requestPermission()`, SSR safety, and practical recipes (rage-shake feedback modal, analytics) prevents common integration pitfalls.
- **Always Up-to-Date Hosting**: Automated GitHub Actions deployment to GitHub Pages ensures documentation stays in sync with `main`.

## Scope Boundaries

### In Scope
- VitePress site living in root `docs/` with `docs:dev`, `docs:build`, and `docs:preview` scripts in `package.json`.
- Landing / Home page with hero, quick actions, and feature highlights.
- Guide pages: Getting Started, API Reference (`useJiggle`, `createJiggleDetector`, permission helpers, types, `DEFAULT_JIGGLE_OPTIONS`), and iOS Permissions & SSR.
- Examples / Recipes page (rage-shake feedback modal, analytics tracking, custom threshold tuning).
- Interactive Live Playground Vue component supporting both real mobile `DeviceMotionEvent` streams (with iOS permission request button) and a desktop jiggle burst simulator dispatching synthetic `DeviceMotionEvent` oscillation sequences.
- Unit tests for the playground's simulation helper and interactive component behavior using Vitest + happy-dom.
- GitHub Actions workflow (`.github/workflows/deploy-docs.yml`) to build and deploy `docs/.vitepress/dist` to GitHub Pages on pushes to `main`.
- Updating `.cooper/definition/tech-stack.md` to document VitePress as the documentation framework.

### Out of Scope
- Changes to the core `useJiggle` detection algorithm or public library exports in `src/`.
- Multi-language (i18n) documentation translations.
- Custom domain DNS configuration (uses standard GitHub Pages path `/useJiggle/`).
