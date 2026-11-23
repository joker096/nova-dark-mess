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
          size="lg"
          className="max-w-md"
        >
          <div className="space-y-4">
            {/* Current Account Indicator */}
            <div className="p-3 rounded-xl bg-[var(--nova-accent-color)]/10 border border-[var(--nova-accent-color)]/20">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-[var(--nova-accent-color)] flex items-center justify-center text-white font-bold">
                  {activeAccount?.displayName?.slice(0, 2).toUpperCase() ?? '?'}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-white truncate">{t('settings.accounts.current')}</p>
                  <p className="text-sm text-white/70 truncate">{activeAccount?.nickname ?? '@'}</p>
                </div>
                {activeAccount?.isPrimary && (
                  <Star className="w-5 h-5 text-amber-400" title={t('settings.accounts.primary')} />
                )}
              </div>
            </div>

            {/* Account List */}
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {accounts.map((acc) => (
                <div
                  key={acc.id}
                  className={`flex items-center gap-3 p-3 rounded-xl transition ${
                    acc.id === activeAccount?.id
                      ? 'bg-[var(--nova-accent-color)]/10 border border-[var(--nova-accent-color)]/30'
                      : 'bg-white/[0.03] hover:bg-white/[0.05] border border-white/5'
                  }`}
                >
                  <div className="w-10 h-10 rounded-full bg-[var(--nova-surface)] flex items-center justify-center text-white/80 font-bold shrink-0">
                    {acc.displayName?.slice(0, 2).toUpperCase() ?? '?'}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="font-medium text-white truncate">{acc.displayName}</p>
                      <p className="text-sm text-white/50 truncate">{acc.nickname}</p>
                      {acc.isPrimary && (
                        <Star className="w-4 h-4 text-amber-400" title={t('settings.accounts.primary')} />
                      )}
                      {acc.id === activeAccount?.id && (
                        <UserCheck className="w-4 h-4 text-[var(--nova-accent-color)]" title={t('settings.accounts.active')} />
                      )}
                    </div>
                    <p className="text-xs text-white/40">
                      {t('settings.accounts.added', { date: new Date(acc.addedAt).toLocaleDateString() })}
                    </p>
                  </div>
                  <div className="flex items-center gap-1">
                    {acc.id !== activeAccount?.id && (
                      <button
                        onClick={() => handleSwitchAccount(acc.id)}
                        className="p-2 rounded-lg hover:bg-white/10 text-white/70 transition"
                        title={t('settings.accounts.switch')}
                      >
                        <LogOut className="w-4 h-4" />
                      </button>
                    )}
                    {!acc.isPrimary && accounts.length > 1 && (
                      <button
                        onClick={() => handleSetPrimary(acc.id)}
                        className="p-2 rounded-lg hover:bg-white/10 text-white/70 transition"
                        title={t('settings.accounts.setPrimary')}
                      >
                        <Star className="w-4 h-4" />
                      </button>
                    )}
                    {accounts.length > 1 && acc.id !== primaryAccount?.id && (
                      <button
                        onClick={() => setDeletingAccountId(acc.id)}
                        className="p-2 rounded-lg hover:bg-red-500/20 text-red-400 transition"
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
              className="w-full py-3 rounded-2xl bg-[var(--nova-accent-color)] hover:brightness-110 text-white text-sm font-semibold transition cursor-pointer flex items-center justify-center gap-2"
            >
              <Plus className="w-4 h-4" />
              {t('settings.accounts.addAccount')}
            </button>

            <p className="text-center text-xs text-white/40">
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
          size="sm"
        >
          <p className="text-white/70 text-center mb-6">
            {t('settings.accounts.deleteWarning')}
          </p>
          <div className="flex gap-3 justify-end">
            <button
              onClick={() => setDeletingAccountId(null)}
              className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition"
            >
              {t('common.cancel')}
            </button>
            <button
              onClick={() => handleRemoveAccount(deletingAccountId)}
              className="px-4 py-2 rounded-xl bg-red-500 hover:bg-red-600 text-white transition"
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