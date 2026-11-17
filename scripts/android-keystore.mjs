/**
 * Creates the Android upload keystore used to sign release bundles for
 * Google Play, and writes `src-tauri/gen/android/keystore.properties`.
 *
 * Both files are gitignored on purpose. Back up the .jks and the password:
 * Google Play ties every future upload to this upload key. If you lose it you
 * must request an upload key reset from Play support, so keep a copy somewhere
 * safe (password manager / encrypted backup) — never in the repo.
 *
 * Idempotent: if keystore.properties already exists and points to an existing
 * keystore, it reports and exits. Passwords/alias can come from
 * ANDROID_KEYSTORE_PASSWORD / KEYSTORE_PASSWORD and ANDROID_KEY_ALIAS / KEY_ALIAS.
 *
 * Usage:
 *   node scripts/android-keystore.mjs
 *   node scripts/android-keystore.mjs --force
 */
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const androidDir = path.join(root, "src-tauri", "gen", "android");
const propsPath = path.join(androidDir, "keystore.properties");
const keystoreRel = path.join("keystore", "upload.jks");
const keystorePath = path.join(androidDir, keystoreRel);
const alias = process.env.ANDROID_KEY_ALIAS || process.env.KEY_ALIAS || "upload";
const force = process.argv.includes("--force");

function fail(message) {
  console.error(message);
  process.exit(1);
}

if (fs.existsSync(propsPath) && !force) {
  const props = fs.readFileSync(propsPath, "utf8");
  const storeFile = props.match(/^storeFile=(.+)$/m)?.[1]?.trim();
  // Gradle resolves a relative storeFile against src-tauri/gen/android
  // (rootProject.file), not against the app/ module dir.
  const configuredPath = storeFile
    ? path.resolve(androidDir, storeFile)
    : null;
  if (configuredPath && fs.existsSync(configuredPath)) {
    console.log(`Upload keystore already configured: ${configuredPath}`);
    console.log("Run with --force only if you really intend to replace the upload key.");
    process.exit(0);
  }
  fail(
    `keystore.properties exists but its storeFile is missing: ${configuredPath ?? "storeFile not set"}. ` +
      "Restore the key backup, or remove keystore.properties and run with --force to create a new upload key.",
  );
}

if (fs.existsSync(keystorePath) && !force) {
  fail(
    `Refusing to replace an existing upload key without keystore.properties: ${keystorePath}. ` +
      "Restore the matching properties/password backup, or move the key aside and run with --force.",
  );
}

if (force) {
  for (const file of [propsPath, keystorePath]) {
    if (fs.existsSync(file)) fs.rmSync(file, { force: true });
  }
  console.warn("Replacing the existing upload key because --force was passed.");
}

const javaHome = process.env.JAVA_HOME;
const keytoolCandidates = [
  javaHome ? path.join(javaHome, "bin", process.platform === "win32" ? "keytool.exe" : "keytool") : null,
  "keytool",
].filter(Boolean);

const keytool = keytoolCandidates.find((candidate) => {
  if (candidate === "keytool") return true;
  return fs.existsSync(candidate);
});
if (!keytool) fail("keytool not found. Install a JDK 17+ or set JAVA_HOME.");

const password =
  process.env.ANDROID_KEYSTORE_PASSWORD ||
  process.env.KEYSTORE_PASSWORD ||
  crypto.randomBytes(24).toString("base64url");

fs.mkdirSync(path.dirname(keystorePath), { recursive: true });

const result = spawnSync(
  keytool,
  [
    "-genkeypair",
    "-v",
    "-keystore", keystorePath,
    "-alias", alias,
    "-keyalg", "RSA",
    "-keysize", "4096",
    "-validity", "10000",
    "-storetype", "PKCS12",
    "-storepass", password,
    "-keypass", password,
    "-dname", "CN=Nova Upload, OU=Mobile, O=Nova, L=Berlin, C=DE",
  ],
  { encoding: "utf8" },
);

if (result.status !== 0) {
  fail(`keytool failed:\n${result.stdout || ""}${result.stderr || ""}`);
}

const props = [
  "# Android upload key for Google Play — DO NOT COMMIT.",
  "# Losing this keystore/password means requesting an upload key reset from Play.",
  `storeFile=${keystoreRel.split(path.sep).join("/")}`,
  `storePassword=${password}`,
  `keyAlias=${alias}`,
  `keyPassword=${password}`,
  "",
].join("\n");

fs.writeFileSync(propsPath, props, "utf8");

const inspect = spawnSync(
  keytool,
  ["-list", "-v", "-keystore", keystorePath, "-storepass", password, "-alias", alias],
  { encoding: "utf8" },
);
const fingerprint = inspect.stdout?.match(/SHA256:\s*([A-F0-9:]+)/i)?.[1];

console.log(`Created ${keystorePath}`);
console.log(`Wrote ${propsPath}`);
if (fingerprint) console.log(`SHA-256: ${fingerprint}`);
console.log("Back up both files now. The password is only stored in keystore.properties.");
