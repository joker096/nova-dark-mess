import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const sourcePath = resolve(process.cwd(), 'public/.well-known/assetlinks.json');
const outputPath = resolve(process.cwd(), 'dist/.well-known/assetlinks.json');
const source = readFileSync(sourcePath, 'utf8');
const output = readFileSync(outputPath, 'utf8');

const parsed = JSON.parse(output);
if (!Array.isArray(parsed)) {
  throw new Error('dist/.well-known/assetlinks.json must contain a JSON statement array.');
}
if (source !== output) {
  throw new Error('Vite output does not contain the exact Digital Asset Links source file.');
}

console.log('Digital Asset Links asset is present in dist/.well-known/assetlinks.json.');
if (parsed.length === 0) {
  console.log('No app association is published yet: empty statement list is intentional until the Play App Signing SHA-256 is verified.');
}
