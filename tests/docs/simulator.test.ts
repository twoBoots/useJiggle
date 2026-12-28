import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { effectScope, nextTick } from "vue";
import { simulateJiggleBurst } from "../../docs/components/simulator";
import { useJiggle } from "../../src/useJiggle";

describe("simulateJiggleBurst", () => {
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

  it("should trigger useJiggle detection when invoked in jiggle mode", async () => {
    const scope = effectScope();
    const state = scope.run(() => useJiggle())!;

    const cancel = simulateJiggleBurst(window, { mode: "jiggle" });

    for (let i = 0; i < 6; i++) {
      vi.advanceTimersByTime(65);
      await nextTick();
    }

    expect(state.isJiggling.value).toBe(true);
    expect(state.count.value).toBe(1);
    expect(state.intensity.value).toBeGreaterThan(0);

    cancel();
    scope.stop();
  });

  it("should not trigger useJiggle detection when invoked in bump mode", async () => {
    const scope = effectScope();
    const state = scope.run(() => useJiggle())!;

    const cancel = simulateJiggleBurst(window, { mode: "bump" });

    for (let i = 0; i < 6; i++) {
      vi.advanceTimersByTime(65);
      await nextTick();
    }

    expect(state.isJiggling.value).toBe(false);
    expect(state.count.value).toBe(0);
    expect(state.intensity.value).toBe(0);

    cancel();
    scope.stop();
  });

  it("should cancel pending impulses when the cleanup function is called early", () => {
    const listener = vi.fn();
    window.addEventListener("devicemotion", listener);

    const cancel = simulateJiggleBurst(window, {
      mode: "jiggle",
      impulses: 6,
      intervalMs: 60,
    });

    // Only the initial impulse at t=0 should have fired immediately
    expect(listener).toHaveBeenCalledTimes(1);

    // Cancel before the remaining 5 scheduled impulses fire
    cancel();
    vi.advanceTimersByTime(1000);

    expect(listener).toHaveBeenCalledTimes(1);
    window.removeEventListener("devicemotion", listener);
  });
});
