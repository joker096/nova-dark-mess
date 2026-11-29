import fs from 'fs';

const content = fs.readFileSync('src/components/SettingsModal.tsx', 'utf8');

// Find the end of BotsModal component
const botsModalEnd = content.indexOf('      />', content.indexOf('BotsModal'));
if (botsModalEnd === -1) {
  console.log('BotsModal end not found');
  process.exit(1);
}

// Find the end of the line
const botsModalEndLine = content.indexOf('\n', botsModalEnd);
if (botsModalEndLine === -1) {
  console.log('BotsModal end line not found');
  process.exit(1);
}

const beforeBotsModalEnd = content.substring(0, botsModalEndLine + 1);
const afterBotsModalEnd = content.substring(botsModalEndLine + 1);

const remainingModals = `
      {/* Install bot consent (Phase B3) */}
      <InstallConsentModal
        isOpen={installOpen}
        onClose={() => setInstallOpen(false)}
        installingBot={installingBot}
        onConfirm={confirmInstall}
        onCancel={() => setInstallOpen(false)}
        installError={installError}
        t={t}
      />

      {/* Developer registry: create a local L1 bot (Phase B3) */}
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
      />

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

const finalContent = beforeBotsModalEnd + remainingModals + '\n' + afterBotsModalEnd;

fs.writeFileSync('src/components/SettingsModal.tsx', finalContent);
console.log('Added remaining modals');