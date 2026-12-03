#!/usr/bin/env node
/**
 * Generate minisign keys for Tauri updater signing.
 * Run once to generate keypair, then add public key to tauri.conf.json
 * and store private key securely (GitHub Secrets).
 */

import { execSync } from 'child_process';
import fs from 'fs';
import path from 'path';

const KEY_DIR = path.join(process.cwd(), 'keys');
const PUB_KEY_FILE = path.join(KEY_DIR, 'minisign.pub');
const PRIV_KEY_FILE = path.join(KEY_DIR, 'minisign.key');

function main() {
  if (!fs.existsSync(KEY_DIR)) {
    fs.mkdirSync(KEY_DIR, { recursive: true });
  }

  if (fs.existsSync(PUB_KEY_FILE) && fs.existsSync(PRIV_KEY_FILE)) {
    console.log('Keys already exist. Delete them first to regenerate.');
    printPublicKey();
    return;
  }

  console.log('Generating minisign keypair...');

  try {
    // Generate keypair
    execSync('minisign -G -p ' + PUB_KEY_FILE + ' -s ' + PRIV_KEY_FILE, {
      stdio: 'inherit',
      cwd: process.cwd()
    });

    console.log('\n✅ Keypair generated:');
    console.log(`   Public:  ${PUB_KEY_FILE}`);
    console.log(`   Private: ${PRIV_KEY_FILE} (KEEP SECURE!)`);

    printPublicKey();

    console.log('\n📋 Next steps:');
    console.log('1. Copy the public key above to tauri.conf.json plugins.updater.pubkey');
    console.log('2. Add private key to GitHub Secrets as MINISIGN_PRIVATE_KEY');
    console.log('3. Add key password to GitHub Secrets as MINISIGN_PASSWORD');
    console.log('4. Update .github/workflows/desktop-build.yml to sign artifacts');

  } catch (error) {
    console.error('❌ Failed to generate keys. Is minisign installed?');
    console.error('   Install: cargo install minisign');
    process.exit(1);
  }
}

function printPublicKey() {
  const pubKey = fs.readFileSync(PUB_KEY_FILE, 'utf8').trim();
  console.log('\n🔑 Public key (add to tauri.conf.json):');
  console.log(pubKey);
}

main();