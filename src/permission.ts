import type { JigglePermissionState } from "./types";

interface DeviceMotionEventWithPermission {
  requestPermission?: () => Promise<"granted" | "denied">;
}

interface WindowWithDeviceMotion {
  DeviceMotionEvent?: DeviceMotionEventWithPermission;
}

function getDeviceMotionConstructor(
  targetWindow: Window | undefined,
): DeviceMotionEventWithPermission | undefined {
  if (!targetWindow) {
    return undefined;
  }
  const win = targetWindow as unknown as WindowWithDeviceMotion;
  return win.DeviceMotionEvent;
}

export function detectMotionSupport(targetWindow: Window | undefined): boolean {
  return getDeviceMotionConstructor(targetWindow) !== undefined;
}

export function getInitialPermissionState(targetWindow: Window | undefined): JigglePermissionState {
  const ctor = getDeviceMotionConstructor(targetWindow);
  if (!ctor) {
    return "unsupported";
  }
  if (typeof ctor.requestPermission === "function") {
    return "prompt";
  }
  return "granted";
}

export async function requestMotionPermission(
  targetWindow: Window | undefined,
): Promise<JigglePermissionState> {
  const ctor = getDeviceMotionConstructor(targetWindow);
  if (!ctor) {
    return "unsupported";
  }
  if (typeof ctor.requestPermission !== "function") {
    return "granted";
  }

  try {
    const result = await ctor.requestPermission();
    return result === "granted" ? "granted" : "denied";
  } catch {
    return "denied";
  }
}
