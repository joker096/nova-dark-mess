import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { MOCK_CHATS } from '../../../data/mockMessengerData';
import { loadCreatedGroups, saveCreatedGroups } from '../../../data/mockMessengerData';
import { getOrCreateGroupInvite, regenerateGroupInviteToken, buildGroupInviteLink } from '../../../lib/social/groupInvites';
import { setContactBlocked } from '../../../lib/social/socialPrivacy';
import { getGroupMembership, loadJoinRequests, setGroupMembership, setJoinRequestStatus, upsertJoinRequest, type GroupJoinRequest, type GroupMembership } from '../../../lib/social/groupJoinRequests';
import { ensureGroupRoles, getMemberRole, isGroupAdmin, loadGroupRoles, mergeGroupRoles, removeMemberRole, setMemberRole, type GroupRoles } from '../../../lib/social/groupRoles';
import { GroupChatManager, type GroupPayload } from '../../../lib/p2p/groupManager';
import { wrapGroupPayload } from '../../../lib/p2p/groupWire';
import { RoomDataChannel, isRoomChannelSupported } from '../../../lib/p2p/roomChannel';
import { enqueueJoinPayload, JOIN_REQUESTS_CHANGED_EVENT } from '../../../lib/social/joinRequestRelay';
import { loadBotGroupPeers, registerBotGroupPeer, syncBotGroupPeers, unregisterBotGroupPeer } from '../../../lib/bots/groupPeers';
import { BotSession, botSession } from '../../../lib/bots/session';
import { playSound, vibrate } from '../../../lib/notifications/sounds';
import type { TFunction } from 'i18next';

interface UseGroupChatProps {
  chatId: string;
  chatItem: { type?: string; members?: string[]; name?: string } | undefined;
  localFingerprint: string;
  identity: any;
  p2pManager: any,
  sendEnvelope: (envelope: any) => boolean,
  appendSystemMessage: (text: string) => void,
  triggerPinnedToast: (text: string) => void,
  t: TFunction<'translation', undefined>;
}

