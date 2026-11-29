import fs from 'fs';

const content = fs.readFileSync('src/components/SettingsModal.tsx', 'utf8');

// Fix the duplicate code - remove everything between the InstallConsentModal component end and DevRegistryModal comment
const installConsentEnd = content.indexOf('      />      )}');
if (installConsentEnd === -1) {
  console.log('InstallConsentModal end not found');
  process.exit(1);
}

// Find the DevRegistryModal comment
const devRegistryComment = content.indexOf('{/* Developer registry: create a local L1 bot (Phase B3) */}');
if (devRegistryComment === -1) {
  console.log('DevRegistry comment not found');
  process.exit(1);
}

// Keep everything up to the end of InstallConsentModal component (including the closing />      )})
// Then skip to the DevRegistryModal comment
const beforeInstallConsentEnd = content.substring(0, installConsentEnd + 10); // Include the />
const afterDevRegistryComment = content.substring(devRegistryComment);

const cleaned = beforeInstallConsentEnd + '\n\n' + afterDevRegistryComment;

// Now add InstallFromFileModal after DevRegistryModal
const devRegistryEnd = cleaned.indexOf('      />', cleaned.indexOf('DevRegistryModal'));
if (devRegistryEnd === -1) {
  console.log('DevRegistryModal end not found');
  process.exit(1);
}

const devRegistryEndLine = cleaned.indexOf('\n', devRegistryEnd);
const beforeDevRegistryEnd = cleaned.substring(0, devRegistryEndLine + 1);
const afterDevRegistryEnd = cleaned.substring(devRegistryEndLine + 1);

const installFromFileModal = `
      {/* Install from local manifest file (Phase B3) */}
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

const finalContent = beforeDevRegistryEnd + installFromFileModal + '\n' + afterDevRegistryEnd;

fs.writeFileSync('src/components/SettingsModal.tsx', finalContent);
console.log('Fixed SettingsModal');