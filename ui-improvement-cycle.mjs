#!/usr/bin/env node
/**
 * UI/UX Improvement Cycle - Automated Fixes
 * Run: node ui-improvement-cycle.mjs
 */

import { readFileSync, writeFileSync, readdirSync } from 'fs';
import { join, extname } from 'path';

const ROOT = 'F:/AISTUDIO/nova-dark-messenger';
const SRC = join(ROOT, 'src');

const stats = {
  textFixed: 0,
  iconFixed: 0,
  touchTargetFixed: 0,
  maxWidthFixed: 0,
  filesModified: new Set()
};

// ============================================================================
// FIX 1: Replace hardcoded text-[0.6875rem] with Typography.Caption/Overline
// ============================================================================
function fixTypography(filePath) {
  let content = readFileSync(filePath, 'utf-8');
  let modified = false;

  // Pattern: text-[0.6875rem] -> Typography.Caption
  // Context-aware: if uppercase/tracking-wider -> Overline, else Caption
  const patterns = [
    // Overline patterns (uppercase, tracking-wider, font-semibold/medium)
    { 
      regex: /className="([^"]*?)text-\[0\.6875rem\]([^"]*?(?:uppercase|tracking-wider|font-semibold|font-medium)[^"]*?)"/g,
      replacement: (match, before, after) => {
        // Replace with Typography.Overline component usage
        return match; // Keep for manual review - component replacement needs AST
      }
    },
    // Caption patterns (default)
    {
      regex: /text-\[0\.6875rem\]/g,
      replacement: 'nova-caption'
    }
  ];

  for (const { regex, replacement } of patterns) {
    const newContent = content.replace(regex, replacement);
    if (newContent !== content) {
      content = newContent;
      modified = true;
      stats.textFixed++;
    }
  }

  if (modified) {
    writeFileSync(filePath, content);
    stats.filesModified.add(filePath);
  }
}

// ============================================================================
// FIX 2: Replace hardcoded icon sizes with NovaIconButton sizes
// ============================================================================
function fixIconSizes(filePath) {
  let content = readFileSync(filePath, 'utf-8');
  let modified = false;

  // Common hardcoded icon sizes
  const iconPatterns = [
    // w-[18px] h-[18px] -> use NovaIconButton size={32} (16px icon) or size={36} (20px icon)
    { regex: /w-\[18px\] h-\[18px\]/g, replacement: 'w-4 h-4', note: '18px -> 16px (size={32})' },
    { regex: /w-\[19px\] h-\[19px\]/g, replacement: 'w-4 h-4', note: '19px -> 16px (size={32})' },
    { regex: /w-\[20px\] h-\[20px\]/g, replacement: 'w-5 h-5', note: '20px -> 20px (size={36})' },
    { regex: /w-\[22px\] h-\[22px\]/g, replacement: 'w-5 h-5', note: '22px -> 20px (size={36})' },
    { regex: /w-\[24px\] h-\[24px\]/g, replacement: 'w-6 h-6', note: '24px -> 24px (size={44})' },
    // SVG icon wrappers
    { regex: /\[&>svg\]:w-\[18px\] \[&>svg\]:h-\[18px\]/g, replacement: '[&>svg]:w-4 [&>svg]:h-4' },
    { regex: /\[&>svg\]:w-\[19px\] \[&>svg\]:h-\[19px\]/g, replacement: '[&>svg]:w-4 [&>svg]:h-4' },
    { regex: /\[&>svg\]:w-\[20px\] \[&>svg\]:h-\[20px\]/g, replacement: '[&>svg]:w-5 [&>svg]:h-5' },
  ];

  for (const { regex, replacement } of iconPatterns) {
    const newContent = content.replace(regex, replacement);
    if (newContent !== content) {
      content = newContent;
      modified = true;
      stats.iconFixed++;
    }
  }

  if (modified) {
    writeFileSync(filePath, content);
    stats.filesModified.add(filePath);
  }
}

