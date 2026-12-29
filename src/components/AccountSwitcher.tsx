import React, { useState } from 'react';
import { useAccount } from '../hooks/useAccount';
import { useLanguage } from '../context/LanguageContext';
import {
  Plus,
  LogOut,
  UserCheck,
  Trash2,
  Edit2,
  Star,
  MoreVertical,
} from 'lucide-react';
import { NovaModal } from '../lib/ui';
import { removeAccount, setPrimaryAccount, switchAccount } from '../lib/account/multiAccount';
import { OnboardingWizard } from './OnboardingWizard';

interface AccountSwitcherProps {
  isOpen: boolean;
  onClose: () => void;
  onAccountAdded?: () => void;
}

export const AccountSwitcher: React.FC<AccountSwitcherProps> = ({
  isOpen,
  onClose,
  onAccountAdded,
}) => {
  const { t } = useLanguage();
  const { accounts, activeAccount, switchAccount, addAccount, removeAccount: removeAccountHook } = useAccount();
  const [showAddAccount, setShowAddAccount] = useState(false);
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [deletingAccountId, setDeletingAccountId] = useState<string | null>(null);
  const [editingAccountId, setEditingAccountId] = useState<string | null>(null);
  const [editNickname, setEditNickname] = useState('');

  const handleSwitchAccount = (accountId: string) => {
    switchAccount(accountId);
    onClose();
  };

  const handleAddAccount = () => {
    setShowAddAccount(false);
    setShowOnboarding(true);
  };

  const handleOnboardingDone = () => {
    setShowOnboarding(false);
    onAccountAdded?.();
  };

  const handleRemoveAccount = (accountId: string) => {
    if (accounts.length <= 1) return; // Prevent removing last account
    const result = removeAccount(accountId);
    if (result) {
      setDeletingAccountId(null);
    }
  };

  const handleSetPrimary = (accountId: string) => {
    setPrimaryAccount(accountId);
  };

  const handleEditNickname = (account: typeof accounts[0]) => {
    setEditingAccountId(account.id);
    setEditNickname(account.nickname.replace(/^@/, ''));
  };

  const handleSaveNickname = (accountId: string) => {
    const normalized = editNickname.trim().replace(/^@/, '');
    if (normalized && normalized !== accounts.find(a => a.id === accountId)?.nickname.replace(/^@/, '')) {
      // Update account nickname
      // This would need an updateAccount function in multiAccount
    }
    setEditingAccountId(null);
    setEditNickname('');
  };

  const handleCancelEdit = () => {
    setEditingAccountId(null);
    setEditNickname('');
  };

  const primaryAccount = accounts.find(a => a.isPrimary);

  return (
    <>
      {isOpen && (
        <NovaModal
          isOpen={isOpen}
          onClose={onClose}
          title={t('settings.accounts.title')}
          maxWidth="lg"
          className="max-w-md"
        >
          <div className="nova-account-switcher-content space-y-4">
            {/* Current Account Indicator */}
            <div className="nova-account-current-card p-2.5 rounded-[10px] bg-[var(--nova-accent-color)]/10 border border-[var(--nova-accent-color)]/20">
              <div className="flex items-center gap-3">
                <div className="nova-account-avatar w-10 h-10 rounded-full bg-[var(--nova-accent-color)] flex items-center justify-center text-[var(--fixed-white-100)] font-bold">
                  {activeAccount?.displayName?.slice(0, 2).toUpperCase() ?? '?'}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-[var(--nova-text-primary)] truncate">{t('settings.accounts.current')}</p>
                  <p className="text-sm text-[var(--nova-text-secondary)] truncate">{activeAccount?.nickname ?? '@'}</p>
                </div>
                {activeAccount?.isPrimary && (
                  <Star className="w-5 h-5 text-amber-400" data-testid="primary-star" aria-label={t('settings.accounts.primary')} />
                )}
              </div>
            </div>

            {/* Account List */}
            <div data-testid="account-switcher-list" className="nova-account-list space-y-2 max-h-64 overflow-y-auto">
              {accounts.map((acc) => (
                <div
                  key={acc.id}
                  className={`nova-account-row flex items-center gap-2.5 p-2.5 rounded-[10px] transition-colors duration-150 motion-reduce:transition-none ${
                    acc.id === activeAccount?.id
                      ? 'bg-[var(--nova-accent-color)]/10 border border-[var(--nova-accent-color)]/30'
                      : 'bg-[var(--nova-surface)] hover:bg-[var(--nova-surface-high)] border border-[var(--nova-border-color)]'
                  }`}
                >
                  <div className="nova-account-avatar w-10 h-10 rounded-full bg-[var(--nova-surface-raised)] flex items-center justify-center text-[var(--nova-text-primary)] font-bold shrink-0">
                    {acc.displayName?.slice(0, 2).toUpperCase() ?? '?'}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="font-medium text-[var(--nova-text-primary)] truncate">{acc.displayName}</p>
                      <p className="text-sm text-[var(--nova-text-secondary)] truncate">{acc.nickname}</p>
                      {acc.isPrimary && (
                        <Star className="w-4 h-4 text-amber-400" data-testid="primary-star" aria-label={t('settings.accounts.primary')} />
                      )}
                      {acc.id === activeAccount?.id && (
                        <UserCheck className="w-4 h-4 text-[var(--nova-accent-color)]" data-testid="active-indicator" aria-label={t('settings.accounts.active')} />
                      )}
                    </div>
                    <p className="text-xs text-[var(--nova-text-muted)]">
                      {t('settings.accounts.added', { date: new Date(acc.addedAt).toLocaleDateString() })}
                    </p>
                  </div>
                  <div className="nova-account-actions flex items-center gap-1">
                    {acc.id !== activeAccount?.id && (
                      <button
                        onClick={() => handleSwitchAccount(acc.id)}
                        className="nova-account-action flex h-10 w-10 items-center justify-center rounded-lg hover:bg-[var(--nova-surface-high)] text-[var(--nova-text-secondary)] transition-colors duration-150 motion-reduce:transition-none"
                        title={t('settings.accounts.switch')}
                      >
                        <LogOut className="w-4 h-4" />
                      </button>
                    )}
                    {!acc.isPrimary && accounts.length > 1 && (
                      <button
                        onClick={() => handleSetPrimary(acc.id)}
                        className="nova-account-action p-2 rounded-lg hover:bg-[var(--nova-surface-high)] text-[var(--nova-text-secondary)] transition"
                        title={t('settings.accounts.setPrimary')}
                      >
                        <Star className="w-4 h-4" />
                      </button>
                    )}
                    {accounts.length > 1 && acc.id !== primaryAccount?.id && (
                      <button
                        onClick={() => setDeletingAccountId(acc.id)}
                        className="nova-account-action flex h-10 w-10 items-center justify-center rounded-lg hover:bg-red-500/20 text-red-400 transition-colors duration-150 motion-reduce:transition-none"
                        title={t('settings.accounts.remove')}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* Add Account Button */}
            <button
              onClick={handleAddAccount}
              className="nova-account-add-button min-h-11 w-full rounded-[10px] bg-[var(--nova-accent-color)] px-3 py-2 hover:brightness-110 text-[var(--fixed-white-100)] text-sm font-semibold transition-colors duration-150 motion-reduce:transition-none cursor-pointer flex items-center justify-center gap-2"
            >
              <Plus className="w-4 h-4" />
              {t('settings.accounts.addAccount')}
            </button>

            <p className="text-center text-xs text-[var(--nova-text-muted)]">
              {t('settings.accounts.hint')}
            </p>
          </div>
        </NovaModal>
      )}

      {/* Delete Confirmation Modal */}
      {deletingAccountId && (
        <NovaModal
          isOpen={true}
          onClose={() => setDeletingAccountId(null)}
          title={t('settings.accounts.confirmDelete')}
          maxWidth="sm"
        >
          <p className="nova-account-delete-copy text-[var(--nova-text-secondary)] text-center mb-6">
            {t('settings.accounts.deleteWarning')}
          </p>
          <div className="nova-account-delete-actions flex gap-3 justify-end">
            <button
              onClick={() => setDeletingAccountId(null)}
              className="nova-account-delete-action min-h-11 px-4 py-2 rounded-[10px] bg-[var(--nova-surface)] hover:bg-[var(--nova-surface-high)] text-[var(--nova-text-primary)] transition"
            >
              {t('common.cancel')}
            </button>
            <button
              onClick={() => handleRemoveAccount(deletingAccountId)}
              className="nova-account-delete-action min-h-11 px-4 py-2 rounded-lg bg-red-500 hover:bg-red-600 text-[var(--fixed-white-100)] transition"
            >
              {t('common.delete')}
            </button>
          </div>
        </NovaModal>
      )}

      {/* Add Account Onboarding */}
      {showOnboarding && (
        <OnboardingWizard onDone={handleOnboardingDone} />
      )}
    </>
  );
};

export default AccountSwitcher;