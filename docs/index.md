---
layout: home

hero:
  name: useJiggle
  text: Reactive Phone Jiggle & Rage-Shake Detection for Vue 3
  tagline: Oscillation-based accelerometer detection built on @vueuse/core. Separates intentional jiggles from single bumps, with iOS 13+ permission handling and SSR guards.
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
    details: Counts direction reversals inside a rolling time window rather than single magnitude spikes, rejecting drops and table bumps.
  - title: iOS 13+ & SSR Ready
    details: Tracks permission state, exposes requestPermission() for user-gesture prompts, and guards window access for Nuxt and SSR.
  - title: Normalised Intensity & Lifecycle
    details: Exposes reactive isJiggling, intensity (0-1), and count refs alongside onJiggleStart, onJiggle, and onJiggleEnd callbacks.
  - title: Pure Headless Core
    details: Powered by createJiggleDetector() with zero DOM dependencies and a high-pass gravity fallback when linear acceleration is unavailable.
---
