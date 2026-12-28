import { describe, expect, it } from "vitest";
import { createJiggleDetector } from "../src/detector";

describe("createJiggleDetector", () => {
  it("should trigger jiggle detection on rapid back-and-forth acceleration reversals", () => {
    const detector = createJiggleDetector();

    // Initial impulse + 4 opposing reversals within 600ms
    const samples = [
      { acceleration: { x: 18, y: 0, z: 0 }, timestamp: 100 },
      { acceleration: { x: -18, y: 0, z: 0 }, timestamp: 180 }, // reversal 1
      { acceleration: { x: 18, y: 0, z: 0 }, timestamp: 260 }, // reversal 2
      { acceleration: { x: -18, y: 0, z: 0 }, timestamp: 340 }, // reversal 3
      { acceleration: { x: 18, y: 0, z: 0 }, timestamp: 420 }, // reversal 4 -> trigger!
    ];

    let lastResult = detector.push(samples[0]!);
    expect(lastResult.triggered).toBe(false);
    expect(detector.getState().isJiggling).toBe(false);

    for (let i = 1; i < samples.length; i++) {
      lastResult = detector.push(samples[i]!);
    }

    expect(lastResult.started).toBe(true);
    expect(lastResult.triggered).toBe(true);
    expect(lastResult.event).not.toBeNull();
    expect(lastResult.event?.count).toBe(1);
    expect(lastResult.event?.reversals).toBeGreaterThanOrEqual(4);
    expect(lastResult.event?.intensity).toBeGreaterThan(0);
    expect(lastResult.event?.intensity).toBeLessThanOrEqual(1);

    const state = detector.getState();
    expect(state.isJiggling).toBe(true);
    expect(state.count).toBe(1);
    expect(state.intensity).toBeGreaterThan(0);
    expect(state.intensity).toBeLessThanOrEqual(1);
  });

  it("should not trigger on a single isolated bump or gentle sub-threshold motion", () => {
    const detector = createJiggleDetector();

    // Single high-magnitude bump
    detector.push({ acceleration: { x: 25, y: 0, z: 0 }, timestamp: 100 });
    detector.push({ acceleration: { x: 0, y: 0, z: 0 }, timestamp: 200 });

    // Gentle oscillations below default threshold (12 m/s²)
    detector.push({ acceleration: { x: 5, y: 0, z: 0 }, timestamp: 300 });
    detector.push({ acceleration: { x: -5, y: 0, z: 0 }, timestamp: 380 });
    detector.push({ acceleration: { x: 6, y: 0, z: 0 }, timestamp: 460 });
    detector.push({ acceleration: { x: -6, y: 0, z: 0 }, timestamp: 540 });
    detector.push({ acceleration: { x: 7, y: 0, z: 0 }, timestamp: 620 });

    const state = detector.getState();
    expect(state.isJiggling).toBe(false);
    expect(state.count).toBe(0);
    expect(state.intensity).toBe(0);
  });

  it("should not trigger on sustained unidirectional acceleration without reversals", () => {
    const detector = createJiggleDetector();

    for (let i = 0; i < 8; i++) {
      detector.push({
        acceleration: { x: 20, y: 0, z: 0 },
        timestamp: 100 + i * 50,
      });
    }

    const state = detector.getState();
    expect(state.isJiggling).toBe(false);
    expect(state.count).toBe(0);
  });

  it("should detect jiggling across arbitrary 3D orientations (diagonal axes)", () => {
    const detector = createJiggleDetector();

    const samples = [
      { acceleration: { x: 10, y: 10, z: 10 }, timestamp: 100 },
      { acceleration: { x: -10, y: -10, z: -10 }, timestamp: 180 },
      { acceleration: { x: 10, y: 10, z: 10 }, timestamp: 260 },
      { acceleration: { x: -10, y: -10, z: -10 }, timestamp: 340 },
      { acceleration: { x: 10, y: 10, z: 10 }, timestamp: 420 },
    ];

    for (const s of samples) {
      detector.push(s);
    }

    expect(detector.getState().isJiggling).toBe(true);
    expect(detector.getState().count).toBe(1);
  });

  it("should filter static gravity and detect jiggles when linear acceleration is null", () => {
    const detector = createJiggleDetector();

    // Prime high-pass filter with resting gravity (z = 9.81)
    for (let i = 0; i < 15; i++) {
      detector.push({
        acceleration: { x: null, y: null, z: null },
        accelerationIncludingGravity: { x: 0, y: 0, z: 9.81 },
        timestamp: i * 20,
      });
    }
    expect(detector.getState().isJiggling).toBe(false);

    // Rapid jiggle along X while gravity remains on Z
    const baseTime = 400;
    const jiggleSamples = [
      { x: 22, y: 0, z: 9.81, t: baseTime },
      { x: -22, y: 0, z: 9.81, t: baseTime + 70 },
      { x: 22, y: 0, z: 9.81, t: baseTime + 140 },
      { x: -22, y: 0, z: 9.81, t: baseTime + 210 },
      { x: 22, y: 0, z: 9.81, t: baseTime + 280 },
    ];

    for (const s of jiggleSamples) {
      detector.push({
        acceleration: null,
        accelerationIncludingGravity: { x: s.x, y: s.y, z: s.z },
        timestamp: s.t,
      });
    }

    expect(detector.getState().isJiggling).toBe(true);
    expect(detector.getState().count).toBe(1);
  });

  it("should end jiggle and reset intensity after quietTimeoutMs elapses", () => {
    const detector = createJiggleDetector({ quietTimeoutMs: 350 });

    const times = [100, 170, 240, 310, 380];
    times.forEach((t, idx) => {
      detector.push({
        acceleration: { x: idx % 2 === 0 ? 18 : -18, y: 0, z: 0 },
        timestamp: t,
      });
    });

    expect(detector.getState().isJiggling).toBe(true);

    // Before quiet timeout
    const before = detector.checkQuiet(600);
    expect(before.ended).toBe(false);
    expect(detector.getState().isJiggling).toBe(true);

    // After quiet timeout (380 + 350 = 730)
    const after = detector.checkQuiet(730);
    expect(after.ended).toBe(true);
    expect(after.event).not.toBeNull();
    expect(detector.getState().isJiggling).toBe(false);
    expect(detector.getState().intensity).toBe(0);

    // Subsequent checkQuiet calls should not re-emit ended
    expect(detector.checkQuiet(900).ended).toBe(false);
  });

  it("should suppress duplicate triggers during cooldownMs and allow triggering afterwards", () => {
    const detector = createJiggleDetector({
      cooldownMs: 1000,
      quietTimeoutMs: 200,
    });

    const sendBurst = (startTime: number) => {
      for (let i = 0; i < 5; i++) {
        detector.push({
          acceleration: { x: i % 2 === 0 ? 20 : -20, y: 0, z: 0 },
          timestamp: startTime + i * 50,
        });
      }
    };

    // First burst triggers at t = 300
    sendBurst(100);
    expect(detector.getState().count).toBe(1);

    // End jiggle at t = 550
    detector.checkQuiet(550);
    expect(detector.getState().isJiggling).toBe(false);

    // Second burst within cooldown (t = 600..800, < 300 + 1000 = 1300)
    sendBurst(600);
    expect(detector.getState().count).toBe(1);
    expect(detector.getState().isJiggling).toBe(false);

    // Third burst after cooldown (t = 1400..1600)
    sendBurst(1400);
    expect(detector.getState().count).toBe(2);
    expect(detector.getState().isJiggling).toBe(true);
  });

  it("should prune reversals outside windowMs", () => {
    const detector = createJiggleDetector({ windowMs: 300, minReversals: 4 });

    // Reversals spaced 200ms apart: at most 2 can fit in a 300ms window
    for (let i = 0; i < 6; i++) {
      detector.push({
        acceleration: { x: i % 2 === 0 ? 20 : -20, y: 0, z: 0 },
        timestamp: 100 + i * 200,
      });
    }

    expect(detector.getState().isJiggling).toBe(false);
    expect(detector.getState().count).toBe(0);
  });

  it("should clear state and internal buffers when reset() is called", () => {
    const detector = createJiggleDetector();

    for (let i = 0; i < 5; i++) {
      detector.push({
        acceleration: { x: i % 2 === 0 ? 20 : -20, y: 0, z: 0 },
        timestamp: 100 + i * 60,
      });
    }
    expect(detector.getState().isJiggling).toBe(true);
    expect(detector.getState().count).toBe(1);

    detector.reset();
    expect(detector.getState()).toEqual({
      isJiggling: false,
      intensity: 0,
      count: 0,
    });
  });

  it("should ignore samples with completely missing acceleration data", () => {
    const detector = createJiggleDetector();
    const res = detector.push({
      acceleration: null,
      accelerationIncludingGravity: null,
      timestamp: 100,
    });
    expect(res.triggered).toBe(false);
    expect(detector.getState().count).toBe(0);
  });

  it("should update intensity during sustained jiggling without re-incrementing count", () => {
    const detector = createJiggleDetector();

    // Trigger initial jiggle
    for (let i = 0; i < 5; i++) {
      detector.push({
        acceleration: { x: i % 2 === 0 ? 15 : -15, y: 0, z: 0 },
        timestamp: 100 + i * 50,
      });
    }
    const initialIntensity = detector.getState().intensity;
    expect(detector.getState().isJiggling).toBe(true);
    expect(detector.getState().count).toBe(1);

    // Continue jiggling harder while already active
    const next = detector.push({
      acceleration: { x: -35, y: 0, z: 0 },
      timestamp: 360,
    });
    expect(next.started).toBe(false);
    expect(next.triggered).toBe(false);
    expect(next.event).not.toBeNull();
    expect(detector.getState().count).toBe(1);
    expect(detector.getState().intensity).toBeGreaterThanOrEqual(initialIntensity);
  });
});
