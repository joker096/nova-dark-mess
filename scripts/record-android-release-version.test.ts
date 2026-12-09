/// <reference types="vitest/globals" />

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { recordAndroidReleaseVersion } from './record-android-release-version.mjs';

const roots: string[] = [];

function createProject(version = '1.0.58') {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'android-release-version-'));
  roots.push(root);
  fs.mkdirSync(path.join(root, 'src-tauri'), { recursive: true });
  fs.writeFileSync(path.join(root, 'package.json'), JSON.stringify({ name: 'fixture', version }, null, 2));
  fs.writeFileSync(path.join(root, 'package-lock.json'), JSON.stringify({
    name: 'fixture', version, lockfileVersion: 3, packages: { '': { name: 'fixture', version } },
  }, null, 2));
  fs.writeFileSync(path.join(root, 'src-tauri', 'Cargo.toml'), '[package]\nname = "fixture"\nversion = "' + version + '"\n');
  fs.writeFileSync(path.join(root, 'src-tauri', 'tauri.conf.json'), JSON.stringify({ version, identifier: 'com.example.app' }, null, 2));
  return root;
}

afterEach(() => {
  for (const root of roots.splice(0)) fs.rmSync(root, { recursive: true, force: true });
});

describe('recordAndroidReleaseVersion', () => {
  it('records a published version across npm, Cargo and Tauri manifests', () => {
    const root = createProject();
    expect(recordAndroidReleaseVersion(root, '1.0.59')).toEqual({ changed: true, version: '1.0.59' });
    expect(JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8')).version).toBe('1.0.59');
    const lock = JSON.parse(fs.readFileSync(path.join(root, 'package-lock.json'), 'utf8'));
    expect(lock.version).toBe('1.0.59');
    expect(lock.packages[''].version).toBe('1.0.59');
    expect(fs.readFileSync(path.join(root, 'src-tauri', 'Cargo.toml'), 'utf8')).toContain('version = "1.0.59"');
    expect(JSON.parse(fs.readFileSync(path.join(root, 'src-tauri', 'tauri.conf.json'), 'utf8')).version).toBe('1.0.59');
  });

  it('never downgrades a newer version already committed to main', () => {
    const root = createProject('1.0.60');
    expect(recordAndroidReleaseVersion(root, '1.0.59')).toEqual({
      changed: false, version: '1.0.60', reason: 'main already has a newer version',
    });
    expect(JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8')).version).toBe('1.0.60');
  });
});
