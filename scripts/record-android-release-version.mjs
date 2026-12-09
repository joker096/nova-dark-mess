import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

function parseVersion(value) {
  const match = /^(\d+)\.(\d+)\.(\d+)$/.exec(value ?? '');
  if (!match) throw new Error(`Invalid semantic version: ${value}`);
  return match.slice(1).map(Number);
}

function compareVersions(left, right) {
  const a = parseVersion(left);
  const b = parseVersion(right);
  for (let index = 0; index < 3; index += 1) {
    if (a[index] !== b[index]) return a[index] - b[index];
  }
  return 0;
}

/**
 * Record a successfully published Android version on the current main branch.
 * A newer version already present on main is never overwritten or downgraded.
 */
export function recordAndroidReleaseVersion(projectRoot, targetVersion) {
  parseVersion(targetVersion);
  const root = path.resolve(projectRoot);
  const packagePath = path.join(root, 'package.json');
  const lockPath = path.join(root, 'package-lock.json');
  const cargoPath = path.join(root, 'src-tauri', 'Cargo.toml');
  const tauriPath = path.join(root, 'src-tauri', 'tauri.conf.json');

  const packageJson = JSON.parse(fs.readFileSync(packagePath, 'utf8'));
  if (compareVersions(packageJson.version, targetVersion) > 0) {
    return { changed: false, version: packageJson.version, reason: 'main already has a newer version' };
  }

  packageJson.version = targetVersion;
  const packageLock = JSON.parse(fs.readFileSync(lockPath, 'utf8'));
  packageLock.version = targetVersion;
  if (packageLock.packages?.['']) packageLock.packages[''].version = targetVersion;

  const tauriConfig = JSON.parse(fs.readFileSync(tauriPath, 'utf8'));
  tauriConfig.version = targetVersion;

  const cargo = fs.readFileSync(cargoPath, 'utf8');
  const updatedCargo = cargo.replace(/^(version\s*=\s*)"[^"\n]+"/m, `$1"${targetVersion}"`);
  if (updatedCargo === cargo && !new RegExp(`^version\\s*=\\s*"${targetVersion.replaceAll('.', '\\.')}"$", 'm').test(cargo)) {
    throw new Error('Could not locate the root package version in src-tauri/Cargo.toml.');
  }

  fs.writeFileSync(packagePath, `${JSON.stringify(packageJson, null, 2)}\n`);
  fs.writeFileSync(lockPath, `${JSON.stringify(packageLock, null, 2)}\n`);
  fs.writeFileSync(tauriPath, `${JSON.stringify(tauriConfig, null, 2)}\n`);
  fs.writeFileSync(cargoPath, updatedCargo);

  return { changed: true, version: targetVersion };
}

const invokedPath = process.argv[1] ? pathToFileURL(path.resolve(process.argv[1])).href : '';
if (invokedPath === import.meta.url) {
  try {
    const version = process.argv[2];
    if (!version) throw new Error('Usage: node scripts/record-android-release-version.mjs x.y.z');
    const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
    const result = recordAndroidReleaseVersion(root, version);
    process.stdout.write(result.changed
      ? `Recorded successfully published Android version ${result.version}.\n`
      : `Skipped version recording: ${result.reason}.\n`);
  } catch (error) {
    process.stderr.write(`Android release version recording failed: ${error instanceof Error ? error.message : String(error)}\n`);
    process.exitCode = 1;
  }
}
