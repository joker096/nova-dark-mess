import React, { useState, useCallback, useEffect, useRef } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { useSecurity } from '../hooks/useSecurity';
import { useAccount } from '../hooks/useAccount';
import {
  X,
  Check,
  Users,
  UserPlus,
  UserMinus,
  Crown,
  Shield,
  Settings,
  Trash2,
  UserX,
  Send,
  MessageSquare,
  Key,
  RotateCcw,
  Plus,
  Wifi,
  Unlock,
  Lock,
  KeyRound,
  RefreshCw,
  Copy,
  AlertTriangle,
} from 'lucide-react';
import {
  createGroupSession,
  rotateGroupSession,
  distributeGroupSession,
  sendEncryptedGroupMessage,
  type GroupSession,
} from '../lib/anon/groups';
import { createAnonTransport } from '../lib/anon/transport';
import { InMemoryAnonRelay } from '../lib/anon/relay';
import { x25519 } from '@noble/curves/ed25519.js';
import { LazyMedia } from './LazyMedia';
import { NovaBottomSheet } from '../lib/ui/NovaBottomSheet';
import { NovaIconButton } from '../lib/ui/NovaIconButton';
import {
  SettingsTabs,
  SettingsSection,
  SettingsTile,
  IconToggle,
  SettingsSheet,
  HoldToConfirm,
} from '../components/settings/settingsPrimitives';

interface GroupMember {
  memberId: string;
  queueId: string;
  tokens: any;
  signingKey: any;
  privateKey: string;
  invite: {
    v: 1;
    relayUrl: string;
    queueId: string;
    senderToken: string;
    signingKey: any;
    recipientPublicKey: string;
    inviteToken: string;
    expiresAt: number;
  };
  displayName?: string;
  avatar?: string;
  isAdmin?: boolean;
  isSelf?: boolean;
}

interface GroupModalProps {
  isOpen: boolean;
  onClose: () => void;
  onGroupCreated?: (groupId: string) => void;
  existingGroup?: {
    id: string;
    name: string;
    session: any;
    members: any[];
    relayUrl: string;
  } | null;
}

const relay = new InMemoryAnonRelay();

function generateMemberInvite(): GroupMember {
  const { queueId, tokens, signingKey, inviteToken } = relay.createQueue();
  const secret = x25519.utils.randomSecretKey();
  const publicKey = x25519.getPublicKey(secret);
  return {
    memberId: `m_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    queueId,
    tokens,
    signingKey,
    privateKey: b64(secret),
    invite: {
      v: 1 as const,
      relayUrl: 'http://localhost',
      queueId,
      senderToken: tokens.senderToken,
      signingKey,
      recipientPublicKey: b64(publicKey),
      inviteToken,
      expiresAt: Date.now() + 60_000,
    },
    displayName: 'New Member',
    avatar: `https://ui-avatars.com/api/?name=Member${Math.random().toString(36).slice(2, 6)}`,
    isAdmin: false,
    isSelf: false,
  };
}

function b64(bytes: Uint8Array): string {
  return btoa(String.fromCharCode(...bytes));
}

