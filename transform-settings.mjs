import fs from 'fs';

const content = fs.readFileSync('src/components/SettingsModal.tsx', 'utf8');

let transformed = content;

// 1. Add imports for new modal components
const importSection = `import { CryptoCheckoutModal } from './CryptoCheckoutModal';
import { LegalModal } from './LegalModal';
import { SanctionScreen } from './SanctionScreen';
import { AccountSwitcher } from './AccountSwitcher';`;

const newImportSection = `import { CryptoCheckoutModal } from './CryptoCheckoutModal';
import { LegalModal } from './LegalModal';
import { SanctionScreen } from './SanctionScreen';
import { AccountSwitcher } from './AccountSwitcher';
import { BotsModal } from './settings/BotsModal';
import { InstallConsentModal } from './settings/InstallConsentModal';
import { DevRegistryModal } from './settings/DevRegistryModal';
import { InstallFromFileModal } from './settings/InstallFromFileModal';`;

transformed = transformed.replace(importSection, newImportSection);

// 2. Add availableBuiltinBots constant after bots state
const botsStateSection = `// --- Bots (Phase B3) ---
  const [botsOpen, setBotsOpen] = useState(false);
  const [installOpen, setInstallOpen] = useState(false);
  const [installingBot, setInstallingBot] = useState<{ manifest: InstalledBot['manifest']; granted: BotPermission[] } | null>(null);
  const [installError, setInstallError] = useState<string | null>(null);
  /** Developer registry: create a local L1 bot manifest + keypair in the vault. */
  const [devRegistryOpen, setDevRegistryOpen] = useState(false);
  const [devName, setDevName] = useState('');
  const [devUsername, setDevUsername] = useState('');
  const [devDesc, setDevDesc] = useState('');
  const [devCreating, setDevCreating] = useState(false);
  const [devError, setDevError] = useState<string | null>(null);
  /** Install from a local manifest file. */
  const [installFromFile, setInstallFromFile] = useState(false);
  const [fileManifest, setFileManifest] = useState<BotManifest | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimer = useRef<number | null>(null);`;

const newBotsStateSection = `// --- Bots (Phase B3) ---
  const [botsOpen, setBotsOpen] = useState(false);
  const [installOpen, setInstallOpen] = useState(false);
  const [installingBot, setInstallingBot] = useState<{ manifest: InstalledBot['manifest']; granted: BotPermission[] } | null>(null);
  const [installError, setInstallError] = useState<string | null>(null);
  /** Developer registry: create a local L1 bot manifest + keypair in the vault. */
  const [devRegistryOpen, setDevRegistryOpen] = useState(false);
  const [devName, setDevName] = useState('');
  const [devUsername, setDevUsername] = useState('');
  const [devDesc, setDevDesc] = useState('');
  const [devCreating, setDevCreating] = useState(false);
  const [devError, setDevError] = useState<string | null>(null);
  /** Install from a local manifest file. */
  const [installFromFile, setInstallFromFile] = useState(false);
  const [fileManifest, setFileManifest] = useState<BotManifest | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimer = useRef<number | null>(null);

  // Available built-in bots for the BotsModal
  const [availableBuiltinBots] = useState<BotManifest[]>([
    movieCatalogBotManifest,
    novafatherManifest,
    echoBotManifest,
  ]);`;

transformed = transformed.replace(botsStateSection, newBotsStateSection);

// 3. Replace the inline bots modal with BotsModal component
function findBlockEnd(content, startIdx) {
  let braceCount = 0;
  let inString = false;
  let stringChar = '';
  for (let i = startIdx; i < content.length; i++) {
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
        return i + 2;
      }
    }
  }
  return -1;
}

// Replace Bots list modal
const botsListStart = transformed.indexOf('{/* Bots list (Phase B3) */}');
if (botsListStart !== -1) {
  const botsListEnd = findBlockEnd(transformed, botsListStart);
  if (botsListEnd !== -1) {
    const oldBotsModal = transformed.substring(botsListStart, botsListEnd);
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
    transformed = transformed.substring(0, botsListStart) + newBotsModal + transformed.substring(botsListEnd);
  }
}

// Replace Install bot consent modal
const installConsentStart = transformed.indexOf('{/* Install bot consent (Phase B3) */}');
if (installConsentStart !== -1) {
  const installConsentEnd = findBlockEnd(transformed, installConsentStart);
  if (installConsentEnd !== -1) {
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
    transformed = transformed.substring(0, installConsentStart) + newInstallConsent + transformed.substring(installConsentEnd);
  }
}

// Replace Developer registry modal
const devRegistryStart = transformed.indexOf('{/* Developer registry: create a local L1 bot (Phase B3) */}');
if (devRegistryStart !== -1) {
  const devRegistryEnd = findBlockEnd(transformed, devRegistryStart);
  if (devRegistryEnd !== -1) {
    const newDevRegistry = `{/* Developer registry: create a local L1 bot (Phase B3) */}
      <DevRegistryModal
        isOpen={devRegistryOpen}
        onClose={() => setDevRegistryOpen(false)}
        onCreate={createLocalBot}
        devName={devName}
        setDevName={setDevName}
        devUsername={devUsername}
        setDevUsername={setDevUsername}
        devDesc={devDesc}
        setDevDesc={setDevDesc}
        devCreating={devCreating}
        devError={devError}
        t={t}
      />`;
    transformed = transformed.substring(0, devRegistryStart) + newDevRegistry + transformed.substring(devRegistryEnd);
  }
}

// Replace Install from file modal
const installFromFileStart = transformed.indexOf('{/* Install from local manifest file (Phase B3) */}');
if (installFromFileStart !== -1) {
  const installFromFileEnd = findBlockEnd(transformed, installFromFileStart);
  if (installFromFileEnd !== -1) {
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
    transformed = transformed.substring(0, installFromFileStart) + newInstallFromFile + transformed.substring(installFromFileEnd);
  }
}

// Write the transformed content
fs.writeFileSync('src/components/SettingsModal.tsx', transformed);
console.log('Transformed SettingsModal.tsx successfully');