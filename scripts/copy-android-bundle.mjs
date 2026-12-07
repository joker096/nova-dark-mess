import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const searchRoot = path.join(root, "src-tauri", "gen", "android", "app", "build", "outputs", "bundle");

function walk(dir) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(full));
    else if (entry.isFile() && entry.name.endsWith(".aab")) out.push(full);
  }
  return out;
}

const bundles = walk(searchRoot);
if (!bundles.length) {
  console.error("No .aab found under", searchRoot);
  process.exit(1);
}

const newest = bundles
  .map((p) => ({ p, mtime: fs.statSync(p).mtimeMs }))
  .sort((a, b) => b.mtime - a.mtime)[0].p;

const propsPath = path.join(root, "src-tauri", "gen", "android", "app", "tauri.properties");
let version = "unknown";
let versionCode = "";
if (fs.existsSync(propsPath)) {
  const props = fs.readFileSync(propsPath, "utf8");
  const nameMatch = props.match(/tauri\.android\.versionName=(.+)/);
  const codeMatch = props.match(/tauri\.android\.versionCode=(.+)/);
  if (nameMatch) version = nameMatch[1].trim();
  if (codeMatch) versionCode = codeMatch[1].trim();
}

if (version === "unknown") {
  console.error("Android versionName is missing from tauri.properties.");
  process.exit(1);
}
if (!/^\d+$/.test(versionCode) || Number(versionCode) < 1) {
  console.error("Android versionCode is missing or invalid; refusing to produce a Play upload artifact.");
  process.exit(1);
}

const destName = `mess-${version}-${versionCode}.aab`;
const dest = path.join(root, destName);

fs.copyFileSync(newest, dest);
// Also keep stable aliases for convenience.
fs.copyFileSync(newest, path.join(root, "mess-latest.aab"));
fs.copyFileSync(newest, path.join(root, "Nova-Dark-Messenger.aab"));

const stat = fs.statSync(dest);
console.log(`Copied ${newest}`);
console.log(`-> ${dest}`);
console.log(`Version: ${version} (versionCode ${versionCode || "n/a"})`);
console.log(`Built: ${new Date(stat.mtime).toISOString()}`);
console.log(`Size: ${(stat.size / 1024 / 1024).toFixed(1)} MB`);

// Google Play rejects unsigned bundles. Treat missing or invalid signing as
// a hard failure instead of copying an unusable artifact with a warning.
const { spawnSync } = await import("node:child_process");
const jarsigner = process.platform === "win32" ? "jarsigner.exe" : "jarsigner";
const verify = spawnSync(jarsigner, ["-verify", dest], { encoding: "utf8" });
if (verify.error) {
  console.error("jarsigner is unavailable; cannot verify the Google Play upload signature.");
  process.exit(1);
}
const verifyOutput = `${verify.stderr || ""}\n${verify.stdout || ""}`.trim();
if (verify.status !== 0 || /jar is unsigned/i.test(verifyOutput) || !/jar verified\./i.test(verifyOutput)) {
  console.error("AAB signature verification failed; refusing to mark this bundle as Play-ready.");
  console.error(verifyOutput.split(/\r?\n/).slice(0, 8).join("\n"));
  process.exit(1);
}
console.log("Signature: verified by jarsigner");
