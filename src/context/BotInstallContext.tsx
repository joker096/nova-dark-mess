import React, { createContext, useContext, useState, useCallback, ReactNode } from 'react';

interface PendingBotInstall {
  id: string;
  startPayload?: string;
}

interface BotInstallContextValue {
  pendingBotInstall: PendingBotInstall | null;
  setPendingBotInstall: (bot: PendingBotInstall | null) => void;
  clearPendingBotInstall: () => void;
}

const BotInstallContext = createContext<BotInstallContextValue | null>(null);

export function BotInstallProvider({ children }: { children: ReactNode }) {
  const [pendingBotInstall, setPendingBotInstallState] = useState<PendingBotInstall | null>(null);

  const setPendingBotInstall = useCallback((bot: PendingBotInstall | null) => {
    setPendingBotInstallState(bot);
  }, []);

  const clearPendingBotInstall = useCallback(() => {
    setPendingBotInstallState(null);
  }, []);

  return (
    <BotInstallContext.Provider value={{ pendingBotInstall, setPendingBotInstall, clearPendingBotInstall }}>
      {children}
    </BotInstallContext.Provider>
  );
}

export function useBotInstall() {
  const context = useContext(BotInstallContext);
  if (!context) {
    throw new Error('useBotInstall must be used within a BotInstallProvider');
  }
  return context;
}

export default BotInstallContext;