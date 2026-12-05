import React, { useState, useEffect, useMemo } from 'react';
import {
  useLanguage } from '../context/LanguageContext';
import { useFocusTrap } from '../lib/ui/useFocusTrap';
import { Typography } from '../lib/ui';
import { TOUCH_TARGET, ICON_SIZE } from '../lib/ui/designTokens';
import { useSecurity } from '../hooks/useSecurity';
import { useAccount } from '../hooks/useAccount';
import { IconX as X, IconUserPlus as UserPlus, IconCrown as Crown, IconUserX as UserX, IconSend as Send, IconKey as Key, IconTrash as TrashX, IconVolumeOff as VolumeX, IconVolume2 as Volume2, IconClock as Clock, IconUsers as Users, IconRefresh as Refresh, IconCopy as Copy, IconSearch as Search, IconList as List, IconActivity as Activity, IconPlus as Plus, IconPin as Pin, IconLock as Lock, IconEdit as Edit } from '@tabler/icons-react';
import {
  createGroupSession,
  rotateGroupSession,
  distributeGroupSession,
  sendEncryptedGroupMessage,
  type GroupSession} from '../lib/anon/groups';
import { createAnonTransport } from '../lib/anon/transport';
import { InMemoryAnonRelay } from '../lib/anon/relay';
import { x25519 } from '@noble/curves/ed25519.js';
import { LazyMedia } from './LazyMedia';
import { 
  regenerateGroupInviteToken, 
  getGroupInviteInfo, 
  loadGroupInviteMeta,
  formatInviteTTL, 
  formatInviteUsage 
} from '../lib/social/groupInvites';
import {
  loadGroupAdminLog,
  addGroupAdminLogEntry,
  formatAdminAction,
  formatAdminLogTime,
  type GroupAdminLogEntry,
  type AdminActionType
} from '../lib/social/groupAdminLog';
import {
  loadGroupTopics,
  createGroupTopic,
  updateGroupTopic,
  deleteGroupTopic,
  getAllGroupTopics,
  isForumGroup,
  setGroupForumEnabled,
  getGroupForumEnabled,
  TOPIC_ICONS,
  TOPIC_COLORS,
  getRandomTopicIcon,
  getRandomTopicColor,
  type GroupTopic
} from '../lib/social/groupTopics';

