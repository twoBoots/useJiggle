export type SimulateJiggleMode = "jiggle" | "bump";

export interface SimulateJiggleOptions {
  /** Whether to simulate a multi-reversal jiggle burst or a single isolated bump. Default: "jiggle" */
  mode?: SimulateJiggleMode;
  /** Peak acceleration magnitude in m/s². Default: 22 */
  magnitude?: number;
  /** Number of alternating impulses to dispatch in "jiggle" mode. Default: 6 */
  impulses?: number;
  /** Delay between impulses in milliseconds. Default: 60 */
  intervalMs?: number;
}

function dispatchSyntheticMotion(target: EventTarget, x: number): void {
  const event = new Event("devicemotion");
  Object.defineProperty(event, "acceleration", {
    value: { x, y: 0, z: 0 },
    configurable: true,
  });
  Object.defineProperty(event, "accelerationIncludingGravity", {
    value: { x, y: 0, z: 9.81 },
    configurable: true,
  });
  target.dispatchEvent(event);
}

/**
 * Dispatches synthetic `devicemotion` events onto `target` to exercise `useJiggle`
 * on desktop browsers without physical accelerometers.
 *
 * Returns a cleanup function that cancels any pending scheduled impulses.
 */
export function simulateJiggleBurst(
  target: EventTarget,
  options: SimulateJiggleOptions = {},
): () => void {
  const mode = options.mode ?? "jiggle";
  const magnitude = options.magnitude ?? 22;
  const impulses = mode === "bump" ? 1 : Math.max(1, options.impulses ?? 6);
  const intervalMs = Math.max(1, options.intervalMs ?? 60);

  const timers: ReturnType<typeof setTimeout>[] = [];
  let cancelled = false;

  dispatchSyntheticMotion(target, magnitude);

  for (let i = 1; i < impulses; i++) {
    const sign = i % 2 === 0 ? 1 : -1;
    const timer = setTimeout(() => {
      if (cancelled) return;
      dispatchSyntheticMotion(target, sign * magnitude);
    }, i * intervalMs);
    timers.push(timer);
  }

  return () => {
    cancelled = true;
    for (const timer of timers) {
      clearTimeout(timer);
    }
    timers.length = 0;
  };
}
