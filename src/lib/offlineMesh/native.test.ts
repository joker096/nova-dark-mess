import { addPluginListener, invoke } from "@tauri-apps/api/core";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  checkOfflineMeshPermissions,
  getOfflineMeshCapabilities,
  onOfflineMeshPeerDiscovered,
  onOfflineMeshSessionError,
  onOfflineMeshSessionState,
  requestOfflineMeshPermissions,
  startOfflineMeshDiscovery,
  stopOfflineMeshDiscovery,
} from "./native";

vi.mock("@tauri-apps/api/core", () => ({
  addPluginListener: vi.fn(),
  invoke: vi.fn(),
}));

describe("offline mesh native bridge", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("queries Android radio capabilities through the native plugin", async () => {
    await getOfflineMeshCapabilities();
    expect(invoke).toHaveBeenCalledWith("plugin:offline-mesh|getCapabilities");
  });

  it("checks runtime permission aliases", async () => {
    await checkOfflineMeshPermissions();
    expect(invoke).toHaveBeenCalledWith("plugin:offline-mesh|checkPermissions");
  });

  it("requests the Android 12+ Bluetooth permission group", async () => {
    await requestOfflineMeshPermissions(33);
    expect(invoke).toHaveBeenCalledWith("plugin:offline-mesh|requestPermissions", {
      permissions: ["bluetooth"],
    });
  });

  it("requests only legacy location permission for Android 6–11 BLE scans", async () => {
    await requestOfflineMeshPermissions(30);
    expect(invoke).toHaveBeenCalledWith("plugin:offline-mesh|requestPermissions", {
      permissions: ["legacyLocation"],
    });
  });

  it("starts and stops a user-initiated nearby session", async () => {
    await startOfflineMeshDiscovery();
    await stopOfflineMeshDiscovery();
    expect(invoke).toHaveBeenNthCalledWith(1, "plugin:offline-mesh|startNearby");
    expect(invoke).toHaveBeenNthCalledWith(2, "plugin:offline-mesh|stopNearby");
  });

  it("subscribes to ephemeral peer-discovery events", async () => {
    const callback = vi.fn();
    await onOfflineMeshPeerDiscovered(callback);
    expect(addPluginListener).toHaveBeenCalledWith("offline-mesh", "peer-discovered", callback);
  });

  it("subscribes to explicit nearby-session lifecycle events", async () => {
    const callback = vi.fn();
    await onOfflineMeshSessionState(callback);
    expect(addPluginListener).toHaveBeenCalledWith("offline-mesh", "session-state", callback);
  });

  it("subscribes to native session errors without exposing radio identifiers", async () => {
    const callback = vi.fn();
    await onOfflineMeshSessionError(callback);
    expect(addPluginListener).toHaveBeenCalledWith("offline-mesh", "session-error", callback);
  });
});