// Extracted tab components
import { GroupCreateTab } from './group/GroupCreateTab';
import { GroupManageTab } from './group/GroupManageTab';
import { GroupMembersTab } from './group/GroupMembersTab';
import { GroupAdminLogTab } from './group/GroupAdminLogTab';
import { GroupTopicsTab } from './group/GroupTopicsTab';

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
  muted?: boolean;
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
  const dialogRef = useFocusTrap<HTMLDivElement>(isOpen);
  const { identity } = useSecurity();
  const { account } = useAccount();

  const [activeTab, setActiveTab] = useState<'create' | 'manage' | 'members' | 'adminLog' | 'topics'>(existingGroup ? 'members' : 'create');
  const [groupName, setGroupName] = useState('');
  const [_selectedMembers, _setSelectedMembers] = useState<string[]>([]);
  const [members, setMembers] = useState<GroupMember[]>(existingGroup?.members || []);
  const [session, setSession] = useState<GroupSession | null>(existingGroup?.session || null);
  const [relayUrl, setRelayUrl] = useState(existingGroup?.relayUrl || 'http://localhost');
  const [groupId, setGroupId] = useState(existingGroup?.id || '');
  const [isCreating, setIsCreating] = useState(false);
  const [_isDistributing, setIsDistributing] = useState(false);
  const [isRotating, setIsRotating] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  
  // Invite link settings
  const [inviteTtl, setInviteTtl] = useState<string>('');
  const [inviteMaxUses, setInviteMaxUses] = useState<string>('');
  const [inviteInfo, setInviteInfo] = useState<{ token: string; link: string; meta: any } | null>(null);
  const [memberSearch, setMemberSearch] = useState('');
  
  // Topics state
  const [topics, setTopics] = useState<GroupTopic[]>([]);
  const [showCreateTopicModal, setShowCreateTopicModal] = useState(false);
  const [newTopicTitle, setNewTopicTitle] = useState('');
  const [newTopicIcon, setNewTopicIcon] = useState<string>('');
  const [newTopicColor, setNewTopicColor] = useState<string>('');
  const [editingTopic, setEditingTopic] = useState<GroupTopic | null>(null);
  
  const filteredMembers = useMemo(() => {
    if (!memberSearch.trim()) return members;
    const query = memberSearch.toLowerCase().trim();
    return members.filter(m => 
      m.displayName?.toLowerCase().includes(query) ||
      m.memberId.toLowerCase().includes(query) ||
      m.invite.queueId.toLowerCase().includes(query)
    );
  }, [members, memberSearch]);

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

  // Load invite info when groupId changes
  useEffect(() => {
    if (groupId) {
      const info = getGroupInviteInfo(groupId);
      setInviteInfo(info);
      // Populate TTL and maxUses from existing meta
      if (info.meta?.expiresAt) {
        const ttlMs = info.meta.expiresAt - info.meta.createdAt;
        const days = Math.floor(ttlMs / (1000 * 60 * 60 * 24));
        if (days > 0) setInviteTtl(String(days));
      }
      if (info.meta?.maxUses) {
        setInviteMaxUses(String(info.meta.maxUses));
      }
    }
  }, [groupId]);

  // Load topics when groupId changes
  useEffect(() => {
    if (groupId) {
      const loadedTopics = getAllGroupTopics(groupId);
      setTopics(loadedTopics);
    } else {
      setTopics([]);
    }
  }, [groupId]);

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
        
        // Log admin action
        addGroupAdminLogEntry(groupId, {
          action: 'group_create',
          actor: identity?.fingerprint || 'unknown',
          actorName: account?.displayName,
          metadata: { memberCount: members.length },
        });
        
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
    
    // Log admin action
    if (groupId) {
      addGroupAdminLogEntry(groupId, {
        action: 'member_join',
        actor: identity?.fingerprint || 'unknown',
        actorName: account?.displayName,
        target: newMember.memberId,
        targetName: newMember.displayName,
      });
    }
  };

  const handleRemoveMember = async (memberId: string) => {
    const memberToRemove = members.find(m => m.memberId === memberId);
    if (!memberToRemove || memberToRemove.isSelf) return;
    
    setIsRotating(true);
    try {
      const remainingMembers = members.filter(m => m.memberId !== memberId);
      const newSession = await rotateGroupSession(session!, remainingMembers.map(m => m.invite.queueId));
      
      // Distribute new key
      const _result = await distributeGroupSession(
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
      
      // Log admin action
      addGroupAdminLogEntry(groupId, {
        action: 'key_rotate',
        actor: identity?.fingerprint || 'unknown',
        actorName: account?.displayName,
        metadata: { distributedTo: result.delivered.length },
      });
      
      setSuccessMsg(`Key rotated! Distributed to ${result.delivered.length} members.`);
    } catch (err) {
      setErrorMsg(`Failed to rotate key: ${err}`);
    } finally {
      setIsRotating(false);
    }
  };

  const handleRegenerateInvite = async () => {
    if (!groupId) return;
    setIsRotating(true);
    try {
      const ttlMs = inviteTtl ? parseInt(inviteTtl) * 24 * 60 * 60 * 1000 : undefined;
      const maxUses = inviteMaxUses ? parseInt(inviteMaxUses) : undefined;
      
      const newToken = regenerateGroupInviteToken(groupId, { ttlMs, maxUses });
      const newLink = `nova://chat/${encodeURIComponent(groupId)}?invite=${encodeURIComponent(newToken)}`;
      
      setInviteInfo({ token: newToken, link: newLink, meta: loadGroupInviteMeta(groupId) });
      
      // Log admin action
      addGroupAdminLogEntry(groupId, {
        action: 'invite_regenerate',
        actor: identity?.fingerprint || 'unknown',
        actorName: account?.displayName,
        metadata: { ttlDays: inviteTtl || null, maxUses: inviteMaxUses || null },
      });
      
      setSuccessMsg(t('group.inviteRegenerated'));
    } catch (err) {
      setErrorMsg(`Failed to regenerate invite: ${err}`);
    } finally {
      setIsRotating(false);
    }
  };

  // Topic management functions
  const handleCreateTopic = () => {
    if (!newTopicTitle.trim() || !groupId) return;
    const topic = createGroupTopic(groupId, newTopicTitle.trim(), identity?.fingerprint || 'unknown', {
      icon: newTopicIcon || getRandomTopicIcon(),
      color: newTopicColor || getRandomTopicColor(),
    });
    setTopics(getAllGroupTopics(groupId));
    setShowCreateTopicModal(false);
    setNewTopicTitle('');
    setNewTopicIcon('');
    setNewTopicColor('');
    addGroupAdminLogEntry(groupId, {
      action: 'topic_create',
      actor: identity?.fingerprint || 'unknown',
      actorName: account?.displayName,
      metadata: { topicId: topic.id, topicTitle: topic.title },
    });
    setSuccessMsg(t('group.topicCreated'));
  };

  const handleUpdateTopic = (topic: GroupTopic) => {
    if (!newTopicTitle.trim() || !groupId) return;
    updateGroupTopic(groupId, topic.id, {
      title: newTopicTitle.trim(),
      icon: newTopicIcon || topic.icon,
      color: newTopicColor || topic.color,
    });
    setTopics(getAllGroupTopics(groupId));
    setEditingTopic(null);
    setNewTopicTitle('');
    setNewTopicIcon('');
    setNewTopicColor('');
    addGroupAdminLogEntry(groupId, {
      action: 'topic_update',
      actor: identity?.fingerprint || 'unknown',
      actorName: account?.displayName,
      metadata: { topicId: topic.id, topicTitle: newTopicTitle.trim() },
    });
    setSuccessMsg(t('group.topicUpdated'));
  };

  const handleDeleteTopic = (topicId: string) => {
    if (!groupId) return;
    if (!window.confirm(t('group.confirmDeleteTopic'))) return;
    deleteGroupTopic(groupId, topicId);
    setTopics(getAllGroupTopics(groupId));
    addGroupAdminLogEntry(groupId, {
      action: 'topic_delete',
      actor: identity?.fingerprint || 'unknown',
      actorName: account?.displayName,
      metadata: { topicId },
    });
    setSuccessMsg(t('group.topicDeleted'));
  };

  const handleToggleTopicPin = (topicId: string, pinned: boolean) => {
    if (!groupId) return;
    updateGroupTopic(groupId, topicId, { pinned });
    setTopics(getAllGroupTopics(groupId));
    addGroupAdminLogEntry(groupId, {
      action: pinned ? 'topic_pin' : 'topic_unpin',
      actor: identity?.fingerprint || 'unknown',
      actorName: account?.displayName,
      metadata: { topicId },
    });
  };

  const handleToggleTopicClosed = (topicId: string, closed: boolean) => {
    if (!groupId) return;
    updateGroupTopic(groupId, topicId, { closed });
    setTopics(getAllGroupTopics(groupId));
    addGroupAdminLogEntry(groupId, {
      action: closed ? 'topic_close' : 'topic_open',
      actor: identity?.fingerprint || 'unknown',
      actorName: account?.displayName,
      metadata: { topicId },
    });
  };

  const handleEditTopic = (topic: GroupTopic) => {
    setEditingTopic(topic);
    setNewTopicTitle(topic.title);
    setNewTopicIcon(topic.icon || '');
    setNewTopicColor(topic.color || '');
    setShowCreateTopicModal(true);
  };

  const handlePromoteAdmin = async (memberId: string) => {
    const member = members.find(m => m.memberId === memberId);
    if (!member || member.isSelf) return;
    
    if (!window.confirm(t('group.confirmPromote'))) return;
    
    setIsRotating(true);
    try {
      const updatedMembers = members.map(m => 
        m.memberId === memberId ? { ...m, isAdmin: true } : m
      );
      const newSession = await rotateGroupSession(session!, updatedMembers.map(m => m.invite.queueId));
      const result = await distributeGroupSession(
        () => transport,
        updatedMembers.map(m => ({ memberId: m.memberId, invite: m.invite })),
        newSession
      );
      setSession(newSession);
      setMembers(updatedMembers);
      
      const groupData = {
        id: groupId,
        name: groupName,
        relayUrl,
        session: newSession,
        members: updatedMembers,
      };
      localStorage.setItem(`anon_group_${groupId}`, JSON.stringify(groupData));
      
      // Log admin action
      addGroupAdminLogEntry(groupId, {
        action: 'promote',
        actor: identity?.fingerprint || 'unknown',
        actorName: account?.displayName,
        target: member.memberId,
        targetName: member.displayName,
      });
      
      setSuccessMsg(t('group.promoteToAdmin'));
    } catch (err) {
      setErrorMsg(`Failed to promote: ${err}`);
    } finally {
      setIsRotating(false);
    }
  };

  const handleDemoteAdmin = async (memberId: string) => {
    const member = members.find(m => m.memberId === memberId);
    if (!member || member.isSelf) return;
    
    if (!window.confirm(t('group.confirmDemote'))) return;
    
    setIsRotating(true);
    try {
      const updatedMembers = members.map(m => 
        m.memberId === memberId ? { ...m, isAdmin: false } : m
      );
      const newSession = await rotateGroupSession(session!, updatedMembers.map(m => m.invite.queueId));
      const result = await distributeGroupSession(
        () => transport,
        updatedMembers.map(m => ({ memberId: m.memberId, invite: m.invite })),
        newSession
      );
      setSession(newSession);
      setMembers(updatedMembers);
      
      const groupData = {
        id: groupId,
        name: groupName,
        relayUrl,
        session: newSession,
        members: updatedMembers,
      };
      localStorage.setItem(`anon_group_${groupId}`, JSON.stringify(groupData));
      
      // Log admin action
      addGroupAdminLogEntry(groupId, {
        action: 'demote',
        actor: identity?.fingerprint || 'unknown',
        actorName: account?.displayName,
        target: member.memberId,
        targetName: member.displayName,
      });
      
      setSuccessMsg(t('group.demoteFromAdmin'));
    } catch (err) {
      setErrorMsg(`Failed to demote: ${err}`);
    } finally {
      setIsRotating(false);
    }
  };

  const handleBanMember = async (memberId: string) => {
    const member = members.find(m => m.memberId === memberId);
    if (!member || member.isSelf) return;
    
    if (!window.confirm(t('group.confirmBan'))) return;
    
    setIsRotating(true);
    try {
      const remainingMembers = members.filter(m => m.memberId !== memberId);
      const newSession = await rotateGroupSession(session!, remainingMembers.map(m => m.invite.queueId));
      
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
      
      // Log admin action
      addGroupAdminLogEntry(groupId, {
        action: 'ban',
        actor: identity?.fingerprint || 'unknown',
        actorName: account?.displayName,
        target: member.memberId,
        targetName: member.displayName,
      });
      
      setSuccessMsg(t('group.banMember'));
    } catch (err) {
      setErrorMsg(`Failed to ban: ${err}`);
    } finally {
      setIsRotating(false);
    }
  };

  const handleMuteMember = (memberId: string) => {
    const member = members.find(m => m.memberId === memberId);
    if (!member || member.isSelf) return;
    
    if (!window.confirm(t('group.confirmMute'))) return;
    
    setMembers(members.map(m => 
      m.memberId === memberId ? { ...m, muted: true } : m
    ));
    
    // Log admin action
    addGroupAdminLogEntry(groupId, {
      action: 'mute',
      actor: identity?.fingerprint || 'unknown',
      actorName: account?.displayName,
      target: member.memberId,
      targetName: member.displayName,
    });
    
    setSuccessMsg(t('group.muteMember'));
  };

  const handleUnmuteMember = (memberId: string) => {
    const member = members.find(m => m.memberId === memberId);
    if (!member || member.isSelf) return;
    
    if (!window.confirm(t('group.confirmUnmute'))) return;
    
    setMembers(members.map(m => 
      m.memberId === memberId ? { ...m, muted: false } : m
    ));
    
    // Log admin action
    addGroupAdminLogEntry(groupId, {
      action: 'unmute',
      actor: identity?.fingerprint || 'unknown',
      actorName: account?.displayName,
      target: member.memberId,
      targetName: member.displayName,
    });
    
    setSuccessMsg(t('group.unmuteMember'));
  };

  if (!isOpen) return null;

  return (
    <div
      ref={dialogRef}
      onClick={() => onClose()}
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-[var(--nova-surface-raised)] border border-[var(--nova-border-subtle)] rounded-3xl p-5 max-w-2xl w-full max-h-[90vh] shadow-2xl animate-in slide-in-from-bottom-2"
      >
        <div className="flex items-center justify-between">
          <Typography.Title size="lg" as="h3">
            {existingGroup ? 'Group Settings' : 'Create Group'}
          </Typography.Title>
          <button
            onClick={() => { setErrorMsg(''); setSuccessMsg(''); onClose(); }}
            className="p-1 rounded-lg text-[var(--nova-text-muted)] hover:text-[var(--nova-text-primary)] hover:bg-[var(--nova-surface-high)]"
            aria-label={t('common.close')}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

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

        {/* Tabs */}
        <div className="flex gap-1 border-b border-[var(--nova-border-subtle)] mb-4">
          <button
            onClick={() => setActiveTab('create')}
            className={`px-3 py-2 text-sm font-medium border-b-2 transition ${
              activeTab === 'create'
                ? 'border-[var(--nova-accent-color)] text-[var(--nova-accent-color)]'
                : 'border-transparent text-[var(--nova-text-muted)] hover:text-[var(--nova-text-primary)]'
            }`}
            disabled={!!existingGroup}
          >
            {existingGroup ? t('group.settings') : t('group.create')}
          </button>
          <button
            onClick={() => setActiveTab('members')}
            className={`px-3 py-2 text-sm font-medium border-b-2 transition ${
              activeTab === 'members'
                ? 'border-[var(--nova-accent-color)] text-[var(--nova-accent-color)]'
                : 'border-transparent text-[var(--nova-text-muted)] hover:text-[var(--nova-text-primary)]'
            }`}
            disabled={!session}
          >
            {t('group.members')}
          </button>
          <button
            onClick={() => setActiveTab('manage')}
            className={`px-3 py-2 text-sm font-medium border-b-2 transition ${
              activeTab === 'manage'
                ? 'border-[var(--nova-accent-color)] text-[var(--nova-accent-color)]'
                : 'border-transparent text-[var(--nova-text-muted)] hover:text-[var(--nova-text-primary)]'
            }`}
            disabled={!session}
          >
            {t('group.manage')}
          </button>
          <button
            onClick={() => setActiveTab('adminLog')}
            className={`px-3 py-2 text-sm font-medium border-b-2 transition ${
              activeTab === 'adminLog'
                ? 'border-[var(--nova-accent-color)] text-[var(--nova-accent-color)]'
                : 'border-transparent text-[var(--nova-text-muted)] hover:text-[var(--nova-text-primary)]'
            }`}
            disabled={!session}
          >
            <Activity className="w-3.5 h-3.5 inline mr-1.5" /> {t('group.adminLog')}
          </button>
          <button
            onClick={() => setActiveTab('topics')}
            className={`px-3 py-2 text-sm font-medium border-b-2 transition ${
              activeTab === 'topics'
                ? 'border-[var(--nova-accent-color)] text-[var(--nova-accent-color)]'
                : 'border-transparent text-[var(--nova-text-muted)] hover:text-[var(--nova-text-primary)]'
            }`}
            disabled={!session}
          >
            <List className="w-3.5 h-3.5 inline mr-1.5" /> {t('group.topics')}
          </button>
        </div>

        {/* Create Tab */}
        {activeTab === 'create' && (
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-[var(--nova-text-secondary)] mb-1">
                {t('group.name')}
              </label>
              <input
                value={groupName}
                onChange={(e) => setGroupName(e.target.value)}
                placeholder={t('group.namePlaceholder')}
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
                <button
                  onClick={handleAddMember}
                  className="px-2 py-1 text-xs font-medium text-[var(--nova-accent-color)] hover:text-[var(--nova-accent-color)]/80"
                >
                  <UserPlus className="w-3.5 h-3.5 inline mr-1" /> {t('group.addMember')}
                </button>
              </div>
              <div className="space-y-1 max-h-48 overflow-y-auto">
                {members.map((member) => (
                  <label key={member.memberId} className="flex items-center gap-2 text-sm text-[var(--nova-text-secondary)] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={!member.isSelf}
                      onChange={(e) => {
                        if (e.target.checked) {
                          // Already in members array
                        }
                      }}
                      disabled={member.isSelf}
                    />
                    <div className="w-6 h-6 rounded-full bg-[var(--nova-accent-color)]/20 flex items-center justify-center text-[var(--nova-accent-color)] shrink-0">
                      {member.avatar ? (
                        <LazyMedia src={member.avatar} alt="" className="w-full h-full rounded-full object-cover" />
                      ) : (
                        <span className="text-xs font-bold">{member.displayName?.charAt(0)}</span>
                      )}
                    </div>
                    <span className="truncate flex-1">{member.displayName}</span>
                    {member.isSelf && (
                      <span className="px-1.5 py-0.5 nova-caption font-medium bg-[var(--nova-accent-color)]/20 text-[var(--nova-accent-color)] rounded">
                        {t('group.you')}
                      </span>
                    )}
                    {member.isAdmin && (
                      <span className="px-1.5 py-0.5 nova-caption font-medium bg-amber-500/20 text-amber-400 rounded">
                        <Crown className="w-3 h-3 inline mr-0.5" /> {t('group.admin')}
                      </span>
                    )}
                  </label>
                ))}
              </div>
            </div>

            <div className="flex gap-2 pt-2">
              <button
                onClick={handleCreateGroup}
                disabled={isCreating || !groupName.trim() || members.length < 2}
                className="flex-1 py-2.5 bg-[var(--nova-accent-color)] text-[var(--nova-on-accent)] font-semibold text-sm rounded-xl transition disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isCreating ? 'Creating...' : t('group.create')}
              </button>
              <button
                onClick={() => { setErrorMsg(''); setSuccessMsg(''); onClose(); }}
                className="flex-1 py-2.5 bg-[var(--nova-overlay-weak)] text-[var(--nova-text-secondary)] font-semibold text-sm rounded-xl transition"
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {/* Members Tab */}
        {activeTab === 'members' && session && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <Typography.Title size="sm">{t('group.members')} ({filteredMembers.length}/{members.length})</Typography.Title>
              <button
                onClick={handleAddMember}
                className="px-3 py-1.5 text-xs font-medium text-[var(--nova-accent-color)] hover:text-[var(--nova-accent-color)]/80 flex items-center gap-1.5"
              >
                <UserPlus className="w-3.5 h-3.5" /> {t('group.addMember')}
              </button>
            </div>

            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--nova-text-muted)]" />
              <input
                type="text"
                value={memberSearch}
                onChange={(e) => setMemberSearch(e.target.value)}
                placeholder={t('group.searchMembers')}
                className="w-full pl-10 pr-3 py-2 rounded-xl bg-[var(--nova-surface-high)] border border-[var(--nova-border-subtle)] text-[var(--nova-text-primary)] placeholder-[var(--nova-text-muted)] text-sm focus:border-[var(--nova-accent-color)] outline-none"
              />
            </div>

            <div className="space-y-2">
              {filteredMembers.map((member) => (
                <div
                  key={member.memberId}
                  className="flex items-center gap-3 p-3 rounded-xl bg-[var(--nova-surface-high)] border border-[var(--nova-border-subtle)]"
                >
                  <div className="${TOUCH_TARGET.base} rounded-full bg-[var(--nova-accent-color)]/20 flex items-center justify-center text-[var(--nova-accent-color)] shrink-0">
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
                      <span className="px-2 py-0.5 nova-caption font-medium bg-amber-500/20 text-amber-400 rounded flex items-center gap-1">
                        <Crown className="w-3 h-3" /> {t('group.admin')}
                      </span>
                    )}
                    {member.muted && (
                      <span className="px-2 py-0.5 nova-caption font-medium bg-amber-500/20 text-amber-400 rounded">
                        {t('group.muted')}
                      </span>
                    )}
                    {!member.isSelf && (
                      <div className="flex items-center gap-1">
                        {member.isAdmin ? (
                          <button
                            onClick={() => handleDemoteAdmin(member.memberId)}
                            disabled={isRotating}
                            className="p-1.5 rounded-lg text-[var(--nova-text-muted)] hover:text-amber-400 hover:bg-amber-500/10 transition disabled:opacity-50"
                            aria-label={t('group.demoteFromAdmin')}
                          >
                            <Crown className="w-4 h-4" />
                          </button>
                        ) : (
                          <button
                            onClick={() => handlePromoteAdmin(member.memberId)}
                            disabled={isRotating}
                            className="p-1.5 rounded-lg text-[var(--nova-text-muted)] hover:text-amber-400 hover:bg-amber-500/10 transition disabled:opacity-50"
                            aria-label={t('group.promoteToAdmin')}
                          >
                            <Crown className="w-4 h-4" />
                          </button>
                        )}
                        {!member.muted ? (
                          <button
                            onClick={() => handleMuteMember(member.memberId)}
                            className="p-1.5 rounded-lg text-[var(--nova-text-muted)] hover:text-amber-400 hover:bg-amber-500/10 transition"
                            aria-label={t('group.muteMember')}
                          >
                            <VolumeX className="w-4 h-4" />
                          </button>
                        ) : (
                          <button
                            onClick={() => handleUnmuteMember(member.memberId)}
                            className="p-1.5 rounded-lg text-[var(--nova-text-muted)] hover:text-emerald-400 hover:bg-emerald-500/10 transition"
                            aria-label={t('group.unmuteMember')}
                          >
                            <Volume2 className="w-4 h-4" />
                          </button>
                        )}
                        <button
                          onClick={() => handleBanMember(member.memberId)}
                          disabled={isRotating}
                          className="p-1.5 rounded-lg text-[var(--nova-text-muted)] hover:text-red-400 hover:bg-red-500/10 transition disabled:opacity-50"
                          aria-label={t('group.banMember')}
                        >
                          <UserX className="w-4 h-4" />
                        </button>
                      </div>
                    )}
                    {member.isSelf && (
                      <span className="px-2 py-0.5 nova-caption font-medium bg-[var(--nova-accent-color)]/20 text-[var(--nova-accent-color)] rounded">
                        {t('group.you')}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {session && (
              <div className="pt-4 border-t border-[var(--nova-border-subtle)]">
                <div className="flex items-center justify-between">
                  <Typography.Title size="sm">{t('group.session')}</Typography.Title>
                  <span className="px-2 py-0.5 nova-caption font-mono bg-[var(--nova-accent-color)]/20 text-[var(--nova-accent-color)] rounded">
                    v{session.version} • {session.members.length} members
                  </span>
                </div>
                <div className="mt-2 flex gap-2">
                  <button
                    onClick={handleRotateKey}
                    disabled={isRotating}
                    className="flex-1 py-2 bg-[var(--nova-overlay-weak)] text-[var(--nova-text-secondary)] font-semibold text-sm rounded-xl transition disabled:opacity-50"
                  >
                    {isRotating ? 'Rotating...' : t('group.rotateKey')}
                  </button>
                  <button
                    onClick={() => handleSendMessage('Test message')}
                    className="flex-1 py-2 bg-[var(--nova-accent-color)] text-[var(--nova-on-accent)] font-semibold text-sm rounded-xl transition"
                  >
                    {t('group.sendTestMessage')}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Manage Tab */}
        {activeTab === 'manage' && session && (
          <div className="space-y-4">
            <div>
              <Typography.Title size="sm" className="mb-2">{t('group.inviteSettings')}</Typography.Title>
              <div className="space-y-3">
                {inviteInfo && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-[var(--nova-text-secondary)]">{t('group.inviteLink')}</span>
                      <button
                        onClick={() => navigator.clipboard.writeText(inviteInfo.link)}
                        className="px-2 py-1 text-xs font-medium text-[var(--nova-accent-color)] hover:text-[var(--nova-accent-color)]/80 flex items-center gap-1"
                      >
                        <Copy className="w-3.5 h-3.5" /> {t('common.copy')}
                      </button>
                    </div>
                    <input
                      readOnly
                      value={inviteInfo.link}
                      className="w-full bg-[var(--nova-overlay-weak)] border border-[var(--nova-border-subtle)] rounded-xl px-3 py-2 nova-caption text-[var(--nova-text-secondary)] font-mono"
                    />
                    <div className="flex items-center gap-4 text-xs text-[var(--nova-text-muted)]">
                      <span>{formatInviteTTL(inviteInfo.meta?.expiresAt) ? `${t('group.expiresIn')} ${formatInviteTTL(inviteInfo.meta?.expiresAt)}` : t('group.noExpiry')}</span>
                      <span>{formatInviteUsage(inviteInfo.meta) || t('group.unlimitedUses')}</span>
                    </div>
                  </div>
                )}
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs font-medium text-[var(--nova-text-secondary)] mb-1">{t('group.ttlDays')}</label>
                    <input
                      type="number"
                      value={inviteTtl}
                      onChange={(e) => setInviteTtl(e.target.value)}
                      placeholder="7"
                      min="1"
                      max="365"
                      className="w-full bg-[var(--nova-surface-high)] text-[var(--nova-text-primary)] text-sm rounded-xl px-3 py-2 border border-[var(--nova-border-subtle)] focus:border-[var(--nova-accent-color)] outline-none"
                    />
                    <p className="nova-caption text-[var(--nova-text-muted)] mt-1">{t('group.ttlDaysHint')}</p>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[var(--nova-text-secondary)] mb-1">{t('group.maxUses')}</label>
                    <input
                      type="number"
                      value={inviteMaxUses}
                      onChange={(e) => setInviteMaxUses(e.target.value)}
                      placeholder="100"
                      min="1"
                      max="10000"
                      className="w-full bg-[var(--nova-surface-high)] text-[var(--nova-text-primary)] text-sm rounded-xl px-3 py-2 border border-[var(--nova-border-subtle)] focus:border-[var(--nova-accent-color)] outline-none"
                    />
                    <p className="nova-caption text-[var(--nova-text-muted)] mt-1">{t('group.maxUsesHint')}</p>
                  </div>
                </div>
                <button
                  onClick={handleRegenerateInvite}
                  disabled={isRotating}
                  className="w-full py-2 bg-[var(--nova-accent-color)] text-[var(--nova-on-accent)] font-semibold text-sm rounded-xl transition disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  <Refresh className="w-4 h-4" />
                  {isRotating ? t('group.regenerating') : t('group.regenerateInvite')}
                </button>
              </div>
            </div>

            <div className="pt-4 border-t border-[var(--nova-border-subtle)]">
              <Typography.Title size="sm" className="mb-2">{t('group.dangerZone')}</Typography.Title>
              <button
                onClick={() => {
                  if (confirm(t('group.confirmDelete'))) {
                    localStorage.removeItem(`anon_group_${groupId}`);
                    onClose();
                  }
                }}
                className="w-full py-2 bg-red-500/20 text-red-400 font-semibold text-sm rounded-xl transition hover:bg-red-500/30"
              >
                <TrashX className="w-4 h-4 inline mr-2" />
                {t('group.deleteGroup')}
              </button>
            </div>

            <div>
              <Typography.Title size="sm" className="mb-2">{t('group.exportImport')}</Typography.Title>
              <div className="space-y-2">
                <button
                  onClick={() => {
                    const groupData = localStorage.getItem(`anon_group_${groupId}`);
                    if (groupData) {
                      navigator.clipboard.writeText(groupData);
                      setSuccessMsg('Group data copied to clipboard!');
                    }
                  }}
                  className="w-full py-2 bg-[var(--nova-overlay-weak)] text-[var(--nova-text-secondary)] font-semibold text-sm rounded-xl transition"
                >
                  <Key className="w-4 h-4 inline mr-2" /> {t('group.exportKey')}
                </button>
                <button
                  onClick={() => {
                    const text = prompt(t('group.importPrompt'));
                    if (text) {
                      try {
                        localStorage.setItem(`anon_group_${groupId}`, text);
                        setSuccessMsg('Group imported!');
                      } catch {
                        setErrorMsg('Invalid group data');
                      }
                    }
                  }}
                  className="w-full py-2 bg-[var(--nova-overlay-weak)] text-[var(--nova-text-secondary)] font-semibold text-sm rounded-xl transition"
                >
                  <Send className="w-4 h-4 inline mr-2" /> {t('group.importKey')}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Admin Log Tab */}
        {activeTab === 'adminLog' && session && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <Typography.Title size="sm">{t('group.adminLog')}</Typography.Title>
              <span className="px-2 py-0.5 nova-caption font-mono bg-[var(--nova-accent-color)]/20 text-[var(--nova-accent-color)] rounded">
                {loadGroupAdminLog(groupId).length} {t('group.adminLogEntries')}
              </span>
            </div>
            <div className="max-h-[50vh] overflow-y-auto space-y-2">
              {(() => {
                const log = loadGroupAdminLog(groupId);
                if (log.length === 0) {
                  return (
                    <div className="flex flex-col items-center justify-center py-8 text-[var(--nova-text-muted)] nova-caption">
                      <Activity className="${ICON_SIZE.lg} mb-2 text-[var(--nova-text-muted)]/50" />
                      {t('group.adminLogEmpty')}
                    </div>
                  );
                }
                return (
                  <div className="space-y-1">
                    {log.slice().reverse().map((entry) => (
                      <div
                        key={entry.id}
                        className="p-3 rounded-xl bg-[var(--nova-surface-high)] border border-[var(--nova-border-subtle)]"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2">
                              <span
                                className="px-2 py-0.5 nova-caption font-medium bg-[var(--nova-accent-color)]/15 border border-[var(--nova-accent-color)]/25 text-[var(--nova-accent-color)] rounded"
                              >
                                {formatAdminAction(entry.action, (key: string, opts?: { defaultValue?: string }) => t(key, { defaultValue: opts?.defaultValue }))}
                              </span>
                              <span className="text-xs text-[var(--nova-text-muted)]">
                                {formatAdminLogTime(entry.timestamp)}
                              </span>
                            </div>
                            <p className="text-sm text-[var(--nova-text-primary)] mt-1">
                              {entry.actorName || entry.actor.slice(0, 12) + '...'}
                              {entry.target && (
                                <>
                                  <span className="mx-1 text-[var(--nova-text-muted)]">→</span>
                                  <span>{entry.targetName || entry.target.slice(0, 12) + '...'}</span>
                                </>
                              )}
                            </p>
                            {entry.metadata && (
                              <pre className="mt-2 nova-caption text-[var(--nova-text-muted)] bg-[var(--nova-overlay-weak)] p-2 rounded overflow-x-auto">
                                {JSON.stringify(entry.metadata, null, 2)}
                              </pre>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                );
              })()}
            </div>
          </div>
        )}

        {/* Topics Tab */}
        {activeTab === 'topics' && session && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <Typography.Title size="sm">{t('group.topics')}</Typography.Title>
              <button
                onClick={() => {
                  setNewTopicTitle('');
                  setNewTopicIcon(getRandomTopicIcon());
                  setNewTopicColor(getRandomTopicColor());
                  setShowCreateTopicModal(true);
                }}
                className="px-3 py-1.5 text-xs font-medium text-[var(--nova-accent-color)] hover:text-[var(--nova-accent-color)]/80 flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" /> {t('group.createTopic')}
              </button>
            </div>

            <div className="space-y-2 max-h-[50vh] overflow-y-auto">
              {topics.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-8 text-[var(--nova-text-muted)] nova-caption">
                  <List className="${ICON_SIZE.lg} mb-2 text-[var(--nova-text-muted)]/30" />
                  {t('group.noTopics')}
                  <p className="text-xs mt-1">{t('group.noTopicsDesc')}</p>
                </div>
              ) : (
                <div className="space-y-1.5">
                  {topics.map((topic) => (
                    <div
                      key={topic.id}
                      className="flex items-center justify-between p-3 rounded-xl bg-[var(--nova-surface-high)] border border-[var(--nova-border-subtle)]"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                         {topic.icon && (
                           <div className="${TOUCH_TARGET.base} rounded-lg flex items-center justify-center text-lg shrink-0" style={{ backgroundColor: topic.color + '20', color: topic.color }}>
                            {topic.icon}
                          </div>
                        )}
                        <div className="min-w-0">
                          <p className="font-medium text-sm text-[var(--nova-text-primary)] truncate">{topic.title}</p>
                          <p className="nova-caption text-[var(--nova-text-muted)] truncate">
                            {topic.messageCount} {t('group.messages')} • {topic.pinned ? t('group.pinned') : topic.closed ? t('group.closed') : t('group.active')}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1">
                        {topic.pinned ? (
                          <Pin className="w-4 h-4 text-amber-400" />
                        ) : (
                          <button
                            onClick={() => handleToggleTopicPin(topic.id, true)}
                            className="p-1.5 rounded-lg text-[var(--nova-text-muted)] hover:text-amber-400 hover:bg-amber-500/10 transition"
                            aria-label={t('group.pinTopic')}
                          >
                            <Pin className="w-4 h-4" />
                          </button>
                        )}
                        {topic.closed ? (
                          <Lock className="w-4 h-4 text-[var(--nova-text-muted)]" />
                        ) : (
                          <button
                            onClick={() => handleToggleTopicClosed(topic.id, true)}
                            className="p-1.5 rounded-lg text-[var(--nova-text-muted)] hover:text-amber-400 hover:bg-amber-500/10 transition"
                            aria-label={t('group.closeTopic')}
                          >
                            <Lock className="w-4 h-4" />
                          </button>
                        )}
                        {!topic.pinned && !topic.closed && (
                          <button
                            onClick={() => handleEditTopic(topic)}
                            className="p-1.5 rounded-lg text-[var(--nova-text-muted)] hover:text-[var(--nova-accent-color)] hover:bg-[var(--nova-accent-color)]/10 transition"
                            aria-label={t('common.edit')}
                          >
                            <Edit className="w-4 h-4" />
                          </button>
                        )}
                        <button
                          onClick={() => handleDeleteTopic(topic.id)}
                          className="p-1.5 rounded-lg text-[var(--nova-text-muted)] hover:text-red-400 hover:bg-red-500/10 transition"
                          aria-label={t('common.delete')}
                        >
                          <TrashX className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Create/Edit Topic Modal */}
        {showCreateTopicModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in">
            <div className="w-full max-w-md bg-[var(--nova-surface-raised)] border border-[var(--nova-border-subtle)] rounded-3xl shadow-2xl overflow-hidden animate-in zoom-in-95">
              <div className="flex items-center justify-between p-4 border-b border-[var(--nova-border-subtle)]">
                <Typography.Title size="lg" as="h2" className="tracking-tight">
                  {editingTopic ? t('group.editTopic') : t('group.createTopic')}
                </Typography.Title>
                <button type="button" onClick={() => { setShowCreateTopicModal(false); setEditingTopic(null); setNewTopicTitle(''); setNewTopicIcon(''); setNewTopicColor(''); }} className="p-2 rounded-xl text-white/40 hover:text-white hover:bg-white/10 transition">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="p-4 space-y-4">
                <div>
                  <label className="block text-sm font-medium text-white/70 mb-1">{t('group.topicTitle')}</label>
                  <input
                    type="text"
                    value={newTopicTitle}
                    onChange={(e) => setNewTopicTitle(e.target.value)}
                    placeholder={t('group.topicTitlePlaceholder')}
                    className="w-full px-3 py-2 rounded-xl bg-[#090a0e] border border-white/10 text-white placeholder-white/30 focus:border-[var(--nova-accent-color)] focus:outline-none"
                    maxLength={100}
                    autoFocus
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-white/70 mb-1">{t('group.topicIcon')}</label>
                  <div className="flex flex-wrap gap-2">
                    {TOPIC_ICONS.map((icon) => (
                      <button
                        key={icon}
                        type="button"
                        onClick={() => setNewTopicIcon(icon)}
                        className={`p-2 rounded-lg text-xl transition cursor-pointer ${newTopicIcon === icon ? 'bg-[var(--nova-accent-color)]/20 border border-[var(--nova-accent-color)]' : 'bg-white/5 hover:bg-white/10'}`}
                      >
                        {icon}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-white/70 mb-1">{t('group.topicColor')}</label>
                  <div className="flex flex-wrap gap-2">
                    {TOPIC_COLORS.map((color) => (
                      <button
                        key={color}
                        type="button"
                        onClick={() => setNewTopicColor(color)}
                        className={`${TOUCH_TARGET.base} rounded-lg transition cursor-pointer ${newTopicColor === color ? 'ring-2 ring-[var(--nova-accent-color)] ring-offset-2 ring-offset-[var(--nova-surface-raised)]' : ''}`}
                        style={{ backgroundColor: color }}
                      />
                    ))}
                  </div>
                </div>
                <div className="flex gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => { setShowCreateTopicModal(false); setEditingTopic(null); setNewTopicTitle(''); setNewTopicIcon(''); setNewTopicColor(''); }}
                    className="flex-1 px-4 py-2.5 rounded-xl border border-white/20 text-white/70 hover:text-white hover:border-white/40 transition"
                  >
                    {t('common.cancel')}
                  </button>
                  <button
                    type="button"
                    onClick={editingTopic ? () => handleUpdateTopic(editingTopic) : handleCreateTopic}
                    disabled={!newTopicTitle.trim()}
                    className="flex-1 px-4 py-2.5 rounded-xl bg-[var(--nova-accent-color)] text-white font-semibold hover:brightness-110 transition disabled:opacity-50"
                  >
                    {editingTopic ? t('group.updateTopic') : t('group.createTopic')}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {!existingGroup && !session && (
          <div className="pt-4 border-t border-[var(--nova-border-subtle)]">
            <p className="text-xs text-[var(--nova-text-muted)] text-center">
              {t('group.p2pNote')}
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default GroupModal;





















