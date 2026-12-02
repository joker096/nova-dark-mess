#!/usr/bin/env node
/**
 * Preflight for Android development (`npm run tauri:dev:android`).
 *
 * Vite must own 0.0.0.0:3000: tauri.conf.json's devUrl, Playwright and
 * e2e.config.ts all hardcode that port and Vite runs with `strictPort`, so a
 * stale dev server on 3000 makes `tauri android dev` fail instead of quietly
 * moving to another port.
 *
 * The script checks the port, lists the devices `adb devices -l` reports, and
 * prints the device/HMR setup. It exits non-zero when 3000 is taken; a missing
 * or offline device is reported but not fatal (so `--help`/`--open` still run).
 * Details: docs/TAURI-ANDROID-GUIDE.md §2.5.
 */
import net from "node:net";
import path from "node:path";
import fs from "node:fs";
import { spawnSync } from "node:child_process";

const PORT = 3000;
const ADB_TIMEOUT_MS = 8000;

/** Bind the same address Vite binds, so the answer matches strictPort. */
function checkPort(port) {
  return new Promise((resolve) => {
    const server = net.createServer();
    server.unref();
    server.once("error", (error) => {
      resolve(error.code === "EADDRINUSE" ? "busy" : `error: ${error.code ?? error.message}`);
    });
    server.once("listening", () => server.close(() => resolve("free")));
    server.listen(port, "0.0.0.0");
  });
}

/** The SDK's adb on Windows, $ADB, or plain `adb` when it is on PATH. */
function resolveAdb() {
  const fromEnv = (process.env.ADB ?? "").trim();
  if (fromEnv) return fromEnv;
  if (process.platform === "win32" && process.env.LOCALAPPDATA) {
    const sdkAdb = path.join(
      process.env.LOCALAPPDATA,
      "Android",
      "Sdk",
      "platform-tools",
      "adb.exe",
    );
    if (fs.existsSync(sdkAdb)) return sdkAdb;
  }
  return "adb";
}

const quote = (command) => (/\s/.test(command) ? `"${command}"` : command);

/** `serial state key:value …` -> { serial, state, model, emulator }. */
function parseDeviceLine(line) {
  const [serial, state, ...props] = line.split(/\s+/);
  if (!serial || !state) return null;
  const fields = {};
  for (const prop of props) {
    const colon = prop.indexOf(":");
    if (colon !== -1) fields[prop.slice(0, colon)] = prop.slice(colon + 1);
  }
  return {
    serial,
    state,
    model: (fields.model ?? "").trim(),
    emulator: serial.startsWith("emulator-"),
  };
}

function readDevices(adb) {
  const result = spawnSync(adb, ["devices", "-l"], {
    encoding: "utf8",
    timeout: ADB_TIMEOUT_MS,
    windowsHide: true,
  });

  if (result.error) {
    const reason =
      result.error.code === "ENOENT"
        ? `adb not found (${quote(adb)})`
        : `adb failed: ${result.error.message}`;
    return { error: reason, devices: [] };
  }
  if (result.status !== 0) {
    const stderr = (result.stderr ?? "").trim().split(/\r?\n/).pop();
    return {
      error: `adb exited with code ${result.status}${stderr ? `: ${stderr}` : ""}`,
      devices: [],
    };
  }

  const devices = (result.stdout ?? "")
    .split(/\r?\n/)
    .slice(1) // "List of devices attached"
    .map((line) => line.trim())
    .filter(Boolean)
    .map(parseDeviceLine)
    .filter(Boolean);

  return { error: null, devices };
}

const adb = resolveAdb();
const status = await checkPort(PORT);
const free = status === "free";
const { error: adbError, devices } = readDevices(adb);
const ready = devices.filter((device) => device.state === "device");
const notReady = devices.filter((device) => device.state !== "device");

console.log("Android dev preflight");
console.log("---------------------");
console.log(
  free
    ? `Port ${PORT}: free`
    : `Port ${PORT}: ${status === "busy" ? "already in use" : status} — stop that process first.`,
);
console.log(`Vite runs with strictPort and tauri.conf.json devUrl is http://localhost:${PORT}.`);
console.log("");

console.log("Devices (adb devices -l):");
if (adbError) {
  console.log(`  ! ${adbError}`);
  console.log("    install Android SDK platform-tools or set ADB to the adb binary");
} else if (ready.length === 0 && notReady.length === 0) {
  console.log("  ! warning: no device attached");
  console.log("    start an emulator or connect a phone with USB debugging enabled");
  console.log("    (not fatal — the port check still decides the exit code)");
} else {
  for (const device of ready) {
    const details = [device.model, device.emulator ? "emulator" : "", "ready"]
      .filter(Boolean)
      .join(", ");
    console.log(`  ✓ ${device.serial}${details ? ` — ${details}` : ""}`);
  }
  for (const device of notReady) {
    console.log(`  ! ${device.serial} — ${device.state} (not usable until it shows "device")`);
  }
}
console.log("");

console.log("1. Wi-Fi (default — the CLI rewrites devUrl to this machine's LAN IP):");
console.log("   allow inbound TCP 3000 for node.exe in the firewall, then");
console.log("   npm run tauri:dev:android");
console.log("");
console.log("2. USB or isolated Wi-Fi (adb reverse keeps traffic on loopback):");
console.log(`   ${quote(adb)} reverse tcp:${PORT} tcp:${PORT}`);
console.log("   npm run tauri:dev:android -- --host 127.0.0.1");
console.log("   re-run `adb reverse` after every reconnect; check with `adb reverse --list`");
console.log("");
console.log("3. Verify HMR: `[vite] connected.` must appear in the WebView console");
console.log(`   ${quote(adb)} forward tcp:9222 localabstract:webview_devtools_remote_<pid>`);
console.log("   then open chrome://inspect in Chrome");
console.log("");
console.log("Details: docs/TAURI-ANDROID-GUIDE.md §2.5");

if (!free) process.exitCode = 1;
