import React, { useEffect, useState, useCallback } from 'react';
import { useFocusTrap } from '../lib/ui/useFocusTrap';
import { useLanguage } from '../context/LanguageContext';
import { copyTextToClipboard } from '../lib/ui/download';
import { Typography } from '../lib/ui';
import { IconCopy as Copy, IconCheck as Check, IconX as X, IconLock as Lock, IconShieldCheck as ShieldCheck, IconAlertTriangle as AlertTriangle, IconInfoCircle as InfoCircle } from '@tabler/icons-react';

interface FingerprintVerificationModalProps {
  isOpen: boolean;
  onClose: () => void;
  myFingerprint: string;
  myDisplayName?: string;
  peerFingerprint: string;
  peerDisplayName?: string;
  /** Optional: the safety number computed from both fingerprints (emoji representation) */
  safetyNumber?: string;
  /** Optional: callback when user marks as verified */
  onVerify?: () => void;
  /** Whether this contact is already verified */
  isVerified?: boolean;
}

const EMOJI_WORDS = [
  '😀', '😃', '😄', '😁', '😆', '😅', '😂', '🤣',
  '😊', '😇', '🙂', '🙃', '😉', '😌', '😍', '🥰',
  '😘', '😗', '😙', '😚', '😋', '😛', '😝', '😜',
  '🤪', '🤨', '🧐', '🤓', '😎', '🤩', '🥳', '😏',
  '😒', '😞', '😔', '😟', '😕', '🙁', '☹️', '😣',
  '😖', '😫', '😩', '🥺', '😢', '😭', '😤', '😠',
  '😡', '🤬', '🤯', '😳', '🥵', '🥶', '😱', '😨',
  '😰', '😥', '😓', '🤗', '🤔', '🤭', '🤫', '🤥',
  '😶', '😐', '😑', '😬', '🙄', '😯', '😦', '😧',
  '😮', '😲', '🥱', '😴', '🤤', '😪', '😵', '🤐',
  '🥴', '🤢', '🤮', '🤧', '😷', '🤒', '🤕', '🤑',
  '🤠', '😈', '👿', '👹', '👺', '🤡', '💩', '👻',
  '💀', '☠️', '👽', '👾', '🤖', '🎃', '😺', '😸',
  '😹', '😻', '😼', '😽', '🙀', '😿', '😾',
];

function fingerprintToSafetyNumber(fingerprint: string): string {
  // Deterministic mapping from fingerprint hash to 7 emojis
  let hash = 0;
  for (let i = 0; i < fingerprint.length; i++) {
    hash = ((hash << 5) - hash) + fingerprint.charCodeAt(i);
    hash |= 0;
  }
  const emojis: string[] = [];
  for (let i = 0; i < 7; i++) {
    const idx = Math.abs(hash + i * 31) % EMOJI_WORDS.length;
    emojis.push(EMOJI_WORDS[idx]);
  }
  return emojis.join(' ');
}

function fingerprintToHex(fingerprint: string): string {
  // Show first 32 chars of fingerprint for manual comparison
  return fingerprint.replace('nova_pk_', '').toUpperCase().match(/.{1,8}/g)?.join(' ') || '';
}

