with open('src/components/ChannelScreen.tsx', 'r', encoding='utf-8') as f:
    content = f.read()

# Wrap the sibling elements at the top level in a fragment
# Find the pattern: toastMessage && (...) followed by showJumpToLatest && (...) followed by ChannelSwitcherModal
# and wrap them in a fragment

old = '''      {toastMessage && (
        <div className="fixed left-1/2 top-14 z-50 -translate-x-1/2 rounded-full border border-[var(--nova-accent-color)]/50 bg-[var(--nova-surface-high)]/95 px-3.5 py-1.5 text-xs text-[var(--nova-text-primary)] shadow-2xl backdrop-blur-md animate-in fade-in slide-in-from-top-2">
          {toastMessage}
        </div>
      )}
      
      
      {showJumpToLatest && (
        <button
          type="button"
          onClick={() => postsScrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' })}
          className="absolute bottom-20 right-4 z-30 flex h-10 w-10 items-center justify-center rounded-full bg-[var(--nova-accent-color)] text-[var(--nova-on-accent)] shadow-lg shadow-[var(--nova-accent-color)]/30 transition hover:brightness-110 active:scale-95"
          aria-label={t('channel.jumpToLatest', 'Jump to latest')}
          title={t('channel.jumpToLatest', 'Jump to latest')}
        >
          <ChevronUp className="h-4 w-4" />
        </button>
      )}

      <ChannelSwitcherModal'''

new = '''      <>
        {toastMessage && (
          <div className="fixed left-1/2 top-14 z-50 -translate-x-1/2 rounded-full border border-[var(--nova-accent-color)]/50 bg-[var(--nova-surface-high)]/95 px-3.5 py-1.5 text-xs text-[var(--nova-text-primary)] shadow-2xl backdrop-blur-md animate-in fade-in slide-in-from-top-2">
            {toastMessage}
          </div>
        )}
        
        {showJumpToLatest && (
          <button
            type="button"
            onClick={() => postsScrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' })}
            className="absolute bottom-20 right-4 z-30 flex h-10 w-10 items-center justify-center rounded-full bg-[var(--nova-accent-color)] text-[var(--nova-on-accent)] shadow-lg shadow-[var(--nova-accent-color)]/30 transition hover:brightness-110 active:scale-95"
            aria-label={t('channel.jumpToLatest', 'Jump to latest')}
            title={t('channel.jumpToLatest', 'Jump to latest')}
          >
            <ChevronUp className="h-4 w-4" />
          </button>
        )}

        <ChannelSwitcherModal'''

content = content.replace(old, new)

# Also need to close the fragment before the next major section
# Find the closing of ChannelSwitcherModal and add </> before the next component
old2 = '''      />
      
      
      <ChannelCreateModal'''
new2 = '''      />
      </>
      
      <ChannelCreateModal'''

content = content.replace(old2, new2)

with open('src/components/ChannelScreen.tsx', 'w', encoding='utf-8') as f:
    f.write(content)
print('Done')