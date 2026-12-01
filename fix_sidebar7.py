with open('src/App.tsx', 'r', encoding='utf-8') as f:
    content = f.read()

# Find the exact position after the Folders tab closing div and before the Settings button
# The pattern is: </div>\n        <div className="flex flex-col items-center gap-2">\n          {/* Settings Trigger
# We need to insert the Contacts tab between </div> and <div className="flex flex-col items-center gap-2">

old = '''        </div>
        <div className="flex flex-col items-center gap-2">
          {/* Settings Trigger (language switch moved into Settings) */}
          <button
            onClick={() => setIsSettingsOpen(true)}
            className="w-11 h-11 rounded-2xl text-[var(--nova-text-secondary)] hover:text-[var(--nova-accent-color)] hover:bg-[var(--nova-surface-raised)] flex items-center justify-center transition cursor-pointer active:bg-[var(--nova-overlay-strong)]"
            title={t('settings.title')}
            aria-label={t('settings.title')}
          >
            <Settings className="w-5 h-5" />
          </button>'''

new = '''        </div>

          {/* Contacts tab */}
          <NovaTooltip label={t('common.contacts')}>
          <button
            onClick={() => setCurrentScreen('contacts')}
            className={`w-11 h-11 rounded-2xl flex items-center justify-center transition-all duration-200 cursor-pointer relative group ${
              isDesktopContactsActive
                ? 'bg-[var(--nova-accent-color)] text-[var(--nova-text-on-accent)] shadow-lg shadow-[var(--nova-accent-color)]/30'
                : 'text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] hover:bg-[var(--nova-surface-raised)]'
            }`}
            title={t('common.contacts')}
            aria-label={t('common.contacts')}
          >
            <Users className={`w-5 h-5 ${isDesktopContactsActive ? 'fill-[var(--nova-text-on-accent)]' : ''}`} />
            {totalUnreadContacts > 0 && (
              <NovaBadge value={totalUnreadContacts} max={99} variant="danger" className="absolute -top-0.5 -right-0.5" />
            )}
            {isDesktopContactsActive && (
              <span className="absolute -left-2 w-1 h-5 rounded-r-full bg-[var(--nova-accent-color)]" />
            )}
          </button>
          </NovaTooltip>
        <div className="flex flex-col items-center gap-2">
          {/* Settings Trigger (language switch moved into Settings) */}
          <button
            onClick={() => setIsSettingsOpen(true)}
            className="w-11 h-11 rounded-2xl text-[var(--nova-text-secondary)] hover:text-[var(--nova-accent-color)] hover:bg-[var(--nova-surface-raised)] flex items-center justify-center transition cursor-pointer active:bg-[var(--nova-overlay-strong)]"
            title={t('settings.title')}
            aria-label={t('settings.title')}
          >
            <Settings className="w-5 h-5" />
          </button>'''

content = content.replace(old, new)
with open('src/App.tsx', 'w', encoding='utf-8') as f:
    f.write(content)
print('Done')