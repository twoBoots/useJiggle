# Interactive Playground

Test `useJiggle` live on your phone's accelerometer or use the built-in desktop simulator to experiment with detection parameters in real time.

- **On Mobile**: Shake your device back and forth. On iOS 13+, tap **Enable Motion Sensors (iOS)** first to grant `DeviceMotionEvent` permission.
- **On Desktop**: Click **Simulate Jiggle Burst** to dispatch alternating synthetic `devicemotion` impulses, or **Simulate Single Bump** to observe how isolated spikes are rejected.

<ClientOnly>
  <JigglePlayground />
</ClientOnly>