export const FingerprintVerificationModal: React.FC<FingerprintVerificationModalProps> = ({
  isOpen,
  onClose,
  myFingerprint,
  myDisplayName,
  peerFingerprint,
  peerDisplayName,
  safetyNumber: providedSafetyNumber,
  onVerify,
  isVerified = false,
}) => {
  const dialogRef = useFocusTrap<HTMLDivElement>(isOpen, onClose);
  const { t } = useLanguage();
  const [peerInput, setPeerInput] = useState('');
  const [copied, setCopied] = useState(false);
  const [showHex, setShowHex] = useState(false);

  const mySafetyNumber = providedSafetyNumber || fingerprintToSafetyNumber(myFingerprint + peerFingerprint);
  const peerSafetyNumber = fingerprintToSafetyNumber(peerFingerprint + myFingerprint);

  const myEmojis = mySafetyNumber.split(' ');
  const myHex = fingerprintToHex(myFingerprint);
  const peerHex = fingerprintToHex(peerFingerprint);

  const isMatch = peerInput.replace(/\s+/g, '') === mySafetyNumber.replace(/\s+/g, '');

  const handleCopy = async (text: string) => {
    const outcome = await copyTextToClipboard(text);
    if (outcome) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleVerify = () => {
    if (isMatch && onVerify) {
      onVerify();
    }
  };

  if (!isOpen) return null;

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-[80] bg-black/85 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-200"
    >
      <div
        ref={dialogRef}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="fingerprint-verify-title"
        className="bg-[var(--nova-surface)] border border-[var(--nova-border-subtle)] rounded-3xl w-full max-w-md text-[var(--nova-text-primary)] shadow-2xl overflow-hidden animate-in slide-in-from-bottom-4 duration-300"
      >
        {/* Header */}
        <div className="flex items-center justify-between p-4 pb-3 border-b border-[var(--nova-border-subtle)]">
          <div className="flex items-center gap-3">
            <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${
              isVerified ? 'bg-emerald-500/15' : 'bg-[var(--nova-accent-color)]/15'
            }`}>
              {isVerified ? (
                <ShieldCheck className="w-6 h-6 text-emerald-400" />
              ) : (
                <Lock className="w-6 h-6 text-[var(--nova-accent-color)]" />
              )}
            </div>
            <div>
              <Typography.Title size="sm" as="h3" id="fingerprint-verify-title" className="leading-tight">
                {isVerified
                  ? t('fingerprint.verifiedTitle', { defaultValue: 'Contact verified' })
                  : t('fingerprint.title', { defaultValue: 'Verify contact' })}
              </Typography.Title>
              <Typography.Caption className="text-[var(--nova-text-muted)]">
                {isVerified
                  ? t('fingerprint.verifiedSubtitle', { defaultValue: 'Safety numbers match' })
                  : t('fingerprint.subtitle', { defaultValue: 'Compare safety numbers in person' })}
              </Typography.Caption>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-10 h-10 rounded-full bg-[var(--nova-overlay-weak)] hover:bg-[var(--nova-overlay-medium)] flex items-center justify-center text-[var(--nova-text-secondary)]/70 hover:text-[var(--nova-text-primary)] transition cursor-pointer"
            aria-label={t('common.close')}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <div className="p-4 space-y-4">
          {/* Verification status banner */}
          {!isVerified && (
            <div className="flex items-start gap-3 p-3 rounded-xl bg-[var(--nova-accent-color)]/10 border border-[var(--nova-accent-color)]/20">
              <InfoCircle className="w-5 h-5 shrink-0 mt-0.5 text-[var(--nova-accent-color)]" />
              <div>
                <Typography.Label className="font-medium text-[var(--nova-accent-color)]">
                  {t('fingerprint.howToVerify', { defaultValue: 'How to verify' })}
                </Typography.Label>
                <Typography.Caption className="text-[var(--nova-text-muted)] mt-1">
                  {t('fingerprint.howToVerifyDesc', { defaultValue: 'Meet in person. Compare the 7 emojis below on both devices. They must match exactly.' })}
                </Typography.Caption>
              </div>
            </div>
          )}

          {/* Safety Numbers Comparison */}
          <div className="space-y-6">
            {/* My safety number */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Typography.Label className="text-[var(--nova-text-muted)]">
                  {t('fingerprint.yourNumber', { defaultValue: 'Your safety number' })}
                </Typography.Label>
                <button
                  type="button"
                  onClick={() => handleCopy(mySafetyNumber)}
                  className="p-2 rounded-lg bg-[var(--nova-overlay-weak)] hover:bg-[var(--nova-overlay-medium)] text-[var(--nova-text-secondary)] hover:text-[var(--nova-accent-color)] transition"
                  aria-label={copied ? t('common.copied') : t('common.copy')}
                >
                  {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                </button>
              </div>
              <div className="flex flex-wrap justify-center gap-2">
                {myEmojis.map((emoji, i) => (
                  <span
                    key={i}
                    className="w-14 h-14 rounded-xl bg-[var(--nova-surface-high)] border border-[var(--nova-border-subtle)] flex items-center justify-center text-2xl font-mono select-none"
                  >
                    {emoji}
                  </span>
                ))}
              </div>
              {showHex && (
                <Typography.Caption className="font-mono text-xs text-[var(--nova-text-muted)] break-all text-center">
                  {myHex}
                </Typography.Caption>
              )}
            </div>

            {/* Divider */}
            <div className="flex items-center justify-center gap-4 text-[var(--nova-text-muted)]">
              <div className="h-px flex-1 bg-[var(--nova-border-subtle)] max-w-xs" />
              {isVerified ? (
                <ShieldCheck className="w-6 h-6 text-emerald-400" />
              ) : (
                <span className="text-2xl font-bold">≡</span>
              )}
              <div className="h-px flex-1 bg-[var(--nova-border-subtle)] max-w-xs" />
            </div>

            {/* Peer safety number */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Typography.Label className="text-[var(--nova-text-muted)]">
                  {t('fingerprint.theirNumber', { defaultValue: '{name}\'s safety number', name: peerDisplayName || 'Contact' })}
                </Typography.Label>
                <button
                  type="button"
                  onClick={() => handleCopy(peerSafetyNumber)}
                  className="p-2 rounded-lg bg-[var(--nova-overlay-weak)] hover:bg-[var(--nova-overlay-medium)] text-[var(--nova-text-secondary)] hover:text-[var(--nova-accent-color)] transition"
                  aria-label={t('common.copy')}
                >
                  <Copy className="w-4 h-4" />
                </button>
              </div>
              <div className="flex flex-wrap justify-center gap-2">
                {myEmojis.map((emoji, i) => (
                  <span
                    key={i}
                    className={`w-14 h-14 rounded-xl flex items-center justify-center text-2xl font-mono select-none transition-colors ${
                      isMatch
                        ? 'bg-emerald-500/20 border-2 border-emerald-400'
                        : 'bg-[var(--nova-surface-high)] border border-[var(--nova-border-subtle)]'
                    }`}
                  >
                    {emoji}
                  </span>
                ))}
              </div>
              {showHex && (
                <Typography.Caption className="font-mono text-xs text-[var(--nova-text-muted)] break-all text-center">
                  {peerHex}
                </Typography.Caption>
              )}
            </div>
          </div>

          {/* Manual input for peer verification */}
          {!isVerified && (
            <div className="space-y-3 p-3 rounded-xl bg-[var(--nova-surface-high)] border border-[var(--nova-border-subtle)]">
              <Typography.Label className="text-[var(--nova-text-muted)]">
                {t('fingerprint.enterTheirNumber', { defaultValue: 'Enter their safety number' })}
              </Typography.Label>
              <input
                type="text"
                value={peerInput}
                onChange={(e) => setPeerInput(e.target.value)}
                placeholder={myEmojis.join(' ')}
                className="w-full px-4 py-3 rounded-xl bg-[var(--nova-canvas)] border border-[var(--nova-border-subtle)] focus:border-[var(--nova-accent-color)] focus:outline-none text-[var(--nova-text-primary)] placeholder-[var(--nova-text-muted)] text-lg tracking-wider font-mono text-center"
                autoFocus
              />
              {peerInput && (
                <Typography.Caption className={`font-semibold ${isMatch ? 'text-emerald-400' : 'text-red-400'}`}>
                  {isMatch
                    ? t('fingerprint.match', { defaultValue: '✓ Safety numbers match!' })
                    : t('fingerprint.mismatch', { defaultValue: '✗ Safety numbers do not match' })}
                </Typography.Caption>
              )}
            </div>
          )}

          {/* Toggle hex view */}
          <button
            type="button"
            onClick={() => setShowHex(!showHex)}
            className="w-full py-2 rounded-xl border border-[var(--nova-border-subtle)] bg-[var(--nova-surface-high)] text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] hover:border-[var(--nova-border-color)]/40 transition font-mono text-xs"
          >
            {showHex
              ? t('fingerprint.hideHex', { defaultValue: 'Hide hex fingerprint' })
              : t('fingerprint.showHex', { defaultValue: 'Show hex fingerprint' })}
          </button>

          {/* Actions */}
          <div className="flex gap-2 pt-2">
            {isVerified ? (
              <button
                type="button"
                onClick={onClose}
                className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-[var(--nova-accent-color)] text-[var(--nova-on-accent)] font-semibold hover:brightness-110 active:scale-[0.98] transition"
              >
                <Check className="w-4 h-4" />
                <span>{t('common.done', { defaultValue: 'Done' })}</span>
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={handleVerify}
                  disabled={!isMatch}
                  className="flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-[var(--nova-accent-color)] text-[var(--nova-on-accent)] font-semibold hover:brightness-110 active:scale-[0.98] transition disabled:opacity-50"
                >
                  <ShieldCheck className="w-4 h-4" />
                  <span>{t('fingerprint.markVerified', { defaultValue: 'Mark as verified' })}</span>
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="flex-1 flex items-center justify-center px-4 py-3 rounded-xl border border-[var(--nova-border-subtle)] bg-[var(--nova-surface-high)] text-[var(--nova-text-primary)] font-semibold hover:bg-[var(--nova-overlay-medium)] active:scale-[0.98] transition"
                >
                  <span>{t('common.later', { defaultValue: 'Later' })}</span>
                </button>
              </>
            )}
          </div>

          {/* Security note */}
          <div className="flex items-start gap-2 p-3 rounded-xl bg-[var(--nova-accent-color)]/10 border border-[var(--nova-accent-color)]/20 text-[var(--nova-accent-color)]">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <Typography.Caption className="flex-1">
              {t('fingerprint.securityNote', { defaultValue: 'If safety numbers don\'t match, do not share sensitive information. The contact may be impersonated or compromised.' })}
            </Typography.Caption>
          </div>
        </div>
      </div>
    </div>
  );
};

export default FingerprintVerificationModal;