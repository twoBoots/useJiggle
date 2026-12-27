import type { Ref } from "vue";

export type JigglePermissionState = "prompt" | "granted" | "denied" | "unsupported";

export interface AccelerationVector {
  x: number | null;
  y: number | null;
  z: number | null;
}

export interface AccelerationSample {
  /** Linear acceleration without gravity (m/s²), if provided by the device. */
  acceleration?: AccelerationVector | null;
  /** Acceleration including gravity (m/s²), used as high-pass fallback when linear acceleration is unavailable. */
  accelerationIncludingGravity?: AccelerationVector | null;
  /** Sample timestamp in milliseconds. */
  timestamp: number;
}

export interface JiggleEvent {
  /** Normalized jiggle intensity in the range [0, 1]. */
  intensity: number;
  /** Total number of detected jiggle bursts since initialization or last reset. */
  count: number;
  /** Number of qualifying direction reversals in the active rolling window. */
  reversals: number;
  /** Timestamp (ms) when the event occurred. */
  timestamp: number;
}

export interface JiggleDetectorOptions {
  /** Minimum acceleration magnitude (m/s²) to count a jiggle impulse. Default: 12 */
  threshold?: number;
  /** Rolling time window (ms) in which direction reversals are counted. Default: 600 */
  windowMs?: number;
  /** Minimum direction reversals within windowMs to trigger jiggle. Default: 4 */
  minReversals?: number;
  /** Minimum delay (ms) between distinct jiggle triggers. Default: 1000 */
  cooldownMs?: number;
  /** Quiet period (ms) after last peak before isJiggling transitions back to false. Default: 350 */
  quietTimeoutMs?: number;
}

export interface UseJiggleOptions extends JiggleDetectorOptions {
  /** Custom Window instance (useful for iframes or tests). */
  window?: Window;
  /** Fired once when a jiggle burst is triggered. */
  onJiggle?: (event: JiggleEvent) => void;
  /** Fired when isJiggling transitions from false to true. */
  onJiggleStart?: (event: JiggleEvent) => void;
  /** Fired when isJiggling transitions from true to false. */
  onJiggleEnd?: (event: JiggleEvent) => void;
}

export interface UseJiggleReturn {
  isJiggling: Readonly<Ref<boolean>>;
  intensity: Readonly<Ref<number>>;
  count: Readonly<Ref<number>>;
  isSupported: Readonly<Ref<boolean>>;
  permissionState: Readonly<Ref<JigglePermissionState>>;
  requestPermission: () => Promise<JigglePermissionState>;
  reset: () => void;
}

export const DEFAULT_JIGGLE_OPTIONS: Required<JiggleDetectorOptions> = {
  threshold: 12,
  windowMs: 600,
  minReversals: 4,
  cooldownMs: 1000,
  quietTimeoutMs: 350,
};
