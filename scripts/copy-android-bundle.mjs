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

const destName = \`mess-\${version}-\${versionCode}.aab\`;
const dest = path.join(root, destName);

// Validate the exact Google Play upload certificate before creating any
// artifact aliases. A merely signed AAB with another key is not Play-ready.
const { spawnSync } = await import("node:child_process");
const jarsigner = process.platform === "win32" ? "jarsigner.exe" : "jarsigner";
const verify = spawnSync(jarsigner, ["-verify", newest], { encoding: "utf8" });
if (verify.error) {
  console.error("jarsigner is unavailable; cannot verify the Google Play upload signature.");
  process.exit(1);
}
const verifyOutput = \`\${verify.stderr || ""}\\n\${verify.stdout || ""}\`.trim();
if (verify.status !== 0 || /jar is unsigned/i.test(verifyOutput) || !/jar verified\\./i.test(verifyOutput)) {
  console.error("AAB signature verification failed; refusing to mark this bundle as Play-ready.");
  console.error(verifyOutput.split(/\\r?\\n/).slice(0, 8).join("\\n"));
  process.exit(1);
}

const keytool = process.platform === "win32" ? "keytool.exe" : "keytool";
const certificate = spawnSync(keytool, ["-printcert", "-jarfile", newest], { encoding: "utf8" });
if (certificate.error || certificate.status !== 0) {
  console.error("keytool could not read the AAB signer certificate.");
  console.error(certificate.error?.message || certificate.stderr || "");
  process.exit(1);
}
const certificateOutput = \`\${certificate.stdout || ""}\\n\${certificate.stderr || ""}\`;
const sha1 = certificateOutput.match(/SHA1:\\s*([0-9A-F:]+)/i)?.[1]?.toUpperCase();
const expectedSha1 = "5E:1B:A8:21:E0:80:EE:36:C8:27:FE:CE:9E:83:59:F4:AC:46:90:E4";
if (sha1 !== expectedSha1) {
  console.error("AAB is not signed with the Google Play upload key.");
  console.error(\`Expected SHA-1: \${expectedSha1}\`);
  console.error(\`Actual SHA-1:   \${sha1 || "unavailable"}\`);
  process.exit(1);
}

// Only expose an artifact after version metadata, JAR signature and the exact
// Play upload certificate have all passed.
fs.copyFileSync(newest, dest);
fs.copyFileSync(newest, path.join(root, "mess-latest.aab"));
fs.copyFileSync(newest, path.join(root, "Nova-Dark-Messenger.aab"));

const stat = fs.statSync(dest);
console.log(\`Copied \${newest}\`);
console.log(\`-> \${dest}\`);
console.log(\`Version: \${version} (versionCode \${versionCode})\`);
console.log(\`Built: \${new Date(stat.mtime).toISOString()}\`);
console.log(\`Size: \${(stat.size / 1024 / 1024).toFixed(1)} MB\`);
console.log(\`Signature: verified; Google Play upload SHA-1 \${sha1}\`);
