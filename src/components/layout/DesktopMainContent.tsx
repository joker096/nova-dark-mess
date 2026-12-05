import React, { Suspense } from 'react';
import { KeepAlive } from '../KeepAlive';
import { DesktopScreenRenderer } from './DesktopScreenRenderer';
import { ScreenFallback } from '../ui/ScreenFallback';
import { ThreadSidebar } from '../ThreadSidebar';
import { CONTACT_PROFILES } from '../../data/mockMessengerData';
import type { ScreenId } from '../../types/navigation';

interface DesktopMainContentProps {
  desktopScreenSlots: ScreenId[];
  desktopScreenSlot: ScreenId;
  activeThreadRootId: string | null;
  currentScreen: ScreenId;
  activeChatId: string;
  account: { id: string; displayName: string; avatar?: string };
  renderScreen: (screen: ScreenId) => React.ReactNode;
  onThreadClose: () => void;
  onScrollToThreadMessage: (msgId: string) => void;
}

export const DesktopMainContent: React.FC<DesktopMainContentProps> = ({
  desktopScreenSlots,
  desktopScreenSlot,
  activeThreadRootId,
  currentScreen,
  activeChatId,
  account,
  renderScreen,
  onThreadClose,
  onScrollToThreadMessage,
}) => {
  return (
    <main id="main-content" tabIndex={-1} className="hidden lg:flex flex-1 min-w-0 h-full overflow-hidden bg-transparent flex-col relative">
      <Suspense fallback={<ScreenFallback />}>
        {desktopScreenSlots.map((screen) => (
          <KeepAlive
            key={screen}
            active={screen === desktopScreenSlot}
            className="w-full h-full min-h-0 flex flex-col"
            animation={screen === desktopScreenSlot ? 'enter' : 'none'}
          >
            {renderScreen(screen)}
          </KeepAlive>
        ))}
      </Suspense>
      {(currentScreen === 'chat' || currentScreen === 'chats') && activeThreadRootId && (
        <ThreadSidebar
          threadRootId={activeThreadRootId}
          chatId={activeChatId}
          onClose={onThreadClose}
          onScrollToMessage={onScrollToThreadMessage}
          profile={CONTACT_PROFILES[activeChatId]}
          isOwnProfile={activeChatId === account.id}
          accountDisplayName={account.displayName}
          accountAvatar={account.avatar}
        />
      )}
    </main>
  );
};