import React, { Suspense } from 'react';
import { PanelErrorBoundary } from '../ui/PanelErrorBoundary';
import { SettingsModalOptimized } from '../SettingsModalOptimized';
import type { ScreenId } from '../../types/navigation';

interface SettingsModalWrapperProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenAnalytics: () => void;
  onOpenSites: () => void;
  getBotSession: (() => any) | undefined;
  pendingBotInstall: any;
  onBotInstallHandled: () => void;
  onOpenBotChat: (botId: string) => void;
  onOpenMeshMap: () => void;
  onOpenDocuments: () => void;
  navigate: (screen: ScreenId, params?: any) => void;
}

export const SettingsModalWrapper: React.FC<SettingsModalWrapperProps> = ({
  isOpen,
  onClose,
  onOpenAnalytics,
  onOpenSites,
  getBotSession,
  pendingBotInstall,
  onBotInstallHandled,
  onOpenBotChat,
  onOpenMeshMap,
  onOpenDocuments,
  navigate,
}) => {
  if (!isOpen) return null;

  return (
    <PanelErrorBoundary name="settings">
      <Suspense fallback={<div className="fixed inset-0 z-[95] flex items-center justify-center bg-black/65" />}>
        <SettingsModalOptimized
          isOpen={isOpen}
          onClose={onClose}
          onOpenAnalytics={onOpenAnalytics}
          onOpenSites={onOpenSites}
          getBotSession={getBotSession}
          pendingBotInstall={pendingBotInstall}
          onBotInstallHandled={onBotInstallHandled}
          onOpenBotChat={onOpenBotChat}
          onOpenMeshMap={onOpenMeshMap}
          onOpenDocuments={onOpenDocuments}
          navigate={navigate}
        />
      </Suspense>
    </PanelErrorBoundary>
  );
};