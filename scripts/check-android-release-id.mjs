import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

// This is the already-published Google Play package. Keep it stable for updates.
const PUBLISHED_PLAY_APPLICATION_IDS = new Set(['com.messanger.e2e']);
const PLACEHOLDER_SEGMENTS = new Set([
  'debug',
  'e2e',
  'example',
  'placeholder',
  'sample',
  'test',
]);

/**
 * Validate that Tauri and Android Gradle agree on a permanent Play identity.
 * Throws before a release script can modify versions or produce an AAB.
 */
export function validateAndroidReleaseIdentifier(tauriIdentifier, gradleApplicationId) {
  if (typeof tauriIdentifier !== 'string' || !tauriIdentifier.trim()) {
    throw new Error('src-tauri/tauri.conf.json is missing a non-empty identifier.');
  }
  if (tauriIdentifier !== tauriIdentifier.trim()) {
    throw new Error('The Tauri application identifier contains surrounding whitespace.');
  }
  if (!/^[A-Za-z][A-Za-z0-9_]*(?:\.[A-Za-z][A-Za-z0-9_]*)+$/.test(tauriIdentifier)) {
    throw new Error(`Invalid Android Application ID "${tauriIdentifier}". Use at least two dot-separated package segments.`);
  }
  const isPublishedPlayApplication = PUBLISHED_PLAY_APPLICATION_IDS.has(tauriIdentifier);
  const segments = tauriIdentifier.toLowerCase().split('.');
  const placeholder = isPublishedPlayApplication
    ? undefined
    : segments.find((segment) => PLACEHOLDER_SEGMENTS.has(segment));
  if (placeholder) {
    throw new Error(
      `The Application ID contains the placeholder segment "${placeholder}". Choose the permanent Google Play ID before release.`,
    );
  }

  if (typeof gradleApplicationId !== 'string' || !gradleApplicationId.trim()) {
    throw new Error('Android Gradle app/build.gradle.kts is missing applicationId.');
  }
  if (gradleApplicationId !== tauriIdentifier) {
    throw new Error(
      `Application ID mismatch: tauri.conf.json uses "${tauriIdentifier}" but Android Gradle uses "${gradleApplicationId}".`,
    );
  }

  return tauriIdentifier;
}

export function checkAndroidReleaseIdentifier(projectRoot) {
  const scriptDirectory = dirname(fileURLToPath(import.meta.url));
  const root = projectRoot ? resolve(projectRoot) : resolve(scriptDirectory, '..');
  const tauriConfigPath = resolve(root, 'src-tauri', 'tauri.conf.json');
  const gradlePath = resolve(root, 'src-tauri', 'gen', 'android', 'app', 'build.gradle.kts');

  const tauriConfig = JSON.parse(readFileSync(tauriConfigPath, 'utf8'));
  const gradle = readFileSync(gradlePath, 'utf8');
  const applicationIdMatch = gradle.match(/^\s*applicationId\s*=\s*["']([^"']+)["']\s*$/m);
  const gradleApplicationId = applicationIdMatch?.[1];

  return validateAndroidReleaseIdentifier(tauriConfig.identifier, gradleApplicationId);
}

const invokedPath = process.argv[1] ? pathToFileURL(resolve(process.argv[1])).href : '';
if (invokedPath === import.meta.url) {
  try {
    const identifier = checkAndroidReleaseIdentifier();
    process.stdout.write(`Android release Application ID verified: ${identifier}\n`);
  } catch (error) {
    process.stderr.write(`Android release blocked: ${error instanceof Error ? error.message : String(error)}\n`);
    process.exitCode = 1;
  }
}
