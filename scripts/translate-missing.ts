import { readFileSync, writeFileSync } from 'fs';
import { join } from 'path';

const LOCALES_DIR = join(process.cwd(), 'src', 'locales');
const LANGUAGES = ['ru', 'uk', 'de'] as const;

type Locale = Record<string, unknown>;

function loadLocale(lang: string): Locale {
  return JSON.parse(readFileSync(join(LOCALES_DIR, `${lang}.json`), 'utf-8'));
}

function saveLocale(lang: string, data: Locale): void {
  writeFileSync(join(LOCALES_DIR, `${lang}.json`), JSON.stringify(data, null, 2), 'utf-8');
}

function flatten(obj: Locale, prefix = ''): Record<string, string> {
  const result: Record<string, string> = {};
  for (const [key, value] of Object.entries(obj)) {
    const fullKey = prefix ? `${prefix}.${key}` : key;
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      Object.assign(result, flatten(value as Locale, fullKey));
    } else {
      result[fullKey] = String(value);
    }
  }
  return result;
}

function unflatten(flat: Record<string, string>): Locale {
  const result: Locale = {};
  for (const [key, value] of Object.entries(flat)) {
    const parts = key.split('.');
    let current: Locale = result;
    for (let i = 0; i < parts.length - 1; i++) {
      const part = parts[i];
      if (!(part in current) || typeof current[part] !== 'object' || current[part] === null) {
        current[part] = {};
      }
      current = current[part] as Locale;
    }
    current[parts[parts.length - 1]] = value;
  }
  return result;
}

// Translation function using MyMemory API (1000 requests/day free)
async function translateText(text: string, targetLang: string, sourceLang = 'en'): Promise<string> {
  const params = new URLSearchParams({
    q: text,
    langpair: `${sourceLang}|${targetLang}`,
    de: 'noreply@nova-messenger.app',
  });

  const response = await fetch(`https://api.mymemory.translated.net/get?${params}`);

  if (!response.ok) {
    throw new Error(`Translation error: ${response.status}`);
  }

  const data = await response.json();
  
  if (data.responseStatus !== 200) {
    throw new Error(`MyMemory error: ${data.responseDetails}`);
  }
  
  return data.responseData.translatedText;
}

async function main() {
  // Load English reference
  const enLocale = loadLocale('en');
  const enFlat = flatten(enLocale);
  const enKeys = Object.keys(enFlat).sort();

  for (const lang of LANGUAGES) {
    console.log(`\nProcessing ${lang}...`);
    const locale = loadLocale(lang);
    const flat = flatten(locale);
    const keys = Object.keys(flat).sort();
    
    const missing = enKeys.filter(k => !(k in flat));
    console.log(`  Missing keys: ${missing.length}`);

    if (missing.length === 0) {
      console.log(`  ${lang} is complete!`);
      continue;
    }

    // Translate missing keys in batches to avoid rate limits
    const batchSize = 10;
    const translated: Record<string, string> = { ...flat };
    
    for (let i = 0; i < missing.length; i += batchSize) {
      const batch = missing.slice(i, i + batchSize);
      console.log(`  Translating batch ${i / batchSize + 1}/${Math.ceil(missing.length / batchSize)} (${batch.length} keys)...`);
      
      for (const key of batch) {
        const englishText = enFlat[key];
        try {
          const translatedText = await translateText(englishText, lang);
          translated[key] = translatedText;
          console.log(`    ${key}: "${englishText}" -> "${translatedText}"`);
        } catch (error) {
          console.error(`    Failed to translate ${key}: ${error}`);
          // Keep English as fallback
          translated[key] = englishText;
        }
        // Small delay to be nice to the free API
        await new Promise(r => setTimeout(r, 200));
      }
    }

    // Save updated locale
    const updatedLocale = unflatten(translated);
    saveLocale(lang, updatedLocale);
    console.log(`  Saved ${lang}.json`);
  }

  console.log('\nDone!');
}

main().catch(console.error);