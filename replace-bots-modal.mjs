import fs from 'fs';

const content = fs.readFileSync('src/components/SettingsModal.tsx', 'utf8');

// Find the bots modal start
const startMarker = '{/* Bots list (Phase B3) */}';
const startIdx = content.indexOf(startMarker);
if (startIdx === -1) {
  console.log('Start marker not found');
  process.exit(1);
}

// Find the matching end - we need to find the closing )} that matches the opening {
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
const oldBotsModal = content.substring(startIdx, endIdx);
console.log('Found bots modal length:', oldBotsModal.length);

const newBotsModal = `{/* Bots list (Phase B3) */}
      <BotsModal
        isOpen={botsOpen}
        onClose={() => setBotsOpen(false)}
        getBotSession={getBotSession}
        onOpenBotChat={onOpenBotChat}
        onInstallFromFile={() => setInstallFromFile(true)}
        onDevRegistry={() => setDevRegistryOpen(true)}
        availableBuiltinBots={availableBuiltinBots}
        t={t}
      />`;

if (content.includes(oldBotsModal)) {
  const updated = content.replace(oldBotsModal, newBotsModal);
  fs.writeFileSync('src/components/SettingsModal.tsx', updated);
  console.log('Replaced bots modal');
} else {
  console.log('Old bots modal not found');
  console.log('First 200 chars:', oldBotsModal.substring(0, 200));
}