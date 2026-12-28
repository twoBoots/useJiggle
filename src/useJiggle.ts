import { tryOnScopeDispose, useDeviceMotion } from "@vueuse/core";
import { readonly, ref, watch } from "vue";
import { createJiggleDetector } from "./detector";
import {
  detectMotionSupport,
  getInitialPermissionState,
  requestMotionPermission,
} from "./permission";
import {
  DEFAULT_JIGGLE_OPTIONS,
  type JigglePermissionState,
  type UseJiggleOptions,
  type UseJiggleReturn,
} from "./types";

export function useJiggle(options: UseJiggleOptions = {}): UseJiggleReturn {
  const targetWindow =
    "window" in options ? options.window : typeof window !== "undefined" ? window : undefined;

  const quietTimeoutMs = options.quietTimeoutMs ?? DEFAULT_JIGGLE_OPTIONS.quietTimeoutMs;
  const detector = createJiggleDetector(options);

  const isJiggling = ref(false);
  const intensity = ref(0);
  const count = ref(0);
  const isSupported = ref(detectMotionSupport(targetWindow));
  const permissionState = ref<JigglePermissionState>(getInitialPermissionState(targetWindow));

  let quietTimer: ReturnType<typeof setTimeout> | null = null;

  function clearQuietTimer(): void {
    if (quietTimer !== null) {
      clearTimeout(quietTimer);
      quietTimer = null;
    }
  }

  function scheduleQuietCheck(): void {
    clearQuietTimer();
    quietTimer = setTimeout(() => {
      quietTimer = null;
      const result = detector.checkQuiet(Date.now());
      if (result.ended && result.event) {
        isJiggling.value = false;
        intensity.value = 0;
        options.onJiggleEnd?.(result.event);
      }
    }, quietTimeoutMs);
  }

  function syncState(): void {
    const next = detector.getState();
    isJiggling.value = next.isJiggling;
    intensity.value = next.intensity;
    count.value = next.count;
  }

  if (targetWindow && isSupported.value) {
    const motion = useDeviceMotion({ window: targetWindow });

    watch([motion.acceleration, motion.accelerationIncludingGravity], ([accel, accelGravity]) => {
      const result = detector.push({
        acceleration: accel,
        accelerationIncludingGravity: accelGravity,
        timestamp: Date.now(),
      });

      syncState();

      if (result.started && result.event) {
        options.onJiggleStart?.(result.event);
      }
      if (result.triggered && result.event) {
        options.onJiggle?.(result.event);
      }

      if (isJiggling.value && result.event !== null) {
        scheduleQuietCheck();
      }
    });
  }

  async function requestPermission(): Promise<JigglePermissionState> {
    const nextState = await requestMotionPermission(targetWindow);
    permissionState.value = nextState;
    return nextState;
  }

  function reset(): void {
    clearQuietTimer();
    detector.reset();
    syncState();
  }

  tryOnScopeDispose(() => {
    clearQuietTimer();
  });

  return {
    isJiggling: readonly(isJiggling),
    intensity: readonly(intensity),
    count: readonly(count),
    isSupported: readonly(isSupported),
    permissionState: readonly(permissionState),
    requestPermission,
    reset,
  };
}
