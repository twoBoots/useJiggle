# Capability Specification Delta: Documentation Site (`documentation-site`)

## Requirements

+### Requirement: VitePress Documentation Site Structure & Build
+The repository MUST provide a VitePress documentation site located in the root `docs/` directory with `docs:dev`, `docs:build`, and `docs:preview` scripts defined in `package.json`.
+The documentation site MUST include a landing page, a Getting Started guide, an API Reference covering all public exports of `jigggle`, an iOS Permissions & SSR guide, an Examples & Recipes page, and an Interactive Playground page.
+The documentation site MUST build cleanly into `docs/.vitepress/dist` with zero SSR errors or broken internal links, configured with base path `/useJiggle/`.
+
+#### Scenario: Production documentation build succeeds
+GIVEN the repository dependencies are installed
+WHEN `npm run docs:build` is executed
+THEN the command MUST exit with code `0`
+AND static HTML assets MUST be generated in `docs/.vitepress/dist` including the landing page, guide pages, examples page, and playground page
+
+#### Scenario: Complete public API coverage
+GIVEN a developer visits the API Reference page
+WHEN they inspect the documented symbols
+THEN the page MUST document `useJiggle`, `createJiggleDetector`, `detectMotionSupport`, `getInitialPermissionState`, `requestMotionPermission`, `DEFAULT_JIGGLE_OPTIONS`, and all exported TypeScript interfaces and option defaults
+
+### Requirement: Interactive Jiggle Playground & Desktop Simulator
+The documentation site MUST provide an interactive playground that connects to real `DeviceMotionEvent` accelerometer streams on supported mobile devices and exposes an explicit permission request control when `permissionState` is `'prompt'`.
+The playground MUST also provide a desktop simulator capable of dispatching synthetic alternating acceleration bursts to trigger `useJiggle` detection and isolated single-bump impulses to demonstrate false-positive rejection.
+The playground MUST display live `isJiggling`, `intensity`, `count`, `isSupported`, and `permissionState` values, allow adjusting `useJiggle` detection options, and provide a reset action.
+The simulator MUST clean up all pending timers when cancelled or when the enclosing component unmounts.
+
+#### Scenario: Simulated jiggle burst triggers live playground detection
+GIVEN the playground simulator helper is invoked in "jiggle" mode against a target window monitored by `useJiggle`
+WHEN the simulated oscillation sequence completes
+THEN `useJiggle` MUST detect the jiggle gesture (`isJiggling` becomes `true`, `count` increments by `1`, and `intensity` is greater than `0`)
+
+#### Scenario: Simulated single bump does not trigger detection
+GIVEN the playground simulator helper is invoked in "bump" mode against a target window monitored by `useJiggle`
+WHEN the single acceleration impulse is dispatched
+THEN `isJiggling` MUST remain `false`
+AND `count` MUST remain `0`
+
+#### Scenario: Cancelling a simulation stops pending impulses
+GIVEN a simulated jiggle burst has been started
+WHEN the returned cleanup function is invoked before subsequent impulses fire
+THEN no further synthetic motion events MUST be dispatched
+
+### Requirement: Automated GitHub Pages Deployment
+The repository MUST define a GitHub Actions workflow at `.github/workflows/deploy-docs.yml` that builds the VitePress documentation site and deploys `docs/.vitepress/dist` to GitHub Pages on pushes to `main` and via manual `workflow_dispatch`.
+
+#### Scenario: Workflow builds and deploys documentation on push to main
+GIVEN a commit is pushed to the `main` branch
+WHEN the `deploy-docs` GitHub Actions workflow runs
+THEN it MUST install dependencies, run `npm run docs:build`, upload `docs/.vitepress/dist` as a Pages artifact, and deploy it via `actions/deploy-pages`
