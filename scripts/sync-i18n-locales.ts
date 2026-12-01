import { readFileSync, readdirSync, writeFileSync } from 'fs';
import { join } from 'path';

const LOCALES_DIR = join(process.cwd(), 'src', 'locales');
const LANGUAGES = ['ru', 'uk', 'de', 'es', 'tr', 'id', 'vi', 'ar', 'th', 'fr', 'pt', 'it', 'pl', 'nl', 'sv', 'zh', 'ja', 'ko', 'hi'] as const;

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
  const enJson = JSON.parse(readFileSync(join(LOCALES_DIR, 'en.json'), 'utf-8'));
  const enFlat = flatten(enJson);
  console.log(`en.json has ${Object.keys(enFlat).size} keys`);
  
  for (const lang of LANGUAGES) {
    const langPath = join(LOCALES_DIR, `${lang}.json`);
    let langJson: Record<string, unknown> = {};
    try {
      langJson = JSON.parse(readFileSync(langPath, 'utf-8'));
    } catch {
      console.log(`  ${lang}.json not found, skipping`);
      continue;
    }
    
    const langFlat = flatten(langJson);
    const missingKeys = Object.keys(enFlat).filter(k => !(k in langFlat));
    
    if (missingKeys.length > 0) {
      console.log(`Syncing ${missingKeys.length} missing keys to ${lang}.json`);
      for (const key of missingKeys) {
        langFlat[key] = `TODO: ${enFlat[key]}`;
      }
      
      const updatedLang = unflatten(langFlat);
      writeFileSync(langPath, JSON.stringify(updatedLang, null, 2) + '\n');
    } else {
      console.log(`  ${lang}.json - OK`);
    }
  }
  
  console.log('Sync complete');
}

main();