export const GroupModal: React.FC<GroupModalProps> = ({
  isOpen,
  onClose,
  onGroupCreated,
  existingGroup,
}) => {
  const { t } = useLanguage();
  const { encryptAndSendMessage, identity } = useSecurity();
  const { account } = useAccount();

  const [activeTab, setActiveTab] = useState<'create' | 'members' | 'manage'>(existingGroup ? 'members' : 'create');
  const [groupName, setGroupName] = useState('');
  const [selectedMembers, setSelectedMembers] = useState<string[]>([]);
  const [members, setMembers] = useState<GroupMember[]>(existingGroup?.members || []);
  const [session, setSession] = useState<GroupSession | null>(existingGroup?.session || null);
  const [relayUrl, setRelayUrl] = useState(existingGroup?.relayUrl || 'http://localhost');
  const [groupId, setGroupId] = useState(existingGroup?.id || '');
  const [isCreating, setIsCreating] = useState(false);
  const [isDistributing, setIsDistributing] = useState(false);
  const [isRotating, setIsRotating] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [showExportKey, setShowExportKey] = useState(false);
  const [exportKeyText, setExportKeyText] = useState('');
  const [showImportKey, setShowImportKey] = useState(false);
  const [importKeyText, setImportKeyText] = useState('');
  const [showSendMessage, setShowSendMessage] = useState(false);
  const [sendMessageText, setSendMessageText] = useState('');
  const transport = createAnonTransport({ relayUrl });

  // Initialize with some test members if creating new
  useEffect(() => {
    if (activeTab === 'create' && members.length === 0 && !existingGroup) {
      // Add self as first member
      const self = generateMemberInvite();
      self.displayName = account?.displayName || 'You';
      self.avatar = account?.avatar;
      self.isSelf = true;
      self.isAdmin = true;
      setMembers([self]);
      // Add a couple test members
      const bob = generateMemberInvite();
      bob.displayName = 'Bob';
      bob.avatar = 'https://ui-avatars.com/api/?name=Bob';
      const carol = generateMemberInvite();
      carol.displayName = 'Carol';
      carol.avatar = 'https://ui-avatars.com/api/?name=Carol';
      setMembers([self, bob, carol]);
    }
  }, [activeTab, existingGroup]);

  const handleCreateGroup = async () => {
    if (!groupName.trim() || members.length < 2) {
      setErrorMsg('Need at least 2 members and a name');
      return;
    }
    setIsCreating(true);
    setErrorMsg('');
    setSuccessMsg('');

    try {
      const memberQueueIds = members.map(m => m.invite.queueId);
      const newSession = await createGroupSession(memberQueueIds);
      setSession(newSession);
      setGroupId(`g_${Date.now()}`);
      setSuccessMsg(`Group "${groupName}" created!`);

      // Distribute keys to all members
      setIsDistributing(true);
      const result = await distributeGroupSession(
        () => transport,
        members.map(m => ({ memberId: m.memberId, invite: m.invite })),
        newSession
      );
      setIsDistributing(false);

      if (result.failed.length > 0) {
        setErrorMsg(`Failed to distribute keys to: ${result.failed.join(', ')}`);
      } else {
        setSuccessMsg(`Group created and keys distributed to ${result.delivered.length} members!`);

        // Save to localStorage
        const groupData = {
          id: groupId,
          name: groupName,
          relayUrl,
          session: newSession,
          members: members.map(m => ({
            ...m,
            isAdmin: m.isSelf || m.isAdmin,
          })),
        };
        localStorage.setItem(`anon_group_${groupId}`, JSON.stringify(groupData));

        if (onGroupCreated) onGroupCreated(groupId);
        setActiveTab('members');
      }
    } catch (err) {
      setErrorMsg(`Failed to create group: ${err}`);
    } finally {
      setIsCreating(false);
    }
  };

  const handleAddMember = () => {
    const newMember = generateMemberInvite();
    newMember.displayName = `Member ${members.length + 1}`;
    newMember.avatar = `https://ui-avatars.com/api/?name=Member${members.length + 1}`;
    setMembers([...members, newMember]);
  };

  const handleRemoveMember = async (memberId: string) => {
    const memberToRemove = members.find(m => m.memberId === memberId);
    if (!memberToRemove || memberToRemove.isSelf) return;

    setIsRotating(true);
    try {
      const remainingMembers = members.filter(m => m.memberId !== memberId);
      const newSession = await rotateGroupSession(session!, remainingMembers.map(m => m.invite.queueId));

      // Distribute new key
      const result = await distributeGroupSession(
        () => transport,
        remainingMembers.map(m => ({ memberId: m.memberId, invite: m.invite })),
        newSession
      );

      setSession(newSession);
      setMembers(remainingMembers.map(m => ({
        ...m,
        isAdmin: m.isAdmin || m.isSelf,
      })));

      // Update stored group
      const groupData = {
        id: groupId,
        name: groupName,
        relayUrl,
        session: newSession,
        members: remainingMembers.map(m => ({
          ...m,
          isAdmin: m.isAdmin || m.isSelf,
        })),
      };
      localStorage.setItem(`anon_group_${groupId}`, JSON.stringify(groupData));

      setSuccessMsg('Member removed and key rotated!');
    } catch (err) {
      setErrorMsg(`Failed to remove member: ${err}`);
    } finally {
      setIsRotating(false);
    }
  };

  const handleSendMessage = async (message: string) => {
    if (!message.trim() || !session) return;

    try {
      await sendEncryptedGroupMessage(
        transport,
        members.map(m => ({ memberId: m.memberId, invite: m.invite })),
        session,
        message
      );
      setSuccessMsg('Message sent!');
      setShowSendMessage(false);
      setSendMessageText('');
    } catch (err) {
      setErrorMsg(`Failed to send: ${err}`);
    }
  };

  const handleRotateKey = async () => {
    setIsRotating(true);
    try {
      const newSession = await rotateGroupSession(session!, members.map(m => m.invite.queueId));
      const result = await distributeGroupSession(
        () => transport,
        members.map(m => ({ memberId: m.memberId, invite: m.invite })),
        newSession
      );
      setSession(newSession);
      setSuccessMsg(`Key rotated! Distributed to ${result.delivered.length} members.`);
    } catch (err) {
      setErrorMsg(`Failed to rotate key: ${err}`);
    } finally {
      setIsRotating(false);
    }
  };

  const handleExportKey = () => {
    const groupData = localStorage.getItem(`anon_group_${groupId}`);
    if (groupData) {
      setExportKeyText(groupData);
      setShowExportKey(true);
    }
  };

  const handleCopyExportKey = async () => {
    try {
      await navigator.clipboard.writeText(exportKeyText);
      setSuccessMsg('Group data copied to clipboard!');
    } catch {
      setErrorMsg('Failed to copy');
    }
  };

  const handleImportKey = () => {
    setShowImportKey(true);
  };

  const handleConfirmImport = () => {
    if (!importKeyText.trim()) return;
    try {
      localStorage.setItem(`anon_group_${groupId}`, importKeyText);
      setSuccessMsg('Group imported!');
      setShowImportKey(false);
      setImportKeyText('');
    } catch {
      setErrorMsg('Invalid group data');
    }
  };

  const handleDeleteGroup = () => {
    localStorage.removeItem(`anon_group_${groupId}`);
    onClose();
  };

  if (!isOpen) return null;

  const tabs = [
    { key: 'create', label: existingGroup ? t('group.settings') : t('group.create'), icon: <Settings className="w-4 h-4" />, disabled: !!existingGroup },
    { key: 'members', label: t('group.members'), icon: <Users className="w-4 h-4" />, disabled: !session },
    { key: 'manage', label: t('group.manage'), icon: <Shield className="w-4 h-4" />, disabled: !session },
  ];

  const renderCreateTab = () => (
    <>
      <SettingsSection title={t('group.basicSettings')}>
        <div>
          <label className="block text-sm font-medium text-[var(--nova-text-secondary)] mb-1">
            {t('group.name')}
          </label>
          <input
            value={groupName}
            onChange={(e) => setGroupName(e.target.value)}
            placeholder="Group name"
            className="w-full bg-[var(--nova-surface-high)] text-[var(--nova-text-primary)] text-sm rounded-xl px-3 py-2.5 border border-[var(--nova-border-subtle)] focus:border-[var(--nova-accent-color)] outline-none"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-[var(--nova-text-secondary)] mb-1">
            {t('group.relayUrl')}
          </label>
          <input
            value={relayUrl}
            onChange={(e) => setRelayUrl(e.target.value)}
            placeholder="http://relay.example"
            className="w-full bg-[var(--nova-surface-high)] text-[var(--nova-text-primary)] text-sm rounded-xl px-3 py-2.5 border border-[var(--nova-border-subtle)] focus:border-[var(--nova-accent-color)] outline-none"
          />
        </div>

        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="block text-sm font-medium text-[var(--nova-text-secondary)]">
              {t('group.members')} ({members.length})
            </label>
            <SettingsTile
              icon={<UserPlus className="w-4 h-4" />}
              label={t('group.addMember')}
              onClick={handleAddMember}
            />
          </div>
          <div className="space-y-1 max-h-48 overflow-y-auto">
            {members.map((member) => (
              <label key={member.memberId} className="flex items-center gap-2 text-sm text-[var(--nova-text-secondary)] cursor-pointer">
                <div className="w-6 h-6 rounded-full bg-[var(--nova-accent-color)]/20 flex items-center justify-center text-[var(--nova-accent-color)] shrink-0">
                  {member.avatar ? (
                    <LazyMedia src={member.avatar} alt="" className="w-full h-full rounded-full object-cover" />
                  ) : (
                    <span className="text-xs font-bold">{member.displayName?.charAt(0)}</span>
                  )}
                </div>
                <span className="truncate flex-1">{member.displayName}</span>
                {member.isSelf && (
                  <span className="px-1.5 py-0.5 text-[10px] font-medium bg-[var(--nova-accent-color)]/20 text-[var(--nova-accent-color)] rounded">
                    {t('group.you')}
                  </span>
                )}
                {member.isAdmin && (
                  <span className="px-1.5 py-0.5 text-[10px] font-medium bg-amber-500/20 text-amber-400 rounded">
                    <Crown className="w-3 h-3 inline mr-0.5" /> {t('group.admin')}
                  </span>
                )}
              </label>
            ))}
          </div>
        </div>
      </SettingsSection>

      <SettingsSection title={t('group.actions')} divider>
        <div className="flex gap-2">
          <button
            onClick={handleCreateGroup}
            disabled={isCreating || !groupName.trim() || members.length < 2}
            className="flex-1 py-2.5 bg-[var(--nova-accent-color)] text-[var(--nova-on-accent)] font-semibold text-sm rounded-xl transition disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isCreating ? 'Creating...' : t('group.create')}
          </button>
          <SettingsTile
            icon={<X className="w-4 h-4" />}
            label={t('common.cancel')}
            onClick={() => { setErrorMsg(''); setSuccessMsg(''); onClose(); }}
            tone="default"
          />
        </div>
      </SettingsSection>
    </>
  );

  const renderMembersTab = () => (
    <>
      <SettingsSection title={`${t('group.members')} (${members.length})`}>
        <div className="space-y-2">
          {members.map((member) => (
            <div
              key={member.memberId}
              className="flex items-center gap-3 p-3 rounded-xl bg-[var(--nova-surface-high)] border border-[var(--nova-border-subtle)]"
            >
              <div className="w-8 h-8 rounded-full bg-[var(--nova-accent-color)]/20 flex items-center justify-center text-[var(--nova-accent-color)] shrink-0">
                {member.avatar ? (
                  <LazyMedia src={member.avatar} alt="" className="w-full h-full rounded-full object-cover" />
                ) : (
                  <span className="text-sm font-bold">{member.displayName?.charAt(0)}</span>
                )}
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-medium text-sm text-[var(--nova-text-primary)] truncate">
                  {member.displayName}
                  {member.isSelf && <span className="ml-1 text-xs text-[var(--nova-accent-color)]">({t('group.you')})</span>}
                </p>
                <p className="text-xs text-[var(--nova-text-muted)] truncate">
                  {member.invite.queueId.slice(0, 16)}...
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                {member.isAdmin && (
                  <span className="px-2 py-0.5 text-[10px] font-medium bg-amber-500/20 text-amber-400 rounded flex items-center gap-1">
                    <Crown className="w-3 h-3" /> {t('group.admin')}
                  </span>
                )}
                {!member.isSelf && (
                  <NovaIconButton
                    icon={<UserX className="w-4 h-4" />}
                    label={t('group.removeMember')}
                    onClick={() => handleRemoveMember(member.memberId)}
                    disabled={isRotating}
                    size={32}
                  />
                )}
                {member.isSelf && (
                  <span className="px-2 py-0.5 text-[10px] font-medium bg-[var(--nova-accent-color)]/20 text-[var(--nova-accent-color)] rounded">
                    {t('group.you')}
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      </SettingsSection>

      {session && (
        <SettingsSection title={t('group.session')} divider>
          <div className="flex items-center justify-between">
            <h4 className="font-medium text-sm text-[var(--nova-text-secondary)]">
              {t('group.session')}
            </h4>
            <span className="px-2 py-0.5 text-[10px] font-mono bg-[var(--nova-accent-color)]/20 text-[var(--nova-accent-color)] rounded">
              v{session.version} • {session.members.length} members
            </span>
          </div>
          <div className="mt-2 flex gap-2">
            <SettingsTile
              icon={<RotateCcw className="w-4 h-4" />}
              label={isRotating ? 'Rotating...' : t('group.rotateKey')}
              onClick={handleRotateKey}
              disabled={isRotating}
            />
            <SettingsTile
              icon={<Send className="w-4 h-4" />}
              label={t('group.sendTestMessage')}
              onClick={() => { setShowSendMessage(true); setSendMessageText('Test message'); }}
            />
          </div>
        </SettingsSection>
      )}
    </>
  );

  const renderManageTab = () => (
    <>
      <SettingsSection title={t('group.dangerZone')}>
        <HoldToConfirm
          label={t('group.deleteGroup')}
          holdLabel={t('group.deleteGroup')}
          onConfirm={handleDeleteGroup}
          disabled={!groupId}
          tone="danger"
        />
        <p className="text-[11px] leading-relaxed text-[var(--nova-text-muted)] px-1 mt-2">
          {t('group.confirmDelete')}
        </p>
      </SettingsSection>

      <SettingsSection title={t('group.exportImport')} divider>
        <div className="space-y-2">
          <SettingsTile
            icon={<Key className="w-4 h-4" />}
            label={t('group.exportKey')}
            description={t('group.exportKeyDesc')}
            onClick={handleExportKey}
          />
          <SettingsTile
            icon={<Unlock className="w-4 h-4" />}
            label={t('group.importKey')}
            description={t('group.importKeyDesc')}
            onClick={handleImportKey}
          />
        </div>
      </SettingsSection>
    </>
  );

  const tabContent = activeTab === 'create' ? renderCreateTab() :
    activeTab === 'members' ? renderMembersTab() :
    renderManageTab();

  return (
    <NovaBottomSheet
      isOpen={isOpen}
      onClose={() => { setErrorMsg(''); setSuccessMsg(''); onClose(); }}
      title={existingGroup ? 'Group Settings' : 'Create Group'}
      maxHeight="lg"
      closeButtonLabel={t('common.close')}
      showCloseButton
      closeOnOverlayClick
      closeOnEscape
    >
      <div className="space-y-4">
        {errorMsg && (
          <div className="text-red-400 text-sm mb-3 p-2 bg-red-500/10 rounded-lg" role="alert">
            {errorMsg}
          </div>
        )}
        {successMsg && (
          <div className="text-emerald-400 text-sm mb-3 p-2 bg-emerald-500/10 rounded-lg" role="status">
            {successMsg}
          </div>
        )}

        <SettingsTabs
          tabs={tabs}
          active={activeTab}
          onChange={(key) => setActiveTab(key as 'create' | 'members' | 'manage')}
          className="border-b border-[var(--nova-border-subtle)] shrink-0"
        />

        {tabContent}
      </div>

      {/* Export Key Sheet */}
      <SettingsSheet
        open={showExportKey}
        onClose={() => { setShowExportKey(false); setExportKeyText(''); }}
        title={t('group.exportKey')}
        description={t('group.exportKeyDesc')}
      >
        <div className="space-y-3">
          <div className="bg-[var(--nova-surface-high)] border border-[var(--nova-border-subtle)] rounded-xl p-3 max-h-64 overflow-y-auto">
            <pre className="text-[11px] text-[var(--nova-text-primary)] whitespace-pre-wrap font-mono">{exportKeyText}</pre>
          </div>
          <div className="flex gap-2">
            <button
              onClick={handleCopyExportKey}
              className="flex-1 py-2 bg-[var(--nova-accent-color)] text-[var(--nova-on-accent)] font-semibold text-sm rounded-xl transition"
            >
              <Copy className="w-4 h-4 inline mr-2" /> Copy
            </button>
            <SettingsTile
              icon={<X className="w-4 h-4" />}
              label={t('common.close')}
              onClick={() => { setShowExportKey(false); setExportKeyText(''); }}
            />
          </div>
        </div>
      </SettingsSheet>

      {/* Import Key Sheet */}
      <SettingsSheet
        open={showImportKey}
        onClose={() => { setShowImportKey(false); setImportKeyText(''); }}
        title={t('group.importKey')}
        description={t('group.importKeyDesc')}
      >
        <div className="space-y-3">
          <textarea
            value={importKeyText}
            onChange={(e) => setImportKeyText(e.target.value)}
            placeholder="Paste group data JSON here..."
            rows={8}
            className="w-full bg-[var(--nova-surface-high)] text-[var(--nova-text-primary)] text-sm rounded-xl px-3 py-2.5 border border-[var(--nova-border-subtle)] focus:border-[var(--nova-accent-color)] outline-none resize-none"
          />
          <div className="flex gap-2">
            <button
              onClick={handleConfirmImport}
              className="flex-1 py-2 bg-[var(--nova-accent-color)] text-[var(--nova-on-accent)] font-semibold text-sm rounded-xl transition"
            >
              {t('group.importKey')}
            </button>
            <SettingsTile
              icon={<X className="w-4 h-4" />}
              label={t('common.cancel')}
              onClick={() => { setShowImportKey(false); setImportKeyText(''); }}
            />
          </div>
        </div>
      </SettingsSheet>

      {/* Send Message Sheet */}
      <SettingsSheet
        open={showSendMessage}
        onClose={() => { setShowSendMessage(false); setSendMessageText(''); }}
        title={t('group.sendTestMessage')}
        description={t('group.sendTestMessageDesc')}
      >
        <div className="space-y-3">
          <textarea
            value={sendMessageText}
            onChange={(e) => setSendMessageText(e.target.value)}
            placeholder="Enter message..."
            rows={4}
            className="w-full bg-[var(--nova-surface-high)] text-[var(--nova-text-primary)] text-sm rounded-xl px-3 py-2.5 border border-[var(--nova-border-subtle)] focus:border-[var(--nova-accent-color)] outline-none resize-none"
          />
          <div className="flex gap-2">
            <button
              onClick={() => handleSendMessage(sendMessageText)}
              className="flex-1 py-2 bg-[var(--nova-accent-color)] text-[var(--nova-on-accent)] font-semibold text-sm rounded-xl transition"
            >
              <Send className="w-4 h-4 inline mr-2" /> {t('common.send')}
            </button>
            <SettingsTile
              icon={<X className="w-4 h-4" />}
              label={t('common.cancel')}
              onClick={() => { setShowSendMessage(false); setSendMessageText(''); }}
            />
          </div>
        </div>
      </SettingsSheet>
    </NovaBottomSheet>
  );
};

export default GroupModal;