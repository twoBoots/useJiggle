---
layout: home

hero:
  name: useJiggle
  text: Reactive Phone Jiggle & Rage-Shake Detection for Vue 3
  tagline: Oscillation-based accelerometer detection built on @vueuse/core — distinguish intentional jiggles from single bumps, with iOS 13+ permissions and SSR safety out of the box.
  actions:
    - theme: brand
      text: Get Started
      link: /guide/getting-started
    - theme: alt
      text: Try Live Playground
      link: /playground
    - theme: alt
      text: API Reference
      link: /guide/api

features:
  - title: Oscillation-Based Detection
    details: Counts directional reversals inside a rolling time window rather than simple magnitude spikes, rejecting single drops or table bumps.
  - title: iOS 13+ & SSR Ready
    details: Built-in permission state tracking, user-gesture requestPermission() helper, and safe undefined-window guards for Nuxt and SSR.
  - title: Normalized Intensity & Lifecycle
    details: Exposes reactive isJiggling, intensity (0–1), and count refs alongside onJiggleStart, onJiggle, and onJiggleEnd callbacks.
  - title: Pure Headless Core
    details: Powered by createJiggleDetector() with zero DOM dependencies and a gravity-filtering fallback when linear acceleration is unavailable.
---
