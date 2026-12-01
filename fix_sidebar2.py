with open('src/App.tsx', 'r', encoding='utf-8') as f:
    content = f.read()

old = '''          {/* Folders tab */}
          <button
            onClick={() => foldersRef.current?.openFolderModal()}
            className={`w-11 h-11 rounded-2xl flex items-center justify-center transition-all duration-200 cursor-pointer relative group text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] hover:bg-[var(--nova-surface-raised)]`}
            title={t('folders')}
            aria-label={t('folders')}
          >
            <Folder className="w-5 h-5" />
          </button>
        </div>
        <div className="flex flex-col items-center gap-2">'''

new = '''          {/* Folders tab */}
          <button
            onClick={() => foldersRef.current?.openFolderModal()}
            className={`w-11 h-11 rounded-2xl flex items-center justify-center transition-all duration-200 cursor-pointer relative group text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] hover:bg-[var(--nova-surface-raised)]`}
            title={t('folders')}
            aria-label={t('folders')}
          >
            <Folder className="w-5 h-5" />
          </button>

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
        </div>
        <div className="flex flex-col items-center gap-2">'''

content = content.replace(old, new)
with open('src/App.tsx', 'w', encoding='utf-8') as f:
    f.write(content)
print('Done')