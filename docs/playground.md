# Interactive Playground

Test `useJiggle` with a live mobile accelerometer or the desktop simulator.

- **Mobile**: Shake your device back and forth. On iOS 13+, tap **Enable Motion Sensors (iOS)** first to grant `DeviceMotionEvent` access.
- **Desktop**: Click **Simulate Jiggle Burst** to dispatch alternating synthetic `devicemotion` impulses, or **Simulate Single Bump** to verify isolated spikes are rejected.

<ClientOnly>
  <JigglePlayground />
</ClientOnly>
