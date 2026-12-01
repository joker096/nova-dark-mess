import { readFileSync, readdirSync, statSync, writeFileSync } from 'fs';
import { join, relative } from 'path';

const SRC_DIR = join(process.cwd(), 'src');
const LOCALES_DIR = join(process.cwd(), 'src', 'locales');

function walk(dir: string, files: string[] = []): string[] {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) {
      if (entry === 'locales' || entry === 'node_modules') continue;
      walk(full, files);
    } else if (/\.(ts|tsx)$/.test(entry) && !/\.test\.(ts|tsx)$/.test(entry)) {
      files.push(full);
    }
  }
  return files;
}

function extractKeys(): Map<string, { file: string; fallback: string; line: number }> {
  const keys = new Map<string, { file: string; fallback: string; line: number }>();
  const callPattern = /\bt\(\s*['"]([A-Za-z0-9_.-]+)['"]\s*(?:,\s*(['"])(.*?)\2)?/g;

  for (const file of walk(SRC_DIR)) {
    const source = readFileSync(file, 'utf-8');
    const lines = source.split('\n');
    
    let match;
    while ((match = callPattern.exec(source)) !== null) {
      const [, key, , fallback] = match;
      if (key.includes('${')) continue;
      
      const matchIndex = match.index || 0;
      const lineNumber = source.substring(0, matchIndex).split('\n').length;
      
      if (!keys.has(key)) {
        keys.set(key, {
          file: relative(process.cwd(), file),
          fallback: fallback || '',
          line: lineNumber,
        });
      }
    }
  }
  
  return keys;
}

function loadEnJson(): Record<string, unknown> {
  return JSON.parse(readFileSync(join(LOCALES_DIR, 'en.json'), 'utf-8'));
}

function flatten(obj: Record<string, unknown>, prefix = ''): Record<string, string> {
  const result: Record<string, string> = {};
  for (const [key, value] of Object.entries(obj)) {
    const fullKey = prefix ? `${prefix}.${key}` : key;
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      Object.assign(result, flatten(value as Record<string, unknown>, fullKey));
    } else {
      result[fullKey] = String(value);
    }
  }
  return result;
}

function unflatten(flat: Record<string, string>): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(flat).sort()) {
    const parts = key.split('.');
    let current: Record<string, unknown> = result;
    for (let i = 0; i < parts.length - 1; i++) {
      if (!(parts[i] in current)) {
        current[parts[i]] = {};
      } else if (typeof current[parts[i]] === 'string') {
        // Parent is already a string (TODO value), convert to object
        current[parts[i]] = {};
      }
      current = current[parts[i]] as Record<string, unknown>;
    }
    current[parts[parts.length - 1]] = value;
  }
  return result;
}

function main() {
  console.log('Extracting i18n keys from source...');
  const extractedKeys = extractKeys();
  console.log(`Found ${extractedKeys.size} unique keys in source`);
  
  const enJson = loadEnJson();
  const enFlat = flatten(enJson);
  console.log(`en.json has ${Object.keys(enFlat).size} keys`);
  
  // Find missing keys
  const missingKeys: Map<string, { file: string; fallback: string; line: number }> = new Map();
  for (const [key, info] of extractedKeys) {
    if (!enFlat[key]) {
      missingKeys.set(key, info);
    }
  }
  
  if (missingKeys.size > 0) {
    console.log(`\nMissing keys in en.json (${missingKeys.size}):`);
    for (const [key, info] of missingKeys) {
      console.log(`  ${key} (${info.file}:${info.line}) ${info.fallback ? `// ${info.fallback}` : ''}`);
    }
    
    // Add stubs with fallback or TODO
    for (const [key, info] of missingKeys) {
      enFlat[key] = info.fallback || `TODO: ${key}`;
    }
    
    const updatedEn = unflatten(enFlat);
    writeFileSync(join(LOCALES_DIR, 'en.json'), JSON.stringify(updatedEn, null, 2) + '\n');
    console.log('\nAdded missing keys to en.json with TODO: prefix');
  } else {
    console.log('\nAll keys present in en.json');
  }
  
  // Report keys in en.json not used in source
  const unusedKeys = Object.keys(enFlat).filter(k => !extractedKeys.has(k));
  if (unusedKeys.length > 0) {
    console.log(`\nPotentially unused keys in en.json (${unusedKeys.length}):`);
    for (const key of unusedKeys.slice(0, 50)) {
      console.log(`  ${key}`);
    }
    if (unusedKeys.length > 50) {
      console.log(`  ... and ${unusedKeys.length - 50} more`);
    }
  }
}

main();