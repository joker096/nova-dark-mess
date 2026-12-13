import React from 'react';
import { MiniAppIframe } from '../MiniAppIframe';

export interface ChatMiniApp {
  botId: string;
  webAppUrl: string;
  secret: string;
}

interface ChatMiniAppOverlayProps {
  app: ChatMiniApp | null;
  onClose: () => void;
  onInlineQuery: (query: string) => void;
  onMainButtonClick: () => void;
}

/** Full-screen host for a bot Mini App opened from an inline web_app button. */
export const ChatMiniAppOverlay: React.FC<ChatMiniAppOverlayProps> = ({
  app,
  onClose,
  onInlineQuery,
  onMainButtonClick,
}) => {
  if (!app) return null;

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-[var(--nova-canvas)]/95 backdrop-blur-sm">
      <MiniAppIframe
        botId={app.botId}
        webAppUrl={app.webAppUrl}
        userId="me"
        secret={app.secret}
        onClose={onClose}
        onInlineQuery={onInlineQuery}
        onMainButtonClick={onMainButtonClick}
      />
    </div>
  );
};
