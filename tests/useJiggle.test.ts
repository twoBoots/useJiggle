import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { effectScope, nextTick } from "vue";
import { useJiggle } from "../src/useJiggle";

function dispatchMotion(
  target: EventTarget,
  payload: {
    acceleration?: { x: number | null; y: number | null; z: number | null } | null;
    accelerationIncludingGravity?: { x: number | null; y: number | null; z: number | null } | null;
  },
): void {
  const event = new Event("devicemotion");
  Object.defineProperty(event, "acceleration", {
    value: payload.acceleration ?? null,
  });
  Object.defineProperty(event, "accelerationIncludingGravity", {
    value: payload.accelerationIncludingGravity ?? null,
  });
  target.dispatchEvent(event);
}

describe("useJiggle", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(1000);
    if (!("DeviceMotionEvent" in window)) {
      Object.defineProperty(window, "DeviceMotionEvent", {
        value: class {},
        configurable: true,
        writable: true,
      });
    }
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("should detect phone jiggling via VueUse useDeviceMotion and fire callbacks", async () => {
    const onJiggle = vi.fn();
    const onJiggleStart = vi.fn();
    const onJiggleEnd = vi.fn();

    const scope = effectScope();
    const state = scope.run(() =>
      useJiggle({
        onJiggle,
        onJiggleStart,
        onJiggleEnd,
      }),
    )!;

    expect(state.isSupported.value).toBe(true);
    expect(state.permissionState.value).toBe("granted");
    expect(state.isJiggling.value).toBe(false);
    expect(state.count.value).toBe(0);
    expect(state.intensity.value).toBe(0);

    // Send 5 rapid alternating impulses (4 reversals within 600ms)
    for (let i = 0; i < 5; i++) {
      vi.advanceTimersByTime(70);
      dispatchMotion(window, {
        acceleration: { x: i % 2 === 0 ? 20 : -20, y: 0, z: 0 },
      });
      await nextTick();
    }

    expect(state.isJiggling.value).toBe(true);
    expect(state.count.value).toBe(1);
    expect(state.intensity.value).toBeGreaterThan(0);
    expect(state.intensity.value).toBeLessThanOrEqual(1);
    expect(onJiggleStart).toHaveBeenCalledTimes(1);
    expect(onJiggle).toHaveBeenCalledTimes(1);
    expect(onJiggleEnd).not.toHaveBeenCalled();

    // Advance past quietTimeoutMs (default 350ms)
    vi.advanceTimersByTime(350);
    await nextTick();

    expect(state.isJiggling.value).toBe(false);
    expect(state.intensity.value).toBe(0);
    expect(onJiggleEnd).toHaveBeenCalledTimes(1);

    scope.stop();
  });

  it("should detect jiggling using accelerationIncludingGravity fallback when linear acceleration is null", async () => {
    const scope = effectScope();
    const state = scope.run(() => useJiggle())!;

    // Prime static gravity
    for (let i = 0; i < 15; i++) {
      vi.advanceTimersByTime(20);
      dispatchMotion(window, {
        acceleration: { x: null, y: null, z: null },
        accelerationIncludingGravity: { x: 0, y: 0, z: 9.81 },
      });
      await nextTick();
    }

    // Jiggle along X
    for (let i = 0; i < 5; i++) {
      vi.advanceTimersByTime(70);
      dispatchMotion(window, {
        acceleration: null,
        accelerationIncludingGravity: { x: i % 2 === 0 ? 22 : -22, y: 0, z: 9.81 },
      });
      await nextTick();
    }

    expect(state.isJiggling.value).toBe(true);
    expect(state.count.value).toBe(1);

    scope.stop();
  });

  it("should reset state and cancel active quiet timers when reset() is called", async () => {
    const onJiggleEnd = vi.fn();
    const scope = effectScope();
    const state = scope.run(() => useJiggle({ onJiggleEnd }))!;

    for (let i = 0; i < 5; i++) {
      vi.advanceTimersByTime(60);
      dispatchMotion(window, {
        acceleration: { x: i % 2 === 0 ? 18 : -18, y: 0, z: 0 },
      });
      await nextTick();
    }
    expect(state.isJiggling.value).toBe(true);
    expect(state.count.value).toBe(1);

    state.reset();
    expect(state.isJiggling.value).toBe(false);
    expect(state.intensity.value).toBe(0);
    expect(state.count.value).toBe(0);

    // Quiet timer should have been cleared so onJiggleEnd is never called
    vi.advanceTimersByTime(500);
    expect(onJiggleEnd).not.toHaveBeenCalled();

    scope.stop();
  });

  it("should handle iOS 13+ requestPermission flow and update permissionState", async () => {
    const requestPermission = vi.fn().mockResolvedValue("granted");
    const customTarget = new EventTarget();
    const mockWindow = Object.assign(customTarget, {
      DeviceMotionEvent: Object.assign(class {}, { requestPermission }),
    }) as unknown as Window;

    const scope = effectScope();
    const state = scope.run(() => useJiggle({ window: mockWindow }))!;

    expect(state.isSupported.value).toBe(true);
    expect(state.permissionState.value).toBe("prompt");

    const result = await state.requestPermission();
    expect(result).toBe("granted");
    expect(state.permissionState.value).toBe("granted");

    scope.stop();
  });

  it("should handle unsupported / missing DeviceMotionEvent gracefully without throwing", async () => {
    const mockWindow = new EventTarget() as unknown as Window;

    const scope = effectScope();
    const state = scope.run(() => useJiggle({ window: mockWindow }))!;

    expect(state.isSupported.value).toBe(false);
    expect(state.permissionState.value).toBe("unsupported");
    expect(await state.requestPermission()).toBe("unsupported");

    scope.stop();
  });

  it("should clean up timers and stop reacting after effect scope disposal", async () => {
    const onJiggleEnd = vi.fn();
    const scope = effectScope();
    const state = scope.run(() => useJiggle({ onJiggleEnd }))!;

    for (let i = 0; i < 5; i++) {
      vi.advanceTimersByTime(60);
      dispatchMotion(window, {
        acceleration: { x: i % 2 === 0 ? 20 : -20, y: 0, z: 0 },
      });
      await nextTick();
    }
    expect(state.isJiggling.value).toBe(true);

    // Dispose scope before quiet timeout fires
    scope.stop();
    vi.advanceTimersByTime(500);
    expect(onJiggleEnd).not.toHaveBeenCalled();

    // Further motion events should not increment count
    for (let i = 0; i < 5; i++) {
      vi.advanceTimersByTime(60);
      dispatchMotion(window, {
        acceleration: { x: i % 2 === 0 ? 20 : -20, y: 0, z: 0 },
      });
      await nextTick();
    }
    expect(state.count.value).toBe(1);
  });

  it("should still end jiggle after quietTimeoutMs even when continuous stillness events arrive at 50Hz+", async () => {
    const onJiggleEnd = vi.fn();
    const scope = effectScope();
    const state = scope.run(() => useJiggle({ quietTimeoutMs: 300, onJiggleEnd }))!;

    // Trigger jiggle
    for (let i = 0; i < 5; i++) {
      vi.advanceTimersByTime(60);
      dispatchMotion(window, {
        acceleration: { x: i % 2 === 0 ? 20 : -20, y: 0, z: 0 },
      });
      await nextTick();
    }
    expect(state.isJiggling.value).toBe(true);

    // Stream continuous stillness events every 20ms for 360ms (exceeding 300ms quietTimeoutMs)
    for (let i = 0; i < 18; i++) {
      vi.advanceTimersByTime(20);
      dispatchMotion(window, {
        acceleration: { x: 0, y: 0, z: 0 },
      });
      await nextTick();
    }

    expect(state.isJiggling.value).toBe(false);
    expect(state.intensity.value).toBe(0);
    expect(onJiggleEnd).toHaveBeenCalledTimes(1);

    scope.stop();
  });

  it("should handle explicit undefined window (SSR) without throwing", async () => {
    const scope = effectScope();
    const state = scope.run(() => useJiggle({ window: undefined }))!;

    expect(state.isSupported.value).toBe(false);
    expect(state.permissionState.value).toBe("unsupported");
    expect(await state.requestPermission()).toBe("unsupported");

    scope.stop();
  });
});
