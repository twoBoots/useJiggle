# Spec Delta: Jiggle Detection (`jiggle-detection`)

## Added Requirements

### Requirement: Oscillation-Based Jiggle Detection
+ The system MUST detect a jiggle gesture when rapid acceleration direction reversals exceeding the configured magnitude threshold occur at least `minReversals` times within the rolling `windowMs` interval.
+ Single isolated bumps or sustained unidirectional acceleration MUST NOT trigger a jiggle gesture.
+ Detection MUST be orientation-independent across all three accelerometer axes (`x`, `y`, `z`).

#### Scenario: Rapid back-and-forth phone jiggling triggers detection
+ GIVEN a `useJiggle` composable initialized with default options (`threshold: 12`, `windowMs: 600`, `minReversals: 4`)
+ WHEN the device receives at least 4 opposing acceleration impulses exceeding `12` m/s² within `600` ms
+ THEN `isJiggling` MUST become `true`
+ AND `count` MUST increment by `1`
+ AND `intensity` MUST be a normalized number greater than `0` and at most `1`
+ AND `onJiggleStart` and `onJiggle` callbacks MUST be invoked with the `JiggleEvent` payload

#### Scenario: Single bump or gentle handling does not trigger detection
+ GIVEN a `useJiggle` composable initialized with default options
+ WHEN the device receives a single acceleration spike of `20` m/s² followed by stillness, or continuous motion below `12` m/s²
+ THEN `isJiggling` MUST remain `false`
+ AND `count` MUST remain `0`
+ AND `onJiggle` MUST NOT be invoked

#### Scenario: Gravity-included acceleration fallback
+ GIVEN a device whose `DeviceMotionEvent.acceleration` values are `null` but `accelerationIncludingGravity` is populated
+ WHEN the device is rapidly jiggled back and forth
+ THEN the detector MUST filter out static gravity and detect the jiggle gesture normally

### Requirement: Quiet Period & Cooldown Control
+ The system MUST transition `isJiggling` back to `false` and reset `intensity` to `0` after no qualifying acceleration impulses arrive for `quietTimeoutMs`.
+ The system MUST invoke `onJiggleEnd` when `isJiggling` transitions from `true` to `false`.
+ The system MUST enforce `cooldownMs` so that rapid consecutive triggers do not increment `count` again until the cooldown period has elapsed.

#### Scenario: Jiggle ends after quiet timeout
+ GIVEN `isJiggling` is currently `true`
+ WHEN `quietTimeoutMs` elapses without any new qualifying direction reversals
+ THEN `isJiggling` MUST transition to `false`
+ AND `intensity` MUST reset to `0`
+ AND `onJiggleEnd` MUST be invoked once

#### Scenario: Cooldown suppresses duplicate triggers
+ GIVEN a jiggle gesture was just triggered and `cooldownMs` is `1000` ms
+ WHEN the jiggle ends and another jiggle burst occurs within `1000` ms of the previous trigger
+ THEN `count` MUST NOT increment again until at least `1000` ms have elapsed since the previous trigger

### Requirement: Browser Support, SSR Safety & iOS Permission Handling
+ The composable MUST NOT throw when executed in SSR environments where `window` or `DeviceMotionEvent` is undefined.
+ `isSupported` MUST reflect whether `DeviceMotionEvent` is available in the target `window`.
+ `permissionState` MUST be `'unsupported'` when `DeviceMotionEvent` is unavailable, `'prompt'` when `DeviceMotionEvent.requestPermission` is a function and permission has not yet been requested, and `'granted'` when `DeviceMotionEvent` is available without an explicit permission gate.
+ Calling `requestPermission()` MUST invoke `DeviceMotionEvent.requestPermission()` when present and update `permissionState` to `'granted'` or `'denied'` accordingly.

#### Scenario: SSR environment without window
+ GIVEN an environment where `window` is undefined
+ WHEN `useJiggle()` is called
+ THEN it MUST NOT throw
+ AND `isSupported` MUST be `false`
+ AND `permissionState` MUST be `'unsupported'`

#### Scenario: iOS 13+ permission grant flow
+ GIVEN a browser environment where `DeviceMotionEvent.requestPermission` is a function returning `'granted'`
+ WHEN `useJiggle()` is initialized
+ THEN `permissionState` MUST initially be `'prompt'`
+ WHEN `await requestPermission()` is called
+ THEN `permissionState` MUST transition to `'granted'`

#### Scenario: iOS 13+ permission denial flow
+ GIVEN a browser environment where `DeviceMotionEvent.requestPermission` is a function returning `'denied'`
+ WHEN `await requestPermission()` is called
+ THEN `permissionState` MUST transition to `'denied'`

### Requirement: State Reset & Lifecycle Cleanup
+ Calling `reset()` MUST set `isJiggling` to `false`, `intensity` to `0`, `count` to `0`, and clear internal oscillation buffers and active quiet timers.
+ Disposing the enclosing Vue effect scope MUST clear active timers and stop processing motion events without leaking listeners.

#### Scenario: Resetting composable state
+ GIVEN a `useJiggle` instance with `count` equal to `2` and `isJiggling` equal to `true`
+ WHEN `reset()` is called
+ THEN `isJiggling` MUST be `false`
+ AND `intensity` MUST be `0`
+ AND `count` MUST be `0`
