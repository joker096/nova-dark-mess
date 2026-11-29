import fs from 'fs';

const content = fs.readFileSync('src/components/SettingsModal.tsx', 'utf8');

// Find the install consent modal start
const startMarker = '{/* Install bot consent (Phase B3) */}';
const startIdx = content.indexOf(startMarker);
if (startIdx === -1) {
  console.log('Install consent start marker not found');
  process.exit(1);
}

// Find the matching end
let braceCount = 0;
let inString = false;
let stringChar = '';
let i = startIdx;
for (; i < content.length; i++) {
  const char = content[i];
  
  if (!inString && (char === '"' || char === "'" || char === '`')) {
    inString = true;
    stringChar = char;
  } else if (inString && char === stringChar && content[i - 1] !== '\\') {
    inString = false;
  }
  
  if (!inString) {
    if (char === '(' || char === '{' || char === '[') braceCount++;
    if (char === ')' || char === '}' || char === ']') braceCount--;
    
    if (braceCount === 0 && char === ')' && content[i + 1] === '}') {
      break;
    }
  }
}

const endIdx = i + 2;
const oldInstallConsent = content.substring(startIdx, endIdx);
console.log('Found install consent modal length:', oldInstallConsent.length);

const newInstallConsent = `{/* Install bot consent (Phase B3) */}
      <InstallConsentModal
        isOpen={installOpen}
        onClose={() => setInstallOpen(false)}
        installingBot={installingBot}
        onConfirm={confirmInstall}
        onCancel={() => setInstallOpen(false)}
        installError={installError}
        t={t}
      />`;

if (content.includes(oldInstallConsent)) {
  const updated = content.replace(oldInstallConsent, newInstallConsent);
  fs.writeFileSync('src/components/SettingsModal.tsx', updated);
  console.log('Replaced install consent modal');
} else {
  console.log('Install consent old string not found');
}