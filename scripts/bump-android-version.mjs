import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const packagePath = path.join(root, "package.json");
const files = [
  {
    path: packagePath,
    label: "package.json",
    pattern: /^(\s*"version"\s*:\s*")\d+\.\d+\.\d+(")/m,
  },
  {
    path: path.join(root, "src-tauri", "Cargo.toml"),
    label: "src-tauri/Cargo.toml",
    pattern: /^(\s*version\s*=\s*")\d+\.\d+\.\d+(")/m,
  },
  {
    path: path.join(root, "src-tauri", "tauri.conf.json"),
    label: "src-tauri/tauri.conf.json",
    pattern: /^(\s*"version"\s*:\s*")\d+\.\d+\.\d+(")/m,
  },
];

function bumpPatch(version) {
  const match = /^(\d+)\.(\d+)\.(\d+)$/.exec(version);
  if (!match) {
    throw new Error(`Unexpected package.json version: ${version}`);
  }

  const patch = Number(match[3]);
  if (!Number.isSafeInteger(patch) || patch >= Number.MAX_SAFE_INTEGER) {
    throw new Error(`Patch version cannot be incremented safely: ${version}`);
  }

  return `${match[1]}.${match[2]}.${patch + 1}`;
}

const packageJson = JSON.parse(fs.readFileSync(packagePath, "utf8"));
const newVersion = bumpPatch(packageJson.version);

// Prepare and validate every update before writing any file. package.json is
// the single source of truth; Cargo and Tauri are synchronized to that version.
const updates = files.map(({ path: filePath, label, pattern }) => {
  const original = fs.readFileSync(filePath, "utf8");
  if (!pattern.test(original)) {
    throw new Error(`No root/package version field found in ${label}`);
  }

  const updated = original.replace(
    pattern,
    (_match, prefix, suffix) => `${prefix}${newVersion}${suffix}`
  );
  return { filePath, label, updated };
});

for (const { filePath, label, updated } of updates) {
  fs.writeFileSync(filePath, updated);
  console.log(`Synchronized ${label} → ${newVersion}`);
}

console.log(`\nNew synchronized version: ${newVersion}`);
