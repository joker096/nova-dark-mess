import fs from 'fs';

const content = fs.readFileSync('src/components/SettingsModal.tsx', 'utf8');

// Remove the duplicate InstallConsentModal code (lines 2667-2702)
const duplicateStart = content.indexOf('      )}') + 7; // After the first InstallConsentModal
// Find the second occurrence of the duplicate block
const duplicateBlock = `      )}
                    </button>
                  ))}
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setInstallOpen(false)}
                    className="flex-1 py-2 rounded-xl bg-[var(--nova-overlay-weak)] border border-[var(--nova-border-subtle)] text-[11px] font-medium text-[var(--nova-text-secondary)] hover:bg-white/[0.1] transition cursor-pointer"
                  >
                    {t('bot.cancel')}
                  </button>
                  <button
                    type="button"
                    disabled={installingBot.granted.length === 0}
                    onClick={confirmInstall}
                    className={\`flex-1 py-2 rounded-xl text-[11px] font-medium text-[var(--nova-text-primary)] transition cursor-pointer \${installingBot.granted.length === 0
                        ? 'bg-[var(--nova-overlay-weak)] border-[var(--nova-border-subtle)] text-[var(--nova-text-muted)] cursor-not-allowed'
                        : 'bg-[var(--nova-accent-color)] border border-[var(--nova-accent-color)]/30 hover:bg-[var(--nova-accent-color)]/20 active:scale-95'
                    }\`}
                  >
                    {t('bot.grantAll')}
                  </button>
                </div>
              </div>
              <div className="p-4 border-t border-[var(--nova-border-subtle)] flex gap-2">
                <button
                  onClick={() => setBotsOpen(false)}
                  className="flex-1 py-2 rounded-xl bg-[var(--nova-overlay-weak)] border border-[var(--nova-border-subtle)] text-[12px] font-medium text-[var(--nova-text-secondary)] hover:bg-white/[0.1] transition cursor-pointer"
                >
                  {t('common.close')}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}`;

// Find the first occurrence of the InstallConsentModal component (the new one)
const firstComponentEnd = content.indexOf('      />      )}') + 10;
if (firstComponentEnd > 0) {
  // Find the duplicate block after that
  const afterFirst = content.substring(firstComponentEnd);
  const duplicateIdx = afterFirst.indexOf('      )}');
  if (duplicateIdx > 0) {
    const fullDuplicateIdx = firstComponentEnd + duplicateIdx + 7;
    // Remove from duplicateIdx to the end of the duplicate block
    // Let's find the DevRegistryModal start
    const devRegistryStart = content.indexOf('{/* Developer registry: create a local L1 bot (Phase B3) */}');
    if (devRegistryStart > fullDuplicateIdx) {
      const cleaned = content.substring(0, fullDuplicateIdx) + content.substring(devRegistryStart);
      fs.writeFileSync('src/components/SettingsModal.tsx', cleaned);
      console.log('Cleaned up duplicate InstallConsentModal code');
    } else {
      console.log('DevRegistryModal not found after duplicate');
    }
  } else {
    console.log('Duplicate end not found');
  }
} else {
  console.log('First component end not found');
}