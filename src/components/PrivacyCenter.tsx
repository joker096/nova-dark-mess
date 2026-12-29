import React, { useState } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { useSecurity } from '../hooks/useSecurity';
import { useFocusTrap } from '../lib/ui/useFocusTrap';
import { triggerHaptic } from '../lib/ui/appearance';
import {
  Shield,
  Lock,
  Fingerprint,
  Eye,
  EyeOff,
  Key,
  Smartphone,
  Database,
  Download,
  Upload,
  RotateCcw,
  AlertTriangle,
  Check,
  ChevronRight,
  Trash2,
  AlertCircle,
} from 'lucide-react';
import { NovaModal } from '../lib/ui/NovaModal';

interface PrivacyCenterProps {
  isOpen: boolean;
  onClose: () => void;
}

export function PrivacyCenter({ isOpen, onClose }: PrivacyCenterProps) {
  const { t } = useLanguage();
  const {
    pinEnabled,
    pinHash,
    pinLength,
    setPinLength,
    lockOnHide,
    setLockOnHide,
    biometricSupported,
    biometricEnabled,
    enableBiometric,
    disableBiometric,
    isLocked,
    unlock,
    vaultWrapped,
    secureStorage,
    dbAvailable,
    is2FAEnabled,
    enable2FA,
    disable2FA,
    exportEncryptedBackup,
    importEncryptedBackup,
    clearLocalEncryptedData,
    recoverAccessWithMnemonic,
    recoverAccessWithBackup,
    resetLocalAccount,
    requestPinReset,
    isPinResetAllowed,
    performPinReset,
    removePin,
    verifyPin,
    setPin,
  } = useSecurity();

  const dialogRef = useFocusTrap<HTMLDivElement>(isOpen);

  const [activeSection, setActiveSection] = useState<'applock' | 'visibility' | 'data' | 'advanced'>('applock');
  const [showPinModal, setShowPinModal] = useState<'set' | 'verify' | 'change' | 'remove' | null>(null);
  const [pinInput, setPinInput] = useState('');
  const [pinConfirm, setPinConfirm] = useState('');
  const [pinError, setPinError] = useState('');
  const [showBackupModal, setShowBackupModal] = useState<'export' | 'import' | null>(null);
  const [backupPassphrase, setBackupPassphrase] = useState('');
  const [backupPassphraseConfirm, setBackupPassphraseConfirm] = useState('');
  const [backupFile, setBackupFile] = useState<File | null>(null);
  const [backupError, setBackupError] = useState('');
  const [showRecoveryModal, setShowRecoveryModal] = useState<'mnemonic' | 'backup' | null>(null);
  const [recoveryPhrase, setRecoveryPhrase] = useState('');
  const [recoveryError, setRecoveryError] = useState('');
  const [showResetModal, setShowResetModal] = useState(false);
  const [resetConfirm, setResetConfirm] = useState('');
  const [showPinResetModal, setShowPinResetModal] = useState(false);
  const [pinResetAllowed, setPinResetAllowed] = useState(false);
  const [totpSecret, setTotpSecret] = useState('');
  const [totpCode, setTotpCode] = useState('');
  const [totpError, setTotpError] = useState('');

  const handlePinAction = async (action: 'set' | 'verify' | 'change' | 'remove') => {
    setPinError('');
    setPinInput('');
    setPinConfirm('');
    
    if (action === 'verify') {
      const valid = await verifyPin(pinInput);
      if (valid) {
        triggerHaptic('success');
        setShowPinModal(null);
      } else {
        setPinError(t('privacy.pinIncorrect'));
        triggerHaptic('error');
      }
    } else if (action === 'set' || action === 'change') {
      if (pinInput.length < 4 || pinInput.length > 6) {
        setPinError(t('privacy.pinLengthError'));
        return;
      }
      if (pinInput !== pinConfirm) {
        setPinError(t('privacy.pinMismatch'));
        return;
      }
      try {
        await setPin(pinInput);
        triggerHaptic('success');
        setShowPinModal(null);
      } catch (e) {
        setPinError(t('privacy.pinError'));
      }
    } else if (action === 'remove') {
      const valid = await verifyPin(pinInput);
      if (valid) {
        await removePin();
        triggerHaptic('success');
        setShowPinModal(null);
      } else {
        setPinError(t('privacy.pinIncorrect'));
        triggerHaptic('error');
      }
    }
  };

  const handleBackupExport = async () => {
    if (backupPassphrase.length < 8) {
      setBackupError(t('privacy.passphraseTooShort'));
      return;
    }
    if (backupPassphrase !== backupPassphraseConfirm) {
      setBackupError(t('privacy.passphraseMismatch'));
      return;
    }
    setBackupError('');
    try {
      // Get chat list for metadata
      const chatRepository = (await import('../lib/chats/chatRepository')).chatRepository;
      const chats = chatRepository.listChats();
      const chatList = chats.map(c => ({ id: c.id, name: c.name, isEncrypted: true }));
      
      const blob = await exportEncryptedBackup(backupPassphrase, chatList);
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `mess-and-anger-backup-${new Date().toISOString().slice(0, 10)}.nova-backup`;
      link.style.display = 'none';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.setTimeout(() => URL.revokeObjectURL(url), 60000);
      
      triggerHaptic('success');
      setShowBackupModal(null);
      setBackupPassphrase('');
      setBackupPassphraseConfirm('');
    } catch (e) {
      setBackupError(t('privacy.backupExportError'));
    }
  };

  const handleBackupImport = async () => {
    if (!backupFile) {
      setBackupError(t('privacy.selectBackupFile'));
      return;
    }
    if (backupPassphrase.length < 8) {
      setBackupError(t('privacy.passphraseTooShort'));
      return;
    }
    setBackupError('');
    try {
      const content = await backupFile.text();
      await importEncryptedBackup(content, backupPassphrase);
      triggerHaptic('success');
      setShowBackupModal(null);
      setBackupFile(null);
      setBackupPassphrase('');
      setBackupPassphraseConfirm('');
    } catch (e) {
      setBackupError(t('privacy.backupImportError'));
    }
  };

  const handleRecoveryMnemonic = async () => {
    if (!recoveryPhrase.trim()) {
      setRecoveryError(t('privacy.enterRecoveryPhrase'));
      return;
    }
    setRecoveryError('');
    try {
      await recoverAccessWithMnemonic(recoveryPhrase.trim());
      triggerHaptic('success');
      setShowRecoveryModal(null);
      setRecoveryPhrase('');
    } catch (e) {
      setRecoveryError(t('privacy.recoveryError'));
    }
  };

  const handleRecoveryBackup = async () => {
    if (!backupFile) {
      setRecoveryError(t('privacy.selectBackupFile'));
      return;
    }
    if (backupPassphrase.length < 8) {
      setRecoveryError(t('privacy.passphraseTooShort'));
      return;
    }
    setRecoveryError('');
    try {
      const content = await backupFile.text();
      await recoverAccessWithBackup(content, backupPassphrase);
      triggerHaptic('success');
      setShowRecoveryModal(null);
      setBackupFile(null);
      setBackupPassphrase('');
    } catch (e) {
      setRecoveryError(t('privacy.recoveryError'));
    }
  };

  const handleEnable2FA = async () => {
    if (!totpSecret) {
      setTotpError(t('privacy.generateSecretFirst'));
      return;
    }
    if (!totpCode || totpCode.length !== 6) {
      setTotpError(t('privacy.enterValidCode'));
      return;
    }
    setTotpError('');
    try {
      const valid = await enable2FA(totpSecret, totpCode);
      if (valid) {
        triggerHaptic('success');
        setTotpSecret('');
        setTotpCode('');
      } else {
        setTotpError(t('privacy.invalidCode'));
        triggerHaptic('error');
      }
    } catch {
      setTotpError(t('privacy.enable2faError'));
    }
  };

  const handleDisable2FA = async () => {
    try {
      await disable2FA();
      triggerHaptic('success');
    } catch {
      // handle error
    }
  };

  const handlePinResetRequest = () => {
    const allowedAt = requestPinReset();
    setPinResetAllowed(false);
    setShowPinResetModal(true);
  };

  const handlePinReset = async () => {
    if (!isPinResetAllowed()) {
      setPinResetAllowed(false);
      return;
    }
    try {
      await performPinReset();
      triggerHaptic('success');
      setShowPinResetModal(false);
    } catch {
      // handle error
    }
  };

  const handleResetAccount = async () => {
    if (resetConfirm !== 'DELETE') {
      setResetConfirm('');
      return;
    }
    try {
      await resetLocalAccount();
      triggerHaptic('success');
      setShowResetModal(false);
      setResetConfirm('');
    } catch {
      // handle error
    }
  };

  const sections: { id: 'applock' | 'visibility' | 'data' | 'advanced'; label: string; icon: React.ComponentType<React.SVGProps<SVGSVGElement>>; description: string }[] = [
    {
      id: 'applock',
      label: t('privacy.appLock'),
      icon: Lock,
      description: t('privacy.appLockDesc'),
    },
    {
      id: 'visibility',
      label: t('privacy.visibility'),
      icon: Eye,
      description: t('privacy.visibilityDesc'),
    },
    {
      id: 'data',
      label: t('privacy.dataStorage'),
      icon: Database,
      description: t('privacy.dataStorageDesc'),
    },
    {
      id: 'advanced',
      label: t('privacy.advanced'),
      icon: Shield,
      description: t('privacy.advancedDesc'),
    },
  ];

  const renderAppLock = () => (
    <div className="space-y-4">
      {/* App Lock Toggle */}
      <div className="flex items-center justify-between p-4 rounded-[14px] bg-[var(--bg-surface)] border border-[var(--border)]">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[var(--nova-accent-color)]/15 flex items-center justify-center">
            <Lock className="w-5 h-5 text-[var(--nova-accent-color)]" />
          </div>
          <div>
            <p className="font-semibold text-[var(--text-primary)]">{t('privacy.appLock')}</p>
            <p className="text-sm text-[var(--text-tertiary)]">{t('privacy.appLockDesc')}</p>
          </div>
        </div>
        <label className="nova-privacy-toggle-control relative inline-flex items-center cursor-pointer">
          <input
            type="checkbox"
            checked={pinEnabled}
            onChange={(e) => {
              if (e.target.checked) {
                setShowPinModal('set');
              } else {
                setShowPinModal('remove');
              }
              triggerHaptic('light');
            }}
            className="sr-only peer"
          />
          <div className="nova-privacy-toggle-track w-11 h-6 rounded-full bg-[var(--border)] peer-checked:bg-[var(--nova-accent-color)] peer-checked:border-[var(--nova-accent-color)] border-2 transition-colors duration-200 peer-focus:ring-2 peer-focus:ring-[var(--nova-accent-color)]/50"></div>
          <div className="nova-privacy-toggle-thumb absolute top-1/2 left-4 -translate-y-1/2 w-4 h-4 rounded-full bg-[var(--text-on-accent)] peer-checked:left-7 transition-transform duration-200"></div>
        </label>
      </div>

      {pinEnabled && (
        <>
          {/* PIN Length */}
          <div className="flex items-center justify-between p-4 rounded-[14px] bg-[var(--bg-surface)] border border-[var(--border)]">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-blue-500/15 flex items-center justify-center">
                <Key className="w-5 h-5 text-blue-400" />
              </div>
              <div>
                <p className="font-semibold text-[var(--text-primary)]">{t('privacy.pinLength')}</p>
                <p className="text-sm text-[var(--text-tertiary)]">{t('privacy.pinLengthDesc')}</p>
              </div>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => { setPinLength(4); triggerHaptic('light'); }}
                className={`px-4 py-2 rounded-xl text-sm font-medium transition ${pinLength === 4 ? 'bg-[var(--nova-accent-color)] text-[var(--text-on-accent)]' : 'bg-[var(--bg-app)] text-[var(--text-secondary)] border border-[var(--border)]'}`}
              >
                4 {t('privacy.digits')}
              </button>
              <button
                type="button"
                onClick={() => { setPinLength(6); triggerHaptic('light'); }}
                className={`px-4 py-2 rounded-xl text-sm font-medium transition ${pinLength === 6 ? 'bg-[var(--nova-accent-color)] text-[var(--text-on-accent)]' : 'bg-[var(--bg-app)] text-[var(--text-secondary)] border border-[var(--border)]'}`}
              >
                6 {t('privacy.digits')}
              </button>
            </div>
          </div>

          {/* Change PIN */}
          <button
            type="button"
            onClick={() => { setShowPinModal('change'); triggerHaptic('light'); }}
            className="w-full flex items-center justify-between p-4 rounded-[14px] bg-[var(--bg-surface)] border border-[var(--border)] hover:bg-[var(--bg-hover)] transition-colors duration-150 motion-reduce:transition-none cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-500/15 flex items-center justify-center">
                <RotateCcw className="w-5 h-5 text-amber-400" />
              </div>
              <div>
                <p className="font-semibold text-[var(--text-primary)]">{t('privacy.changePin')}</p>
                <p className="text-sm text-[var(--text-tertiary)]">{t('privacy.changePinDesc')}</p>
              </div>
            </div>
            <ChevronRight className="w-5 h-5 text-[var(--text-tertiary)]" />
          </button>

          {/* Lock on Hide */}
          <div className="flex items-center justify-between p-4 rounded-[14px] bg-[var(--bg-surface)] border border-[var(--border)]">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/15 flex items-center justify-center">
                <Smartphone className="w-5 h-5 text-emerald-400" />
              </div>
              <div>
                <p className="font-semibold text-[var(--text-primary)]">{t('privacy.lockOnHide')}</p>
                <p className="text-sm text-[var(--text-tertiary)]">{t('privacy.lockOnHideDesc')}</p>
              </div>
            </div>
            <label className="nova-privacy-toggle-control relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={lockOnHide}
                onChange={(e) => { setLockOnHide(e.target.checked); triggerHaptic('light'); }}
                className="sr-only peer"
              />
              <div className="nova-privacy-toggle-track w-11 h-6 rounded-full bg-[var(--border)] peer-checked:bg-[var(--nova-accent-color)] peer-checked:border-[var(--nova-accent-color)] border-2 transition-colors duration-200 peer-focus:ring-2 peer-focus:ring-[var(--nova-accent-color)]/50"></div>
              <div className="nova-privacy-toggle-thumb absolute top-1/2 left-4 -translate-y-1/2 w-4 h-4 rounded-full bg-[var(--text-on-accent)] peer-checked:left-7 transition-transform duration-200"></div>
            </label>
          </div>

          {/* Biometric */}
          {biometricSupported && (
            <div className="flex items-center justify-between p-4 rounded-[14px] bg-[var(--bg-surface)] border border-[var(--border)]">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-purple-500/15 flex items-center justify-center">
                  <Fingerprint className="w-5 h-5 text-purple-400" />
                </div>
                <div>
                  <p className="font-semibold text-[var(--text-primary)]">{t('privacy.biometricUnlock')}</p>
                  <p className="text-sm text-[var(--text-tertiary)]">{t('privacy.biometricUnlockDesc')}</p>
                </div>
              </div>
              <label className="nova-privacy-toggle-control relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={biometricEnabled}
                  onChange={(e) => {
                    if (e.target.checked) enableBiometric().then((ok) => {
                      if (!ok) triggerHaptic('error');
                    });
                    else disableBiometric();
                    triggerHaptic('light');
                  }}
                  className="sr-only peer"
                />
                <div className="nova-privacy-toggle-track w-11 h-6 rounded-full bg-[var(--border)] peer-checked:bg-[var(--nova-accent-color)] peer-checked:border-[var(--nova-accent-color)] border-2 transition-colors duration-200 peer-focus:ring-2 peer-focus:ring-[var(--nova-accent-color)]/50"></div>
                <div className="nova-privacy-toggle-thumb absolute top-1/2 left-4 -translate-y-1/2 w-4 h-4 rounded-full bg-[var(--text-on-accent)] peer-checked:left-7 transition-transform duration-200"></div>
              </label>
            </div>
          )}

          {/* Forgot PIN */}
          <button
            type="button"
            onClick={handlePinResetRequest}
            className="w-full flex items-center justify-between p-4 rounded-[14px] bg-[var(--bg-surface)] border border-[var(--border)] hover:bg-[var(--bg-hover)] transition-colors duration-150 motion-reduce:transition-none cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-red-500/15 flex items-center justify-center">
                <AlertTriangle className="w-5 h-5 text-red-400" />
              </div>
              <div>
                <p className="font-semibold text-[var(--text-primary)]">{t('privacy.forgotPin')}</p>
                <p className="text-sm text-[var(--text-tertiary)]">{t('privacy.forgotPinDesc')}</p>
              </div>
            </div>
            <ChevronRight className="w-5 h-5 text-[var(--text-tertiary)]" />
          </button>
        </>
      )}
    </div>
  );

  const renderVisibility = () => (
    <div className="space-y-4">
      <div className="flex items-center justify-between p-4 rounded-[14px] bg-[var(--bg-surface)] border border-[var(--border)]">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[var(--nova-accent-color)]/15 flex items-center justify-center">
            <Eye className="w-5 h-5 text-[var(--nova-accent-color)]" />
          </div>
          <div>
            <p className="font-semibold text-[var(--text-primary)]">{t('privacy.profileVisibility')}</p>
            <p className="text-sm text-[var(--text-tertiary)]">{t('privacy.profileVisibilityDesc')}</p>
          </div>
        </div>
        <ChevronRight className="w-5 h-5 text-[var(--text-tertiary)]" />
      </div>

      <div className="flex items-center justify-between p-4 rounded-[14px] bg-[var(--bg-surface)] border border-[var(--border)]">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-500/15 flex items-center justify-center">
            <EyeOff className="w-5 h-5 text-blue-400" />
          </div>
          <div>
            <p className="font-semibold text-[var(--text-primary)]">{t('privacy.lastSeen')}</p>
            <p className="text-sm text-[var(--text-tertiary)]">{t('privacy.lastSeenDesc')}</p>
          </div>
        </div>
        <ChevronRight className="w-5 h-5 text-[var(--text-tertiary)]" />
      </div>

      <div className="flex items-center justify-between p-4 rounded-[14px] bg-[var(--bg-surface)] border border-[var(--border)]">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-500/15 flex items-center justify-center">
            <Shield className="w-5 h-5 text-amber-400" />
          </div>
          <div>
            <p className="font-semibold text-[var(--text-primary)]">{t('privacy.readReceipts')}</p>
            <p className="text-sm text-[var(--text-tertiary)]">{t('privacy.readReceiptsDesc')}</p>
          </div>
        </div>
        <ChevronRight className="w-5 h-5 text-[var(--text-tertiary)]" />
      </div>

      <div className="flex items-center justify-between p-4 rounded-[14px] bg-[var(--bg-surface)] border border-[var(--border)]">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-purple-500/15 flex items-center justify-center">
            <Lock className="w-5 h-5 text-purple-400" />
          </div>
          <div>
            <p className="font-semibold text-[var(--text-primary)]">{t('privacy.blockedContacts')}</p>
            <p className="text-sm text-[var(--text-tertiary)]">{t('privacy.blockedContactsDesc')}</p>
          </div>
        </div>
        <ChevronRight className="w-5 h-5 text-[var(--text-tertiary)]" />
      </div>
    </div>
  );

  const renderData = () => (
    <div className="space-y-4">
      {/* Encrypted Backup */}
      <div className="flex items-center justify-between p-4 rounded-[14px] bg-[var(--bg-surface)] border border-[var(--border)]">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/15 flex items-center justify-center">
            <Download className="w-5 h-5 text-emerald-400" />
          </div>
          <div>
            <p className="font-semibold text-[var(--text-primary)]">{t('privacy.exportBackup')}</p>
            <p className="text-sm text-[var(--text-tertiary)]">{t('privacy.exportBackupDesc')}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => { setShowBackupModal('export'); setBackupPassphrase(''); setBackupPassphraseConfirm(''); triggerHaptic('light'); }}
          className="px-4 py-2 rounded-xl bg-[var(--bg-app)] text-[var(--text-primary)] font-medium border border-[var(--border)] hover:bg-[var(--bg-hover)] transition"
        >
          {t('privacy.export')}
        </button>
      </div>

      <div className="flex items-center justify-between p-4 rounded-[14px] bg-[var(--bg-surface)] border border-[var(--border)]">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-500/15 flex items-center justify-center">
            <Upload className="w-5 h-5 text-blue-400" />
          </div>
          <div>
            <p className="font-semibold text-[var(--text-primary)]">{t('privacy.importBackup')}</p>
            <p className="text-sm text-[var(--text-tertiary)]">{t('privacy.importBackupDesc')}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => { setShowBackupModal('import'); setBackupPassphrase(''); setBackupPassphraseConfirm(''); setBackupFile(null); triggerHaptic('light'); }}
          className="px-4 py-2 rounded-xl bg-[var(--bg-app)] text-[var(--text-primary)] font-medium border border-[var(--border)] hover:bg-[var(--bg-hover)] transition"
        >
          {t('privacy.import')}
        </button>
      </div>

      {/* Account Recovery */}
      <div className="flex items-center justify-between p-4 rounded-[14px] bg-[var(--bg-surface)] border border-[var(--border)]">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-500/15 flex items-center justify-center">
            <RotateCcw className="w-5 h-5 text-amber-400" />
          </div>
          <div>
            <p className="font-semibold text-[var(--text-primary)]">{t('privacy.recoverAccount')}</p>
            <p className="text-sm text-[var(--text-tertiary)]">{t('privacy.recoverAccountDesc')}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => { setShowRecoveryModal('mnemonic'); setRecoveryPhrase(''); triggerHaptic('light'); }}
          className="px-4 py-2 rounded-xl bg-[var(--bg-app)] text-[var(--text-primary)] font-medium border border-[var(--border)] hover:bg-[var(--bg-hover)] transition"
        >
          {t('privacy.recover')}
        </button>
      </div>

      <div className="flex items-center justify-between p-4 rounded-[14px] bg-[var(--bg-surface)] border border-[var(--border)]">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-500/15 flex items-center justify-center">
            <Upload className="w-5 h-5 text-blue-400" />
          </div>
          <div>
            <p className="font-semibold text-[var(--text-primary)]">{t('privacy.recoverFromBackup')}</p>
            <p className="text-sm text-[var(--text-tertiary)]">{t('privacy.recoverFromBackupDesc')}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => { setShowRecoveryModal('backup'); setBackupFile(null); setBackupPassphrase(''); triggerHaptic('light'); }}
          className="px-4 py-2 rounded-xl bg-[var(--bg-app)] text-[var(--text-primary)] font-medium border border-[var(--border)] hover:bg-[var(--bg-hover)] transition"
        >
          {t('privacy.recover')}
        </button>
      </div>

      {/* Erase All Data */}
      <div className="flex items-center justify-between p-4 rounded-[14px] bg-red-500/10 border border-red-500/30">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-red-500/15 flex items-center justify-center">
            <Trash2 className="w-5 h-5 text-red-400" />
          </div>
          <div>
            <p className="font-semibold text-red-300">{t('privacy.eraseAllData')}</p>
            <p className="text-sm text-red-300/70">{t('privacy.eraseAllDataDesc')}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => { setShowResetModal(true); setResetConfirm(''); triggerHaptic('medium'); }}
          className="px-4 py-2 rounded-xl bg-red-500/20 text-red-300 font-medium border border-red-500/40 hover:bg-red-500/30 transition"
        >
          {t('privacy.erase')}
        </button>
      </div>
    </div>
  );

  const renderAdvanced = () => (
    <div className="space-y-4">
      {/* 2FA */}
      <div className="flex items-center justify-between p-4 rounded-[14px] bg-[var(--bg-surface)] border border-[var(--border)]">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-purple-500/15 flex items-center justify-center">
            <Shield className="w-5 h-5 text-purple-400" />
          </div>
          <div>
            <p className="font-semibold text-[var(--text-primary)]">{t('privacy.twoFactorAuth')}</p>
            <p className="text-sm text-[var(--text-tertiary)]">{t('privacy.twoFactorAuthDesc')}</p>
          </div>
        </div>
        {is2FAEnabled ? (
          <button
            type="button"
            onClick={handleDisable2FA}
            className="px-4 py-2 rounded-xl bg-red-500/20 text-red-300 font-medium border border-red-500/40 hover:bg-red-500/30 transition"
          >
            {t('privacy.disable')}
          </button>
        ) : (
          <button
            type="button"
            onClick={() => {
              const secret = Array.from(crypto.getRandomValues(new Uint32Array(4)))
                .map(n => n.toString(32).toUpperCase().padStart(5, '0'))
                .join('');
              setTotpSecret(secret);
              triggerHaptic('light');
            }}
            className="px-4 py-2 rounded-xl bg-[var(--bg-app)] text-[var(--text-primary)] font-medium border border-[var(--border)] hover:bg-[var(--bg-hover)] transition"
          >
            {t('privacy.enable')}
          </button>
        )}
      </div>

      {totpSecret && !is2FAEnabled && (
        <div className="p-4 rounded-[14px] bg-purple-500/10 border border-purple-500/30">
          <p className="font-semibold text-purple-300 mb-2">{t('privacy.totpSecret')}</p>
          <div className="font-mono text-lg text-purple-200 tracking-wider break-all mb-2">{totpSecret}</div>
          <p className="text-sm text-purple-300/70">{t('privacy.totpSecretDesc')}</p>
          <div className="flex gap-2 mt-3">
            <input
              type="text"
              value={totpCode}
              onChange={(e) => setTotpCode(e.target.value)}
              placeholder={t('privacy.enterCode')}
              maxLength={6}
              className="flex-1 px-3 py-2 rounded-xl bg-[var(--bg-app)] border border-[var(--border)] text-[var(--text-primary)] placeholder-[var(--text-tertiary)] focus:outline-none focus:ring-2 focus:ring-[var(--nova-accent-color)]/20 text-center font-mono tracking-widest"
            />
            <button
              type="button"
              onClick={handleEnable2FA}
              className="px-4 py-2 rounded-xl bg-[var(--nova-accent-color)] text-[var(--text-on-accent)] font-semibold"
            >
              {t('privacy.enable')}
            </button>
          </div>
          {totpError && <p className="text-sm text-red-400 mt-2">{totpError}</p>}
        </div>
      )}

      {/* Security Status */}
      <div className="p-4 rounded-[14px] bg-[var(--bg-surface)] border border-[var(--border)]">
        <p className="font-semibold text-[var(--text-primary)] mb-3">{t('privacy.securityStatus')}</p>
        <div className="space-y-2 text-sm">
          <div className="flex items-center justify-between">
            <span className="text-[var(--text-secondary)]">{t('privacy.secureStorage')}</span>
            <span className={`flex items-center gap-1.5 ${secureStorage ? 'text-emerald-400' : 'text-red-400'}`}>
              <Check className="w-3.5 h-3.5" />
              {secureStorage ? t('privacy.available') : t('privacy.unavailable')}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-[var(--text-secondary)]">{t('privacy.encryptedDB')}</span>
            <span className={`flex items-center gap-1.5 ${dbAvailable ? 'text-emerald-400' : 'text-red-400'}`}>
              <Check className="w-3.5 h-3.5" />
              {dbAvailable ? t('privacy.active') : t('privacy.unavailable')}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-[var(--text-secondary)]">{t('privacy.vaultWrapped')}</span>
            <span className={`flex items-center gap-1.5 ${vaultWrapped ? 'text-emerald-400' : 'text-amber-400'}`}>
              <Check className="w-3.5 h-3.5" />
              {vaultWrapped ? t('privacy.active') : t('privacy.notActive')}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-[var(--text-secondary)]">{t('privacy.pinProtection')}</span>
            <span className={`flex items-center gap-1.5 ${pinEnabled ? 'text-emerald-400' : 'text-amber-400'}`}>
              <Check className="w-3.5 h-3.5" />
              {pinEnabled ? t('privacy.enabled') : t('privacy.disabled')}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-[var(--text-secondary)]">{t('privacy.lockOnHide')}</span>
            <span className={`flex items-center gap-1.5 ${lockOnHide ? 'text-emerald-400' : 'text-amber-400'}`}>
              <Check className="w-3.5 h-3.5" />
              {lockOnHide ? t('privacy.enabled') : t('privacy.disabled')}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-[var(--text-secondary)]">{t('privacy.biometricUnlock')}</span>
            <span className={`flex items-center gap-1.5 ${biometricEnabled ? 'text-emerald-400' : biometricSupported ? 'text-amber-400' : 'text-red-400'}`}>
              <Check className="w-3.5 h-3.5" />
              {biometricEnabled ? t('privacy.enabled') : biometricSupported ? t('privacy.available') : t('privacy.unavailable')}
            </span>
          </div>
        </div>
      </div>

      {/* Danger Zone */}
      <div className="p-4 rounded-[14px] bg-red-500/10 border border-red-500/30">
        <p className="font-semibold text-red-300 mb-3">{t('privacy.dangerZone')}</p>
        <button
          type="button"
          onClick={() => { setShowResetModal(true); setResetConfirm(''); triggerHaptic('heavy'); }}
          className="w-full px-4 py-3 rounded-xl bg-red-500/20 text-red-300 font-semibold border border-red-500/40 hover:bg-red-500/30 transition flex items-center justify-center gap-2"
        >
          <AlertCircle className="w-5 h-5" />
          {t('privacy.resetAccount')}
        </button>
      </div>
    </div>
  );

  const renderSection = () => {
    switch (activeSection) {
      case 'applock':
        return renderAppLock();
      case 'visibility':
        return renderVisibility();
      case 'data':
        return renderData();
      case 'advanced':
        return renderAdvanced();
      default:
        return null;
    }
  };

  return (
    <>
      <NovaModal
        ref={dialogRef}
        isOpen={isOpen}
        onClose={onClose}
        title={t('privacy.title')}
        className="max-w-xl"
      >
        <div data-testid="privacy-center-layout" className="nova-privacy-center-layout flex flex-col h-[70vh] max-h-[70vh]">
          {/* Section Tabs */}
          <div className="nova-privacy-tabs flex gap-1 p-1 bg-[var(--bg-surface)] rounded-xl border border-[var(--border)] shrink-0" role="tablist">
            {sections.map((section) => (
              <button
                key={section.id}
                type="button"
                role="tab"
                aria-selected={activeSection === section.id}
                onClick={() => { setActiveSection(section.id); triggerHaptic('light'); }}
                className={`nova-privacy-tab flex-1 flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg text-sm font-medium transition ${activeSection === section.id
                  ? 'bg-[var(--nova-accent-color)] text-[var(--text-on-accent)] shadow-sm'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]'
                }}`}
              >
                <section.icon className="w-4 h-4 shrink-0" />
                <span>{section.label}</span>
              </button>
            ))}
          </div>

          {/* Section Content */}
          <div className="nova-privacy-tab-panel flex-1 overflow-y-auto p-4 space-y-4" role="tabpanel">
            {renderSection()}
          </div>
        </div>
      </NovaModal>

      {/* PIN Modal */}
      {showPinModal && (
        <NovaModal
          isOpen={true}
          onClose={() => { setShowPinModal(null); setPinInput(''); setPinConfirm(''); setPinError(''); }}
          title={
            showPinModal === 'set' ? t('privacy.setPin') :
            showPinModal === 'verify' ? t('privacy.verifyPin') :
            showPinModal === 'change' ? t('privacy.changePin') :
            t('privacy.removePin')
          }
          className="max-w-sm"
        >
          <div className="space-y-4">
            <input
              type="password"
              value={pinInput}
              onChange={(e) => { setPinInput(e.target.value); setPinError(''); }}
              placeholder={showPinModal === 'verify' || showPinModal === 'remove' ? t('privacy.enterCurrentPin') : t('privacy.enterNewPin')}
              inputMode="numeric"
              maxLength={6}
              autoFocus
              className="w-full px-4 py-3 rounded-xl bg-[var(--bg-surface)] border border-[var(--border)] text-[var(--text-primary)] placeholder-[var(--text-tertiary)] focus:outline-none focus:ring-2 focus:ring-[var(--nova-accent-color)]/20 text-center font-mono tracking-widest"
            />
            {(showPinModal === 'set' || showPinModal === 'change') && (
              <input
                type="password"
                value={pinConfirm}
                onChange={(e) => { setPinConfirm(e.target.value); setPinError(''); }}
                placeholder={t('privacy.confirmPin')}
                inputMode="numeric"
                maxLength={6}
                className="w-full px-4 py-3 rounded-xl bg-[var(--bg-surface)] border border-[var(--border)] text-[var(--text-primary)] placeholder-[var(--text-tertiary)] focus:outline-none focus:ring-2 focus:ring-[var(--nova-accent-color)]/20 text-center font-mono tracking-widest"
              />
            )}
            {pinError && <p className="text-sm text-red-400 text-center">{pinError}</p>}
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => { setShowPinModal(null); setPinInput(''); setPinConfirm(''); setPinError(''); }}
                className="flex-1 px-4 py-3 rounded-xl border border-[var(--border)] text-[var(--text-primary)] font-semibold"
              >
                {t('common.cancel')}
              </button>
              <button
                type="button"
                onClick={() => handlePinAction(showPinModal)}
                className="flex-1 px-4 py-3 rounded-xl bg-[var(--nova-accent-color)] text-[var(--text-on-accent)] font-semibold"
              >
                {showPinModal === 'verify' ? t('privacy.verify') :
                 showPinModal === 'remove' ? t('privacy.remove') :
                 t('privacy.save')}
              </button>
            </div>
          </div>
        </NovaModal>
      )}

      {/* Backup Export Modal */}
      {showBackupModal === 'export' && (
        <NovaModal
          isOpen={true}
          onClose={() => { setShowBackupModal(null); setBackupPassphrase(''); setBackupPassphraseConfirm(''); setBackupError(''); }}
          title={t('privacy.exportBackup')}
          className="max-w-sm"
        >
          <div className="space-y-4">
            <p className="text-sm text-[var(--text-secondary)]">{t('privacy.exportBackupDesc')}</p>
            <input
              type="password"
              value={backupPassphrase}
              onChange={(e) => { setBackupPassphrase(e.target.value); setBackupError(''); }}
              placeholder={t('privacy.enterPassphrase')}
              autoFocus
              className="w-full px-4 py-3 rounded-xl bg-[var(--bg-surface)] border border-[var(--border)] text-[var(--text-primary)] placeholder-[var(--text-tertiary)] focus:outline-none focus:ring-2 focus:ring-[var(--nova-accent-color)]/20"
            />
            <input
              type="password"
              value={backupPassphraseConfirm}
              onChange={(e) => { setBackupPassphraseConfirm(e.target.value); setBackupError(''); }}
              placeholder={t('privacy.confirmPassphrase')}
              className="w-full px-4 py-3 rounded-xl bg-[var(--bg-surface)] border border-[var(--border)] text-[var(--text-primary)] placeholder-[var(--text-tertiary)] focus:outline-none focus:ring-2 focus:ring-[var(--nova-accent-color)]/20"
            />
            {backupError && <p className="text-sm text-red-400">{backupError}</p>}
            <p className="text-xs text-[var(--text-tertiary)]">{t('privacy.passphraseHint')}</p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => { setShowBackupModal(null); setBackupPassphrase(''); setBackupPassphraseConfirm(''); setBackupError(''); }}
                className="flex-1 px-4 py-3 rounded-xl border border-[var(--border)] text-[var(--text-primary)] font-semibold"
              >
                {t('common.cancel')}
              </button>
              <button
                type="button"
                onClick={handleBackupExport}
                className="flex-1 px-4 py-3 rounded-xl bg-[var(--nova-accent-color)] text-[var(--text-on-accent)] font-semibold"
              >
                {t('privacy.export')}
              </button>
            </div>
          </div>
        </NovaModal>
      )}

      {/* Backup Import Modal */}
      {showBackupModal === 'import' && (
        <NovaModal
          isOpen={true}
          onClose={() => { setShowBackupModal(null); setBackupPassphrase(''); setBackupPassphraseConfirm(''); setBackupFile(null); setBackupError(''); }}
          title={t('privacy.importBackup')}
          className="max-w-sm"
        >
          <div className="space-y-4">
            <p className="text-sm text-[var(--text-secondary)]">{t('privacy.importBackupDesc')}</p>
            <label className="w-full px-4 py-3 rounded-xl border border-[var(--border)] bg-[var(--bg-surface)] text-center cursor-pointer hover:bg-[var(--bg-hover)] transition">
              <input
                type="file"
                accept=".nova-backup"
                onChange={(e) => { setBackupFile(e.target.files?.[0] ?? null); setBackupError(''); }}
                className="sr-only"
              />
              <Upload className="w-8 h-8 mx-auto text-[var(--text-tertiary)] mb-2" />
              <p className="text-sm text-[var(--text-secondary)]">{backupFile ? backupFile.name : t('privacy.selectBackupFile')}</p>
            </label>
            <input
              type="password"
              value={backupPassphrase}
              onChange={(e) => { setBackupPassphrase(e.target.value); setBackupError(''); }}
              placeholder={t('privacy.enterPassphrase')}
              autoFocus
              className="w-full px-4 py-3 rounded-xl bg-[var(--bg-surface)] border border-[var(--border)] text-[var(--text-primary)] placeholder-[var(--text-tertiary)] focus:outline-none focus:ring-2 focus:ring-[var(--nova-accent-color)]/20"
            />
            {backupError && <p className="text-sm text-red-400">{backupError}</p>}
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => { setShowBackupModal(null); setBackupPassphrase(''); setBackupPassphraseConfirm(''); setBackupFile(null); setBackupError(''); }}
                className="flex-1 px-4 py-3 rounded-xl border border-[var(--border)] text-[var(--text-primary)] font-semibold"
              >
                {t('common.cancel')}
              </button>
              <button
                type="button"
                onClick={handleBackupImport}
                className="flex-1 px-4 py-3 rounded-xl bg-[var(--nova-accent-color)] text-[var(--text-on-accent)] font-semibold"
              >
                {t('privacy.import')}
              </button>
            </div>
          </div>
        </NovaModal>
      )}

      {/* Recovery Modal */}
      {showRecoveryModal && (
        <NovaModal
          isOpen={true}
          onClose={() => { setShowRecoveryModal(null); setRecoveryPhrase(''); setBackupFile(null); setBackupPassphrase(''); setRecoveryError(''); }}
          title={showRecoveryModal === 'mnemonic' ? t('privacy.recoverWithPhrase') : t('privacy.recoverWithBackup')}
          className="max-w-sm"
        >
          <div className="space-y-4">
            {showRecoveryModal === 'mnemonic' ? (
              <>
                <p className="text-sm text-[var(--text-secondary)]">{t('privacy.recoverWithPhraseDesc')}</p>
                <textarea
                  value={recoveryPhrase}
                  onChange={(e) => { setRecoveryPhrase(e.target.value); setRecoveryError(''); }}
                  placeholder={t('privacy.enterRecoveryPhrase')}
                  rows={4}
                  autoFocus
                  className="w-full px-4 py-3 rounded-xl bg-[var(--bg-surface)] border border-[var(--border)] text-[var(--text-primary)] placeholder-[var(--text-tertiary)] focus:outline-none focus:ring-2 focus:ring-[var(--nova-accent-color)]/20 font-mono text-sm resize-none"
                />
                {recoveryError && <p className="text-sm text-red-400">{recoveryError}</p>}
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => { setShowRecoveryModal(null); setRecoveryPhrase(''); setRecoveryError(''); }}
                    className="flex-1 px-4 py-3 rounded-xl border border-[var(--border)] text-[var(--text-primary)] font-semibold"
                  >
                    {t('common.cancel')}
                  </button>
                  <button
                    type="button"
                    onClick={handleRecoveryMnemonic}
                    className="flex-1 px-4 py-3 rounded-xl bg-[var(--nova-accent-color)] text-[var(--text-on-accent)] font-semibold"
                  >
                    {t('privacy.recover')}
                  </button>
                </div>
              </>
            ) : (
              <>
                <p className="text-sm text-[var(--text-secondary)]">{t('privacy.recoverWithBackupDesc')}</p>
                <label className="w-full px-4 py-3 rounded-xl border border-[var(--border)] bg-[var(--bg-surface)] text-center cursor-pointer hover:bg-[var(--bg-hover)] transition">
                  <input
                    type="file"
                    accept=".nova-backup"
                    onChange={(e) => { setBackupFile(e.target.files?.[0] ?? null); setRecoveryError(''); }}
                    className="sr-only"
                  />
                  <Upload className="w-8 h-8 mx-auto text-[var(--text-tertiary)] mb-2" />
                  <p className="text-sm text-[var(--text-secondary)]">{backupFile ? backupFile.name : t('privacy.selectBackupFile')}</p>
                </label>
                <input
                  type="password"
                  value={backupPassphrase}
                  onChange={(e) => { setBackupPassphrase(e.target.value); setRecoveryError(''); }}
                  placeholder={t('privacy.enterPassphrase')}
                  autoFocus
                  className="w-full px-4 py-3 rounded-xl bg-[var(--bg-surface)] border border-[var(--border)] text-[var(--text-primary)] placeholder-[var(--text-tertiary)] focus:outline-none focus:ring-2 focus:ring-[var(--nova-accent-color)]/20"
                />
                {recoveryError && <p className="text-sm text-red-400">{recoveryError}</p>}
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => { setShowRecoveryModal(null); setBackupFile(null); setBackupPassphrase(''); setRecoveryError(''); }}
                    className="flex-1 px-4 py-3 rounded-xl border border-[var(--border)] text-[var(--text-primary)] font-semibold"
                  >
                    {t('common.cancel')}
                  </button>
                  <button
                    type="button"
                    onClick={handleRecoveryBackup}
                    className="flex-1 px-4 py-3 rounded-xl bg-[var(--nova-accent-color)] text-[var(--text-on-accent)] font-semibold"
                  >
                    {t('privacy.recover')}
                  </button>
                </div>
              </>
            )}
          </div>
        </NovaModal>
      )}

      {/* PIN Reset Modal */}
      {showPinResetModal && (
        <NovaModal
          isOpen={true}
          onClose={() => { setShowPinResetModal(false); }}
          title={t('privacy.pinReset')}
          className="max-w-sm"
        >
          <div className="space-y-4 text-center">
            <AlertTriangle className="w-12 h-12 mx-auto text-amber-400" />
            <p className="text-sm text-[var(--text-secondary)]">{pinResetAllowed ? t('privacy.pinResetReady') : t('privacy.pinResetWait')}</p>
            {!pinResetAllowed && <p className="text-xs text-[var(--text-tertiary)]">{t('privacy.pinResetWaitDesc')}</p>}
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => { setShowPinResetModal(false); }}
                className="flex-1 px-4 py-3 rounded-xl border border-[var(--border)] text-[var(--text-primary)] font-semibold"
              >
                {t('common.close')}
              </button>
              {pinResetAllowed && (
                <button
                  type="button"
                  onClick={handlePinReset}
                  className="flex-1 px-4 py-3 rounded-xl bg-red-500 text-[var(--text-on-accent)] font-semibold"
                >
                  {t('privacy.resetPin')}
                </button>
              )}
            </div>
          </div>
        </NovaModal>
      )}

      {/* Reset Account Modal */}
      {showResetModal && (
        <NovaModal
          isOpen={true}
          onClose={() => { setShowResetModal(false); setResetConfirm(''); }}
          title={t('privacy.resetAccount')}
          className="max-w-sm"
        >
          <div className="space-y-4">
            <AlertCircle className="w-12 h-12 mx-auto text-red-400" />
            <p className="text-center text-sm text-[var(--text-secondary)]">{t('privacy.resetAccountWarning')}</p>
            <input
              type="text"
              value={resetConfirm}
              onChange={(e) => setResetConfirm(e.target.value)}
              placeholder="DELETE"
              className="w-full px-4 py-3 rounded-xl bg-[var(--bg-surface)] border border-[var(--border)] text-[var(--text-primary)] placeholder-[var(--text-tertiary)] focus:outline-none focus:ring-2 focus:ring-[var(--nova-accent-color)]/20 text-center font-mono tracking-widest text-lg"
            />
            <p className="text-xs text-[var(--text-tertiary)] text-center">{t('privacy.typeDeleteToConfirm')}</p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => { setShowResetModal(false); setResetConfirm(''); }}
                className="flex-1 px-4 py-3 rounded-xl border border-[var(--border)] text-[var(--text-primary)] font-semibold"
              >
                {t('common.cancel')}
              </button>
              <button
                type="button"
                onClick={handleResetAccount}
                disabled={resetConfirm !== 'DELETE'}
                className="flex-1 px-4 py-3 rounded-xl bg-red-500 text-[var(--text-on-accent)] font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {t('privacy.erase')}
              </button>
            </div>
          </div>
        </NovaModal>
      )}
    </>
  );
}