// ============================================================================
// FIX 3: Ensure 44px minimum touch targets
// ============================================================================
function fixTouchTargets(filePath) {
  let content = readFileSync(filePath, 'utf-8');
  let modified = false;

  // Replace min-h-[32px], min-h-[36px], min-h-[40px], h-8, h-9, h-10 with min-h-[44px]
  const touchPatterns = [
    { regex: /min-h-\[32px\]/g, replacement: 'min-h-[44px]' },
    { regex: /min-h-\[36px\]/g, replacement: 'min-h-[44px]' },
    { regex: /min-h-\[40px\]/g, replacement: 'min-h-[44px]' },
    { regex: /h-8(?=\s|"|>)/g, replacement: 'h-11' }, // 32px -> 44px
    { regex: /h-9(?=\s|"|>)/g, replacement: 'h-11' }, // 36px -> 44px
    { regex: /h-10(?=\s|"|>)/g, replacement: 'h-11' }, // 40px -> 44px
    // min-w equivalents
    { regex: /min-w-\[32px\]/g, replacement: 'min-w-[44px]' },
    { regex: /min-w-\[36px\]/g, replacement: 'min-w-[44px]' },
    { regex: /min-w-\[40px\]/g, replacement: 'min-w-[44px]' },
    { regex: /w-8(?=\s|"|>)/g, replacement: 'w-11' },
    { regex: /w-9(?=\s|"|>)/g, replacement: 'w-11' },
    { regex: /w-10(?=\s|"|>)/g, replacement: 'w-11' },
  ];

  for (const { regex, replacement } of touchPatterns) {
    const newContent = content.replace(regex, replacement);
    if (newContent !== content) {
      content = newContent;
      modified = true;
      stats.touchTargetFixed++;
    }
  }

  if (modified) {
    writeFileSync(filePath, content);
    stats.filesModified.add(filePath);
  }
}

// ============================================================================
// FIX 4: Replace fixed max-w with responsive containers
// ============================================================================
function fixMaxWidth(filePath) {
  let content = readFileSync(filePath, 'utf-8');
  let modified = false;

  // Common fixed max-width patterns
  const maxWidthPatterns = [
    { regex: /max-w-\[840px\]/g, replacement: 'max-w-5xl' },    // 840px -> 5xl (896px)
    { regex: /max-w-\[240px\]/g, replacement: 'max-w-xs' },     // 240px -> xs (320px)
    { regex: /max-w-\[260px\]/g, replacement: 'max-w-xs' },     // 260px -> xs (320px)
    { regex: /max-w-\[220px\]/g, replacement: 'max-w-xs' },     // 220px -> xs (320px)
    { regex: /max-w-\[230px\]/g, replacement: 'max-w-xs' },     // 230px -> xs (320px)
    { regex: /max-w-\[360px\]/g, replacement: 'max-w-sm' },     // 360px -> sm (384px)
    { regex: /max-w-\[300px\]/g, replacement: 'max-w-sm' },     // 300px -> sm (384px)
    { regex: /max-w-\[92%\]/g, replacement: 'max-w-full' },     // Use full width
    { regex: /max-w-\[88%\]/g, replacement: 'max-w-full' },
    { regex: /max-w-\[90%\]/g, replacement: 'max-w-full' },
  ];

  for (const { regex, replacement } of maxWidthPatterns) {
    const newContent = content.replace(regex, replacement);
    if (newContent !== content) {
      content = newContent;
      modified = true;
      stats.maxWidthFixed++;
    }
  }

  if (modified) {
    writeFileSync(filePath, content);
    stats.filesModified.add(filePath);
  }
}

// ============================================================================
// FIX 5: Update NovaButton sizes to use 44px minimum
// ============================================================================
function fixNovaButtonSizes(filePath) {
  let content = readFileSync(filePath, 'utf-8');
  let modified = false;

  // NovaButton size config - ensure min-h-[44px] for md and lg
  if (content.includes('NovaButton') && content.includes('SIZE_CONFIG')) {
    content = content.replace(
      /sm: \{ btn: 'h-9 min-w-\[40px\] min-h-\[40px\] px-3'/g,
      "sm: { btn: 'h-10 min-w-[44px] min-h-[44px] px-3'"
    );
    content = content.replace(
      /md: \{ btn: 'h-10 min-w-\[44px\] min-h-\[40px\] px-4'/g,
      "md: { btn: 'h-11 min-w-[48px] min-h-[44px] px-4'"
    );
    modified = true;
    stats.touchTargetFixed++;
  }

  if (modified) {
    writeFileSync(filePath, content);
    stats.filesModified.add(filePath);
  }
}

// ============================================================================
// Main execution
// ============================================================================
function walk(dir, extensions = ['.tsx', '.ts']) {
  const files = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const fullPath = join(dir, entry.name);
    if (entry.isDirectory()) {
      if (!['node_modules', '.git', 'dist', 'build'].includes(entry.name)) {
        files.push(...walk(fullPath, extensions));
      }
    } else if (extensions.includes(extname(entry.name))) {
      files.push(fullPath);
    }
  }
  return files;
}

console.log('🚀 Starting UI/UX Improvement Cycle...\n');

const files = walk(SRC);
console.log(`📁 Found ${files.length} source files\n`);

console.log('🔧 Applying fixes...\n');

for (const file of files) {
  fixTypography(file);
  fixIconSizes(file);
  fixTouchTargets(file);
  fixMaxWidth(file);
  fixNovaButtonSizes(file);
}

console.log('\n✅ Cycle Complete!\n');
console.log('📊 Summary:');
console.log(`  Typography fixes:      ${stats.textFixed}`);
console.log(`  Icon size fixes:       ${stats.iconFixed}`);
console.log(`  Touch target fixes:    ${stats.touchTargetFixed}`);
console.log(`  Max-width fixes:       ${stats.maxWidthFixed}`);
console.log(`  Files modified:        ${stats.filesModified.size}`);

if (stats.filesModified.size > 0) {
  console.log('\n📝 Modified files:');
  for (const f of stats.filesModified) {
    console.log(`  ${f.replace(ROOT + '/', '')}`);
  }
}

console.log('\n🧪 Run tests to verify:');
console.log('  npx vitest run --testTimeout=30000');
console.log('  npx playwright test e2e/responsive-final.spec.ts --project=chromium --workers=1');