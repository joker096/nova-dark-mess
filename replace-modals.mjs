import fs from 'fs';

const content = fs.readFileSync('src/components/SettingsModal.tsx', 'utf8');

// Find the exact Install From File Modal content
const startMarker = '{/* Install from local manifest file (Phase B3) */}';
const startIdx = content.indexOf(startMarker);
if (startIdx === -1) {
  console.log('Install From File start marker not found');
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
const oldInstallFromFile = content.substring(startIdx, endIdx);
console.log('Found Install From File content length:', oldInstallFromFile.length);

const newInstallFromFile = `{/* Install from local manifest file (Phase B3) */}
      <InstallFromFileModal
        isOpen={installFromFile}
        onClose={() => setInstallFromFile(false)}
        onFileSelected={(manifest) => {
          setInstallingBot({ manifest, granted: [...manifest.requestedPermissions] });
          setInstallFromFile(false);
          setInstallOpen(true);
        }}
        fileError={fileError}
        t={t}
      />`;

if (content.includes(oldInstallFromFile)) {
  const updated = content.replace(oldInstallFromFile, newInstallFromFile);
  fs.writeFileSync('src/components/SettingsModal.tsx', updated);
  console.log('Replaced install from file modal');
} else {
  console.log('Install From File old string not found');
  console.log('First 200 chars:', oldInstallFromFile.substring(0, 200));
}