export const useGroupChat = ({
  chatId,
  chatItem,
  localFingerprint,
  identity,
  p2pManager,
  sendEnvelope,
  appendSystemMessage,
  triggerPinnedToast,
  t,
}: UseGroupChatProps) => {
  const [isGroupMembersOpen, setIsGroupMembersOpen] = useState(false);
  const [groupMembers, setGroupMembers] = useState<string[]>(
    chatItem?.type === 'group' ? chatItem.members ?? [] : [],
  );
  const [newMemberFingerprint, setNewMemberFingerprint] = useState('');
  const [groupInvite, setGroupInvite] = useState<{ token: string; link: string } | null>(null);
  const [groupRoles, setGroupRoles] = useState<GroupRoles>({});
  const [joinRequests, setJoinRequests] = useState<GroupJoinRequest[]>(() =>
    chatItem?.type === 'group' ? loadJoinRequests(chatId) : [],
  );
  const [membershipStatus, setMembershipStatus] = useState<GroupMembership | null>(() =>
    chatItem?.type === 'group' ? getGroupMembership(chatId) : null,
  );
  const [roomPeerCount, setRoomPeerCount] = useState(0);
  const [messages, setMessages] = useState<any[]>([]);
  const joinRequestSentRef = useRef<string | null>(null);
  const roomChannelRef = useRef<any>(null);
  const groupManagerRef = useRef<any>(null);
  const fileManagerRef = useRef<any>(null);
  const botGroupPeersRef = useRef<string[]>([]);

  const isGroupChat = chatItem?.type === 'group';
  const groupMembersKey = isGroupChat ? (chatItem?.members ?? []).join('|') : '';

  const persistGroupMembers = useCallback((members: string[]) => {
    const item = MOCK_CHATS.find((chat) => chat.id === chatId);
    if (item?.type === 'group') item.members = members;

    const created = loadCreatedGroups();
    if (created.some((group) => group.id === chatId)) {
      saveCreatedGroups(
        created.map((group) => (group.id === chatId ? { ...group, members } : group)),
      );
    }
  }, [chatId]);

  const groupManager = useMemo(() =>
    new GroupChatManager({
      groupId: chatId,
      localFingerprint,
      members: isGroupChat ? groupMembersKey.split('|').filter(Boolean) : [],
      sendToPeer: async (peer, payload) => {
        const toBot = Boolean(peer) && botGroupPeersRef.current.includes(peer);
        if (toBot) {
          let failure: unknown;
          try {
            const wire = wrapGroupPayload(payload);
            const delivered = p2pManager ? await p2pManager.sendMessage(peer, wire) : false;
            if (delivered) return;
          } catch (error) {
            failure = error;
          }
          throw failure instanceof Error
            ? failure
            : new Error(`Group frame not delivered to bot ${peer}`);
        } else if (sendEnvelope({ v: 1, kind: 'group', payload })) {
          return;
        }
        if (enqueueJoinPayload(payload)) return;
        await groupManagerRef.current?.handleIncoming(localFingerprint, payload);
      },
      onMessage: (sender, text) => {
        if (sender === localFingerprint) return;
        playSound('incoming');
        vibrate();
        setMessages((prev) => [
          ...prev,
          {
            id: 'm-' + Date.now(),
            senderId: 'other',
            text,
            time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            isRead: true,
          },
        ]);
      },
      onRoles: (_sender, roles) => {
        setGroupRoles((current) => mergeGroupRoles(chatId, current, roles));
      },
      onJoinRequest: (_sender, request) => {
        if (request.fingerprint === localFingerprint) return;
        setJoinRequests(upsertJoinRequest(chatId, request));
        const who = request.name || request.fingerprint;
        appendSystemMessage(t('chat.systemJoinRequested', { member: who }));
        triggerPinnedToast(t('chat.joinRequestReceived', { member: who }));
      },
      onJoinResponse: (_sender, response) => {
        if (response.fingerprint !== localFingerprint) return;
        if (response.approved) {
          updateMembership('member');
          setGroupRoles(setMemberRole(chatId, localFingerprint, 'member'));
          setJoinRequests(setJoinRequestStatus(chatId, localFingerprint, 'approved'));
          appendSystemMessage(t('chat.systemJoinApprovedMe'));
          triggerPinnedToast(t('chat.joinRequestApproved'));
          return;
        }
        updateMembership('rejected');
        setJoinRequests(setJoinRequestStatus(chatId, localFingerprint, 'rejected'));
        appendSystemMessage(t('chat.systemJoinRejectedMe'));
        triggerPinnedToast(t('chat.joinRequestDeclined'));
      },
      onError: (error) => {
        triggerPinnedToast(`${t('chat.groupMessageFailed')}: ${error.message}`);
      },
    }),
  [chatId, groupMembersKey, isGroupChat, localFingerprint, sendEnvelope, p2pManager, t]);

  groupManagerRef.current = groupManager;

  const updateMembership = useCallback((status: GroupMembership) => {
    setGroupMembership(chatId, status);
    setMembershipStatus(status);
  }, [chatId]);

  useEffect(() => {
    if (!isGroupChat) return;
    if (membershipStatus !== 'pending') return;
    if (joinRequestSentRef.current === chatId) return;
    joinRequestSentRef.current = chatId;
    setJoinRequests(upsertJoinRequest(chatId, { fingerprint: localFingerprint }));
    void groupManager.requestToJoin();
    appendSystemMessage(t('chat.joinRequestWaiting'));
    triggerPinnedToast(t('chat.joinRequestSent'));
  }, [chatId, isGroupChat, membershipStatus, roomPeerCount, groupManager, localFingerprint, t]);

  useEffect(() => {
    if (isGroupChat) return;
    const onJoinTraffic = (event: Event) => {
      const detail = (event as CustomEvent<{ groupId?: string }>).detail;
      if (detail?.groupId && detail.groupId !== chatId) return;
      setJoinRequests(loadJoinRequests(chatId));
      const membership = getGroupMembership(chatId);
      if (!membership) return;
      setMembershipStatus(membership);
      if (membership === 'member') {
        setGroupRoles(setMemberRole(chatId, localFingerprint, 'member'));
      }
    };
    window.addEventListener(JOIN_REQUESTS_CHANGED_EVENT, onJoinTraffic);
    return () => window.removeEventListener(JOIN_REQUESTS_CHANGED_EVENT, onJoinTraffic);
  }, [chatId, localFingerprint]);

  useEffect(() => {
    if (!isRoomChannelSupported()) return;
    const channel = new RoomDataChannel({
      room: `chat_${chatId}`,
      selfId: `${localFingerprint}:${crypto.randomUUID()}`,
      onMessage: (peerId, data) => {
        if (typeof data !== 'string') return;
        try {
          const envelope = JSON.parse(data);
          if (envelope?.v !== 1) return;
          if (envelope.kind === 'file') {
            void fileManagerRef.current?.handleIncoming(peerId, envelope.message);
          } else if (envelope.kind === 'group') {
            void groupManagerRef.current?.handleIncoming(peerId, envelope.payload);
          }
        } catch {
          /* malformed peer payload: ignore */
        }
      },
      onPeerCountChange: setRoomPeerCount,
    });
    roomChannelRef.current = channel;
    channel.start();
    return () => {
      channel.dispose();
      if (roomChannelRef.current === channel) roomChannelRef.current = null;
      setRoomPeerCount(0);
    };
  }, [chatId, localFingerprint]);

  useEffect(() => {
    const item = MOCK_CHATS.find((chat) => chat.id === chatId);
    setGroupMembers(item?.type === 'group' ? item.members ?? [] : []);
    setIsGroupMembersOpen(false);
    setGroupInvite(item?.type === 'group' ? getOrCreateGroupInvite(chatId) : null);
    setJoinRequests(item?.type === 'group' ? loadJoinRequests(chatId) : []);
    if (item?.type !== 'group') {
      setGroupRoles({});
      return;
    }
    const stored = loadGroupRoles(chatId);
    if (stored[localFingerprint]) {
      setGroupMembership(chatId, 'member');
      setMembershipStatus('member');
      setGroupRoles(stored);
      return;
    }
    setMembershipStatus(getGroupMembership(chatId));
    setGroupRoles(getGroupMembership(chatId) ? stored : ensureGroupRoles(chatId, localFingerprint));
  }, [chatId, localFingerprint]);

  const currentUserIsGroupAdmin = isGroupAdmin(groupRoles, localFingerprint);
  const pendingJoinRequests = joinRequests.filter((request) => request.status === 'pending');

  const handleAskToJoinAgain = useCallback(() => {
    updateMembership('pending');
    setJoinRequests(upsertJoinRequest(chatId, { fingerprint: localFingerprint }));
    joinRequestSentRef.current = null;
  }, [chatId, localFingerprint, updateMembership]);

  const handleCopyGroupInvite = useCallback(async () => {
    if (!groupInvite) return;
    try {
      await navigator.clipboard?.writeText(groupInvite.link);
      triggerPinnedToast(t('chat.inviteCopied'));
    } catch {
      triggerPinnedToast(t('chat.inviteCopyFailed'));
    }
  }, [groupInvite, t, triggerPinnedToast]);

  const handleRegenerateGroupInvite = useCallback(() => {
    if (!currentUserIsGroupAdmin) {
      triggerPinnedToast(t('chat.adminOnly'));
      return;
    }
    const token = regenerateGroupInviteToken(chatId);
    setGroupInvite({ token, link: buildGroupInviteLink(chatId, token) });
    triggerPinnedToast(t('chat.inviteRegenerated'));
  }, [chatId, currentUserIsGroupAdmin, t, triggerPinnedToast]);

  const handleAddGroupMember = useCallback(async () => {
    if (!currentUserIsGroupAdmin) {
      triggerPinnedToast(t('chat.adminOnly'));
      return;
    }
    const member = newMemberFingerprint.trim();
    if (!member || groupMembers.includes(member)) return;
    botGroupPeersRef.current = registerBotGroupPeer(
      chatId,
      member,
      botSession.listBots() ?? [],
    );
    await groupManager.addMember(member);
    const nextRoles = setMemberRole(chatId, member, 'member');
    setGroupRoles(nextRoles);
    void groupManager.broadcastRoles(nextRoles);
    appendSystemMessage(t('chat.systemMemberAdded', { member }));
    const members = groupManager.getMembers();
    setGroupMembers(members);
    persistGroupMembers(members);
    setNewMemberFingerprint('');
    triggerPinnedToast(t('chat.memberAdded'));
  }, [chatId, groupMembers, groupManager, currentUserIsGroupAdmin, newMemberFingerprint, persistGroupMembers, appendSystemMessage, t, triggerPinnedToast]);

  const handleApproveJoinRequest = useCallback(async (member: string) => {
    if (!currentUserIsGroupAdmin) {
      triggerPinnedToast(t('chat.adminOnly'));
      return;
    }
    botGroupPeersRef.current = registerBotGroupPeer(
      chatId,
      member,
      botSession.listBots() ?? [],
    );
    await groupManager.addMember(member);
    const nextRoles = setMemberRole(chatId, member, 'member');
    setGroupRoles(nextRoles);
    void groupManager.broadcastRoles(nextRoles);
    void groupManager.respondToJoin(member, true);
    setJoinRequests(setJoinRequestStatus(chatId, member, 'approved'));
    appendSystemMessage(t('chat.systemJoinApproved', { member }));
    const members = groupManager.getMembers();
    setGroupMembers(members);
    persistGroupMembers(members);
    triggerPinnedToast(t('chat.joinRequestApproved'));
  }, [chatId, groupMembers, groupManager, currentUserIsGroupAdmin, persistGroupMembers, appendSystemMessage, t, triggerPinnedToast]);

  const handleRejectJoinRequest = useCallback((member: string) => {
    if (!currentUserIsGroupAdmin) {
      triggerPinnedToast(t('chat.adminOnly'));
      return;
    }
    void groupManager.respondToJoin(member, false);
    setJoinRequests(setJoinRequestStatus(chatId, member, 'rejected'));
    appendSystemMessage(t('chat.systemJoinRejected', { member }));
  }, [chatId, groupManager, currentUserIsGroupAdmin, appendSystemMessage, t]);

  const handleRemoveGroupMember = useCallback(async (member: string) => {
    if (!currentUserIsGroupAdmin) {
      triggerPinnedToast(t('chat.adminOnly'));
      return;
    }
    botGroupPeersRef.current = unregisterBotGroupPeer(chatId, member);
    await groupManager.removeMember(member);
    const members = groupManager.getMembers();
    setGroupMembers(members);
    persistGroupMembers(members);
    const nextRoles = removeMemberRole(chatId, member);
    setGroupRoles(nextRoles);
    void groupManager.broadcastRoles(nextRoles);
    appendSystemMessage(t('chat.systemMemberRemoved', { member }));
  }, [chatId, groupMembers, groupManager, currentUserIsGroupAdmin, persistGroupMembers, appendSystemMessage, t]);

  const handleToggleGroupRole = useCallback((member: string) => {
    if (!currentUserIsGroupAdmin || member === localFingerprint) return;
    const currentRole = getMemberRole(groupRoles, member);
    const nextRole = currentRole === 'admin' ? 'member' : 'admin';
    if (nextRole === 'member' && Object.values(groupRoles).filter((role) => role === 'admin').length <= 1) {
      triggerPinnedToast(t('chat.lastAdmin'));
      return;
    }
    const nextRoles = setMemberRole(chatId, member, nextRole);
    setGroupRoles(nextRoles);
    void groupManager.broadcastRoles(nextRoles);
    appendSystemMessage(
      t(nextRole === 'admin' ? 'chat.systemMemberPromoted' : 'chat.systemMemberDemoted', { member }),
    );
    triggerPinnedToast(t(nextRole === 'admin' ? 'chat.memberPromoted' : 'chat.memberDemoted'));
  }, [chatId, groupRoles, localFingerprint, groupManager, currentUserIsGroupAdmin, appendSystemMessage, t, triggerPinnedToast]);

  return {
    isGroupMembersOpen,
    setIsGroupMembersOpen,
    groupMembers,
    newMemberFingerprint,
    setNewMemberFingerprint,
    groupInvite,
    groupRoles,
    joinRequests,
    membershipStatus,
    roomPeerCount,
    isGroupChat,
    groupMembersKey,
    currentUserIsGroupAdmin,
    pendingJoinRequests,
    handleAskToJoinAgain,
    handleCopyGroupInvite,
    handleRegenerateGroupInvite,
    handleAddGroupMember,
    handleApproveJoinRequest,
    handleRejectJoinRequest,
    handleRemoveGroupMember,
    handleToggleGroupRole,
  };
};