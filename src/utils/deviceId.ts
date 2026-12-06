const DEVICE_ID_KEY = "deviceId";

export const getDeviceId = (): string | null => {
  try {
    const existing = localStorage.getItem(DEVICE_ID_KEY);
    if (existing) {
      return existing;
    }
    if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
      const created = crypto.randomUUID();
      localStorage.setItem(DEVICE_ID_KEY, created);
      return created;
    }
  } catch {
    return null;
  }
  return null;
};
