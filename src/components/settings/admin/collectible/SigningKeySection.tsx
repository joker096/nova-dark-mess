import React, { useState } from 'react';
import { IconLock as Lock, IconLockOpen as LockOpen, IconCopy as Copy, IconPlus as PlusCircle } from '@tabler/icons-react';
import { Typography, NovaButton as Button, NovaInput as Input } from '../../../../lib/ui';
import type { TFunction } from 'i18next';

interface SigningKeySectionProps {
  generatedKeyPair: { privateKey: string; publicKey: string } | null;
  showPrivateKey: boolean;
  setShowPrivateKey: (value: boolean) => void;
  creatorPrivateKey: string;
  setCreatorPrivateKey: (value: string) => void;
  onGenerateKeyPair: () => void;
  onCopy: (text: string, label: string) => void;
  t: TFunction<'translation', undefined>;
}

export const SigningKeySection: React.FC<SigningKeySectionProps> = ({
  generatedKeyPair,
  showPrivateKey,
  setShowPrivateKey,
  creatorPrivateKey,
  setCreatorPrivateKey,
  onGenerateKeyPair,
  onCopy,
  t,
}) => {
  if (!generatedKeyPair) {
    return (
      <div className="p-3 rounded-xl bg-[var(--nova-overlay-weak)] border border-[var(--nova-border-subtle)]">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <span className="w-4 h-4 text-[var(--nova-text-muted)]">🔐</span>
            <Typography.Label>Ed25519 Signing Key</Typography.Label>
          </div>
          <Button variant="ghost" size="sm" onClick={onGenerateKeyPair}>
            <span className="w-3.5 h-3.5 inline mr-1">➕</span>
            Generate Key Pair
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="p-3 rounded-xl bg-[var(--nova-overlay-weak)] border border-[var(--nova-border-subtle)]">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <span className="w-4 h-4 text-[var(--nova-text-muted)]">🔐</span>
          <Typography.Label>Ed25519 Signing Key</Typography.Label>
        </div>
        <Button variant="ghost" size="sm" onClick={onGenerateKeyPair}>
          <span className="w-3.5 h-3.5 inline mr-1">➕</span>
          Generate Key Pair
        </Button>
      </div>

      <div>
        <div className="mb-3 p-3 rounded-lg bg-[var(--nova-surface)] border border-[var(--nova-border-subtle)]">
          <div className="flex items-center justify-between mb-2">
            <Typography.Caption className="text-[var(--nova-text-secondary)]">Generated Keys</Typography.Caption>
            <button
              onClick={() => setShowPrivateKey(!showPrivateKey)}
              className="text-xs text-[var(--nova-accent-color)] hover:underline"
            >
              {showPrivateKey ? 'Hide Private Key' : 'Show Private Key'}
            </button>
          </div>
          <div className="space-y-2 text-xs font-mono">
            <div>
              <Typography.Caption className="text-[var(--nova-text-muted)] mb-1">Public Key</Typography.Caption>
              <div className="flex items-center gap-2">
                <code className="flex-1 bg-[var(--nova-canvas)] p-2 rounded border border-[var(--nova-border-subtle)] break-all">
                  {generatedKeyPair.publicKey}
                </code>
                <button
                  onClick={() => onCopy(generatedKeyPair.publicKey, 'Public key')}
                  className="p-1.5 rounded-lg bg-[var(--nova-overlay-weak)] hover:bg-[var(--nova-overlay-medium)] text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] transition"
                >
                  <span className="w-3.5 h-3.5">📋</span>
                </button>
              </div>
            </div>
            <div>
              <Typography.Caption className="text-[var(--nova-text-muted)] mb-1">Private Key</Typography.Caption>
              <div className="flex items-center gap-2">
                <code className="flex-1 bg-[var(--nova-canvas)] p-2 rounded border border-[var(--nova-border-subtle)] break-all">
                  {showPrivateKey ? '••••••••••••••••••••••••••••••••••••' : generatedKeyPair.privateKey}
                </code>
                <button
                  onClick={() => onCopy(generatedKeyPair.privateKey, 'Private key')}
                  disabled={!showPrivateKey}
                  className="p-1.5 rounded-lg bg-[var(--nova-overlay-weak)] hover:bg-[var(--nova-overlay-medium)] text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] transition disabled:opacity-40"
                >
                  <span className="w-3.5 h-3.5">📋</span>
                </button>
              </div>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <input
            type="password"
            value={creatorPrivateKey}
            onChange={(e) => setCreatorPrivateKey(e.target.value)}
            placeholder="Or enter existing private key (base64)..."
            className="flex-1"
          />
          <button
            onClick={() => onCopy(creatorPrivateKey, 'Private key')}
            className="p-1.5 rounded-lg bg-[var(--nova-overlay-weak)] hover:bg-[var(--nova-overlay-medium)] text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] transition"
          >
            <span className="w-3.5 h-3.5">📋</span>
          </button>
        </div>
        <Typography.Caption className="text-[var(--nova-text-muted)] mt-1">
          Used to sign series and gifts for cryptographic verification. Keep private key secure!
        </Typography.Caption>
      </div>
    </div>
  );
};

export default SigningKeySection;