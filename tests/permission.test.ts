import { describe, expect, it, vi } from "vitest";
import {
  detectMotionSupport,
  getInitialPermissionState,
  requestMotionPermission,
} from "../src/permission";

describe("permission utilities", () => {
  it("should return unsupported when window is undefined (SSR)", async () => {
    expect(detectMotionSupport(undefined)).toBe(false);
    expect(getInitialPermissionState(undefined)).toBe("unsupported");
    expect(await requestMotionPermission(undefined)).toBe("unsupported");
  });

  it("should return unsupported when DeviceMotionEvent is missing on window", async () => {
    const fakeWindow = {} as unknown as Window;

    expect(detectMotionSupport(fakeWindow)).toBe(false);
    expect(getInitialPermissionState(fakeWindow)).toBe("unsupported");
    expect(await requestMotionPermission(fakeWindow)).toBe("unsupported");
  });

  it("should return granted when DeviceMotionEvent exists without requestPermission (non-iOS)", async () => {
    const fakeWindow = {
      DeviceMotionEvent: class {},
    } as unknown as Window;

    expect(detectMotionSupport(fakeWindow)).toBe(true);
    expect(getInitialPermissionState(fakeWindow)).toBe("granted");
    expect(await requestMotionPermission(fakeWindow)).toBe("granted");
  });

  it("should return prompt initially and transition to granted on iOS 13+ permission approval", async () => {
    const requestPermission = vi.fn().mockResolvedValue("granted");
    const fakeWindow = {
      DeviceMotionEvent: Object.assign(class {}, { requestPermission }),
    } as unknown as Window;

    expect(detectMotionSupport(fakeWindow)).toBe(true);
    expect(getInitialPermissionState(fakeWindow)).toBe("prompt");

    const result = await requestMotionPermission(fakeWindow);
    expect(requestPermission).toHaveBeenCalledTimes(1);
    expect(result).toBe("granted");
  });

  it("should return denied when iOS 13+ requestPermission resolves to denied", async () => {
    const requestPermission = vi.fn().mockResolvedValue("denied");
    const fakeWindow = {
      DeviceMotionEvent: Object.assign(class {}, { requestPermission }),
    } as unknown as Window;

    expect(getInitialPermissionState(fakeWindow)).toBe("prompt");

    const result = await requestMotionPermission(fakeWindow);
    expect(requestPermission).toHaveBeenCalledTimes(1);
    expect(result).toBe("denied");
  });

  it("should return denied when iOS 13+ requestPermission rejects or throws", async () => {
    const requestPermission = vi.fn().mockRejectedValue(new Error("NotAllowedError"));
    const fakeWindow = {
      DeviceMotionEvent: Object.assign(class {}, { requestPermission }),
    } as unknown as Window;

    const result = await requestMotionPermission(fakeWindow);
    expect(result).toBe("denied");
  });
});
