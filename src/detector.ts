import {
  DEFAULT_JIGGLE_OPTIONS,
  type AccelerationSample,
  type AccelerationVector,
  type JiggleDetectorOptions,
  type JiggleEvent,
} from "./types";

interface Vec3 {
  x: number;
  y: number;
  z: number;
}

interface ReversalRecord {
  timestamp: number;
  magnitude: number;
}

export interface JiggleDetectorState {
  isJiggling: boolean;
  intensity: number;
  count: number;
}

export interface JigglePushResult {
  started: boolean;
  triggered: boolean;
  ended: boolean;
  event: JiggleEvent | null;
}

export interface JiggleQuietResult {
  ended: boolean;
  event: JiggleEvent | null;
}

export interface JiggleDetector {
  push: (sample: AccelerationSample) => JigglePushResult;
  checkQuiet: (now: number) => JiggleQuietResult;
  getState: () => JiggleDetectorState;
  reset: () => void;
}

const GRAVITY_FILTER_ALPHA = 0.8;

function hasNumericAxis(vec: AccelerationVector | null | undefined): vec is AccelerationVector {
  if (!vec) {
    return false;
  }
  return vec.x !== null || vec.y !== null || vec.z !== null;
}

function toVec3(vec: AccelerationVector): Vec3 {
  return {
    x: vec.x ?? 0,
    y: vec.y ?? 0,
    z: vec.z ?? 0,
  };
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function createJiggleDetector(options: JiggleDetectorOptions = {}): JiggleDetector {
  const config: Required<JiggleDetectorOptions> = {
    threshold: options.threshold ?? DEFAULT_JIGGLE_OPTIONS.threshold,
    windowMs: options.windowMs ?? DEFAULT_JIGGLE_OPTIONS.windowMs,
    minReversals: options.minReversals ?? DEFAULT_JIGGLE_OPTIONS.minReversals,
    cooldownMs: options.cooldownMs ?? DEFAULT_JIGGLE_OPTIONS.cooldownMs,
    quietTimeoutMs: options.quietTimeoutMs ?? DEFAULT_JIGGLE_OPTIONS.quietTimeoutMs,
  };

  let isJiggling = false;
  let intensity = 0;
  let count = 0;
  let lastTriggerAt: number | null = null;
  let lastPeakAt: number | null = null;
  let prevPeak: Vec3 | null = null;
  let gravityEstimate: Vec3 | null = null;
  const reversals: ReversalRecord[] = [];

  function resolveLinearAcceleration(sample: AccelerationSample): Vec3 | null {
    if (hasNumericAxis(sample.acceleration)) {
      return toVec3(sample.acceleration);
    }

    if (hasNumericAxis(sample.accelerationIncludingGravity)) {
      const raw = toVec3(sample.accelerationIncludingGravity);
      if (!gravityEstimate) {
        gravityEstimate = { ...raw };
        return { x: 0, y: 0, z: 0 };
      }

      gravityEstimate = {
        x: GRAVITY_FILTER_ALPHA * gravityEstimate.x + (1 - GRAVITY_FILTER_ALPHA) * raw.x,
        y: GRAVITY_FILTER_ALPHA * gravityEstimate.y + (1 - GRAVITY_FILTER_ALPHA) * raw.y,
        z: GRAVITY_FILTER_ALPHA * gravityEstimate.z + (1 - GRAVITY_FILTER_ALPHA) * raw.z,
      };

      return {
        x: raw.x - gravityEstimate.x,
        y: raw.y - gravityEstimate.y,
        z: raw.z - gravityEstimate.z,
      };
    }

    return null;
  }

  function pruneReversals(now: number): void {
    const cutoff = now - config.windowMs;
    while (reversals.length > 0 && reversals[0]!.timestamp < cutoff) {
      reversals.shift();
    }
  }

  function computeIntensity(reversalCount: number, maxMagnitude: number): number {
    const reversalRatio = clamp(reversalCount / (config.minReversals * 2), 0, 1);
    const excessRatio = clamp(
      (maxMagnitude - config.threshold) / Math.max(1, config.threshold * 2),
      0.1,
      1,
    );
    return clamp(0.5 * reversalRatio + 0.5 * excessRatio, 0.05, 1);
  }

  function push(sample: AccelerationSample): JigglePushResult {
    const linear = resolveLinearAcceleration(sample);
    if (!linear) {
      return { started: false, triggered: false, ended: false, event: null };
    }

    const now = sample.timestamp;
    pruneReversals(now);

    const magnitude = Math.hypot(linear.x, linear.y, linear.z);
    if (magnitude < config.threshold) {
      return { started: false, triggered: false, ended: false, event: null };
    }

    if (!prevPeak) {
      prevPeak = linear;
      lastPeakAt = now;
      return { started: false, triggered: false, ended: false, event: null };
    }

    const dot = prevPeak.x * linear.x + prevPeak.y * linear.y + prevPeak.z * linear.z;
    if (dot < 0) {
      reversals.push({ timestamp: now, magnitude });
      prevPeak = linear;
      lastPeakAt = now;
    } else if (magnitude > Math.hypot(prevPeak.x, prevPeak.y, prevPeak.z)) {
      prevPeak = linear;
      lastPeakAt = now;
    }

    if (reversals.length < config.minReversals) {
      return { started: false, triggered: false, ended: false, event: null };
    }

    const maxMagnitude = reversals.reduce(
      (max, item) => (item.magnitude > max ? item.magnitude : max),
      magnitude,
    );
    const nextIntensity = computeIntensity(reversals.length, maxMagnitude);

    if (!isJiggling) {
      const inCooldown = lastTriggerAt !== null && now - lastTriggerAt < config.cooldownMs;
      if (inCooldown) {
        return { started: false, triggered: false, ended: false, event: null };
      }

      isJiggling = true;
      count += 1;
      lastTriggerAt = now;
      lastPeakAt = now;
      intensity = nextIntensity;

      const event: JiggleEvent = {
        intensity,
        count,
        reversals: reversals.length,
        timestamp: now,
      };
      return { started: true, triggered: true, ended: false, event };
    }

    intensity = nextIntensity;
    lastPeakAt = now;
    return {
      started: false,
      triggered: false,
      ended: false,
      event: {
        intensity,
        count,
        reversals: reversals.length,
        timestamp: now,
      },
    };
  }

  function checkQuiet(now: number): JiggleQuietResult {
    if (!isJiggling || lastPeakAt === null || now - lastPeakAt < config.quietTimeoutMs) {
      return { ended: false, event: null };
    }

    const finalEvent: JiggleEvent = {
      intensity: 0,
      count,
      reversals: reversals.length,
      timestamp: now,
    };

    isJiggling = false;
    intensity = 0;
    prevPeak = null;
    reversals.length = 0;

    return { ended: true, event: finalEvent };
  }

  function getState(): JiggleDetectorState {
    return { isJiggling, intensity, count };
  }

  function reset(): void {
    isJiggling = false;
    intensity = 0;
    count = 0;
    lastTriggerAt = null;
    lastPeakAt = null;
    prevPeak = null;
    gravityEstimate = null;
    reversals.length = 0;
  }

  return {
    push,
    checkQuiet,
    getState,
    reset,
  };
}
