import { useState, useEffect, useCallback, useRef } from 'react';
import { P2PMediaCall, MediaCallMode, MediaCallStatus } from '../../../lib/p2p/mediaCall';
import { GroupCallManager, GroupCallStatus } from '../../../lib/p2p/groupCall';
import { P2PSignalingClient } from '../../../lib/p2p/signaling';
import { resolveSignalingUrl, resolveTurnServers } from '../../../lib/p2p/signalingConfig';
import { loadPrivacyPrefs } from '../../../lib/network/privacyMode';
import { identityPrivateKeys } from '../../../lib/crypto/identity';
import { bufferToBase64 } from '../../../lib/crypto/aes';
import type { TFunction } from 'i18next';

interface ChatMessage {
  id: string;
  senderId: string;
  text: string;
  time: string;
  isRead: boolean;
}

interface UseMediaCallProps {
  identity: any;
  peerFingerprint: string | null;
  isGroupChat: boolean;
  sharedCallSignaling: any;
  callSignalingRef: React.RefObject<any>;
  onEndVideoCall: (durationFormatted: string) => void;
  onEndGroupCall: (durationFormatted: string) => void;
  triggerPinnedToast: (text: string) => void;
  t: TFunction<'translation', undefined>;
  chatId: string;
  pendingIncomingCall: { callId: string; mode: MediaCallMode; from: string; chatId: string } | null;
  onPendingIncomingCallConsumed: () => void;
  isDemo: boolean;
  profile: { name: string } | null;
  groupMembers: string[];
  account: { displayName: string; avatar: string | undefined };
  setMessages: React.Dispatch<React.SetStateAction<ChatMessage[]>>;
}

export const useMediaCall = ({
  identity,
  peerFingerprint,
  isGroupChat,
  sharedCallSignaling,
  callSignalingRef,
  onEndVideoCall,
  onEndGroupCall,
  triggerPinnedToast,
  t,
  chatId,
  pendingIncomingCall,
  onPendingIncomingCallConsumed,
  isDemo,
  profile,
  groupMembers,
  account,
  setMessages,
}: UseMediaCallProps) => {
  const [isVideoCallOpen, setIsVideoCallOpen] = useState(false);
  const [isVideoCallMinimized, setIsVideoCallMinimized] = useState(false);
  const [callMode, setCallMode] = useState<MediaCallMode>('video');
  const [isCallMicOn, setIsCallMicOn] = useState(true);
  const [isCallCameraOn, setIsCallCameraOn] = useState(true);
  const [localCallStream, setLocalCallStream] = useState<MediaStream | null>(null);
  const [remoteCallStream, setRemoteCallStream] = useState<MediaStream | null>(null);
  const [callConnectionStatus, setCallConnectionStatus] = useState<'connecting' | 'connected' | 'failed' | undefined>(undefined);
  const mediaCallRef = useRef<P2PMediaCall | null>(null);
  const callInviteTimerRef = useRef<number | null>(null);
  const [incomingCall, setIncomingCall] = useState<{
    callId: string;
    mode: MediaCallMode;
    from: string;
  } | null>(null);
  const [outgoingCall, setOutgoingCall] = useState<{
    callId: string;
    mode: MediaCallMode;
    target: string;
  } | null>(null);
  const incomingCallRef = useRef(incomingCall);
  const outgoingCallRef = useRef(outgoingCall);

  const [isGroupCallOpen, setIsGroupCallOpen] = useState(false);
  const [groupCallManager, setGroupCallManager] = useState<GroupCallManager | null>(null);
  const [_groupCallStatus, setGroupCallStatus] = useState<GroupCallStatus>('idle');
  const groupCallManagerRef = useRef<GroupCallManager | null>(null);

  useEffect(() => {
    incomingCallRef.current = incomingCall;
  }, [incomingCall]);

  useEffect(() => {
    outgoingCallRef.current = outgoingCall;
  }, [outgoingCall]);

  const clearCallInviteTimer = useCallback(() => {
    if (callInviteTimerRef.current !== null) {
      window.clearTimeout(callInviteTimerRef.current);
      callInviteTimerRef.current = null;
    }
  }, []);

  const stopActiveMediaCall = useCallback(() => {
    mediaCallRef.current?.end();
    mediaCallRef.current = null;
    setLocalCallStream(null);
    setRemoteCallStream(null);
    setCallConnectionStatus(undefined);
  }, []);

  const beginMediaCall = useCallback(
    (mode: MediaCallMode, target: string, callId: string): boolean => {
      const localFingerprint = identity?.fingerprint;
      const signaling = callSignalingRef.current;
      if (!localFingerprint || !signaling) {
        setCallConnectionStatus('failed');
        triggerPinnedToast('Signaling server is not configured');
        return false;
      }

      const privacyPrefs = loadPrivacyPrefs();
      const turnServers =
        privacyPrefs.turnServers.length > 0 ? privacyPrefs.turnServers : resolveTurnServers();
      if (privacyPrefs.webrtcRelayOnly && turnServers.length === 0) {
        setCallConnectionStatus('failed');
        triggerPinnedToast('TURN is required for relay-only calls; configure it in Settings → Privacy');
        return false;
      }

      const call = new P2PMediaCall({
        localFingerprint,
        peerFingerprint: target,
        mode,
        signaling,
        icePolicy: privacyPrefs.webrtcRelayOnly ? 'relay-only' : 'direct',
        iceServers: turnServers.length > 0 ? turnServers : undefined,
      });
      mediaCallRef.current = call;
      outgoingCallRef.current = { callId, mode, target };
      setOutgoingCall({ callId, mode, target });
      setCallConnectionStatus('connecting');

      call.onLocalStream((stream) => setLocalCallStream(stream));
      call.onRemoteStream((stream) => setRemoteCallStream(stream));
      call.onStatus((status: MediaCallStatus) => {
        if (status === 'connecting' || status === 'connected' || status === 'failed') {
          setCallConnectionStatus(status);
        }
        if (status === 'connected') {
          triggerPinnedToast(`${mode === 'voice' ? 'Voice' : 'Video'} call connected`);
        }
      });
      call.onError(() => setCallConnectionStatus('failed'));

      void call.start();
      return true;
    },
    [identity?.fingerprint, triggerPinnedToast],
  );

  useEffect(() => {
    const localFingerprint = identity?.fingerprint;
    if (!localFingerprint || isGroupChat) return;

    const signalingUrl = resolveSignalingUrl();
    if (!signalingUrl && !sharedCallSignaling) return;

    const client = sharedCallSignaling ?? new P2PSignalingClient({
      url: signalingUrl,
      registerFingerprint: localFingerprint,
      signingPrivateKey: identity?.privateKeyRaw ? bufferToBase64(identityPrivateKeys(identity).ed25519Secret) : undefined,
      signingPublicKey: identity?.signingPublicKey,
    });
    callSignalingRef.current = client;

    const unsubscribe = client.onMessage((message: {
      type: string;
      payload?: Record<string, unknown>;
      senderFingerprint: string;
      targetFingerprint: string;
    }) => {
      if (message.targetFingerprint !== localFingerprint) return;
      if (!peerFingerprint || message.senderFingerprint !== peerFingerprint) return;

      const payload = (message.payload ?? {}) as {
        callId?: unknown;
        mode?: unknown;
      };
      const callId = typeof payload.callId === 'string' ? payload.callId : null;
      if (!callId) return;

      if (message.type === 'call_invite') {
        const mode = payload.mode === 'voice' || payload.mode === 'video' ? payload.mode : null;
        if (!mode) return;
        if (mediaCallRef.current || incomingCallRef.current || outgoingCallRef.current) {
          void client.sendSignal({
            type: 'call_decline',
            senderFingerprint: localFingerprint,
            targetFingerprint: message.senderFingerprint,
            payload: { callId },
          });
          return;
        }
        incomingCallRef.current = { callId, mode, from: message.senderFingerprint };
        setIncomingCall({ callId, mode, from: message.senderFingerprint });
        return;
      }

      if (message.type === 'call_accept') {
        if (outgoingCallRef.current?.callId !== callId) return;
        clearCallInviteTimer();
        const pending = outgoingCallRef.current;
        if (!beginMediaCall(pending.mode, pending.target, callId)) {
          void client.sendSignal({
            type: 'call_end',
            senderFingerprint: localFingerprint,
            targetFingerprint: pending.target,
            payload: { callId },
          });
          outgoingCallRef.current = null;
          setOutgoingCall(null);
          setIsVideoCallOpen(false);
        }
        return;
      }

      if (message.type === 'call_decline') {
        if (outgoingCallRef.current?.callId !== callId) return;
        clearCallInviteTimer();
        outgoingCallRef.current = null;
        setOutgoingCall(null);
        setIsVideoCallOpen(false);
        triggerPinnedToast('Call declined');
        return;
      }

      if (message.type === 'call_end') {
        if (incomingCallRef.current?.callId === callId) {
          incomingCallRef.current = null;
          setIncomingCall(null);
          triggerPinnedToast('Call ended');
          return;
        }
        if (outgoingCallRef.current?.callId !== callId) return;
        clearCallInviteTimer();
        stopActiveMediaCall();
        outgoingCallRef.current = null;
        setOutgoingCall(null);
        setIsVideoCallOpen(false);
        setIsVideoCallMinimized(false);
        triggerPinnedToast('Call ended');
      }
    });

    if (!sharedCallSignaling) void client.connect();
    return () => {
      unsubscribe();
      if (!sharedCallSignaling) client.close();
      if (callSignalingRef.current === client) callSignalingRef.current = null;
    };
  }, [
    beginMediaCall,
    clearCallInviteTimer,
    identity?.fingerprint,
    isGroupChat,
    peerFingerprint,
    stopActiveMediaCall,
    triggerPinnedToast,
  ]);

  useEffect(() => {
    if (!pendingIncomingCall || pendingIncomingCall.chatId !== chatId) return;
    if (mediaCallRef.current || incomingCallRef.current || outgoingCallRef.current) {
      return;
    }
    incomingCallRef.current = {
      callId: pendingIncomingCall.callId,
      mode: pendingIncomingCall.mode,
      from: pendingIncomingCall.from,
    };
    setIncomingCall({
      callId: pendingIncomingCall.callId,
      mode: pendingIncomingCall.mode,
      from: pendingIncomingCall.from,
    });
    onPendingIncomingCallConsumed?.();
  }, [pendingIncomingCall, chatId]);

  const handleStartCall = useCallback((mode: MediaCallMode) => {
    stopActiveMediaCall();
    clearCallInviteTimer();
    setCallMode(mode);
    setIsVideoCallOpen(false);
    setIsVideoCallMinimized(false);
    setIsCallMicOn(true);
    setIsCallCameraOn(mode === 'video');
    setCallConnectionStatus(undefined);

    const targetFingerprint = peerFingerprint;
    const localFingerprint = identity?.fingerprint;
    const signaling = callSignalingRef.current;
    const canUseRealMedia =
      Boolean(targetFingerprint && localFingerprint && signaling) &&
      isDemo === false &&
      typeof navigator !== 'undefined' &&
      Boolean(navigator.mediaDevices?.getUserMedia);

    if (!canUseRealMedia || !targetFingerprint || !localFingerprint || !signaling) {
      triggerPinnedToast(
        isDemo === false && !signaling
          ? 'Signaling server is not configured'
          : 'A real peer with a verified key is required for calls',
      );
      setCallConnectionStatus('failed');
      setIsVideoCallOpen(true);
      return;
    }

    const callId =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `call_${Date.now()}_${Math.random().toString(36).slice(2)}`;

    outgoingCallRef.current = { callId, mode, target: targetFingerprint };
    setOutgoingCall({ callId, mode, target: targetFingerprint });
    setCallMode(mode);
    setIsVideoCallOpen(true);
    setCallConnectionStatus('connecting');
    triggerPinnedToast(`Calling ${profile?.name || 'Unknown'}...`);

    void signaling.sendSignal({
      type: 'call_invite',
      senderFingerprint: localFingerprint,
      targetFingerprint,
      payload: { callId, mode },
    });

    callInviteTimerRef.current = window.setTimeout(() => {
      callInviteTimerRef.current = null;
      if (outgoingCallRef.current?.callId !== callId) return;
      void signaling.sendSignal({
        type: 'call_end',
        senderFingerprint: localFingerprint,
        targetFingerprint,
        payload: { callId },
      });
      outgoingCallRef.current = null;
      setOutgoingCall(null);
      setIsVideoCallOpen(false);
      setCallConnectionStatus('failed');
      triggerPinnedToast(`${profile?.name || 'Unknown'} is unavailable`);
    }, 30_000);
  }, [identity?.fingerprint, peerFingerprint, isDemo, profile, callSignalingRef, stopActiveMediaCall, clearCallInviteTimer, triggerPinnedToast]);

  const handleStartGroupCall = useCallback((mode: MediaCallMode) => {
    if (!isGroupChat || !groupMembers.length) return;

    const participantFingerprints = [identity?.fingerprint, ...groupMembers].filter(Boolean) as string[];

    if (participantFingerprints.length < 2) {
      triggerPinnedToast('Need at least 2 participants for a group call');
      return;
    }

    stopActiveMediaCall();
    clearCallInviteTimer();

    const manager = new GroupCallManager({
      localFingerprint: identity?.fingerprint || '',
      localName: account.displayName,
      localAvatar: account.avatar,
      hostFingerprint: identity?.fingerprint || '',
      mode,
      signalingUrl: resolveSignalingUrl(),
      signaling: callSignalingRef.current ?? undefined,
      icePolicy: loadPrivacyPrefs().webrtcRelayOnly ? 'relay-only' : 'direct',
      autoScaling: true,
      onStatusChange: (status) => setGroupCallStatus(status),
      onParticipantsChange: () => {},
      onLocalStream: (stream) => setLocalCallStream(stream),
      onLocalScreenStream: (_stream) => {},
      onError: (err) => triggerPinnedToast(`Group call error: ${err.message}`),
    });

    groupCallManagerRef.current = manager;
    setGroupCallManager(manager);

    manager.start(participantFingerprints).catch((err) => {
      triggerPinnedToast(`Failed to start group call: ${err.message}`);
      setGroupCallManager(null);
      groupCallManagerRef.current = null;
    });

    setCallMode(mode);
    setIsGroupCallOpen(true);
    triggerPinnedToast(`Starting group ${mode} call...`);
  }, [isGroupChat, groupMembers, identity?.fingerprint, account, callSignalingRef, stopActiveMediaCall, clearCallInviteTimer, triggerPinnedToast]);

  const handleAcceptIncomingCall = useCallback(() => {
    const incoming = incomingCall;
    const localFingerprint = identity?.fingerprint;
    const signaling = callSignalingRef.current;
    if (!incoming || !localFingerprint || !signaling) return;

    incomingCallRef.current = null;
    setIncomingCall(null);
    setCallMode(incoming.mode);
    setIsVideoCallOpen(true);
    setIsVideoCallMinimized(false);
    setIsCallMicOn(true);
    setIsCallCameraOn(incoming.mode === 'video');

    void signaling.sendSignal({
      type: 'call_accept',
      senderFingerprint: localFingerprint,
      targetFingerprint: incoming.from,
      payload: { callId: incoming.callId },
    });
    if (!beginMediaCall(incoming.mode, incoming.from, incoming.callId)) {
      void signaling.sendSignal({
        type: 'call_end',
        senderFingerprint: localFingerprint,
        targetFingerprint: incoming.from,
        payload: { callId: incoming.callId },
      });
      setIsVideoCallOpen(false);
    }
  }, [incomingCall, identity?.fingerprint, callSignalingRef, beginMediaCall]);

  const handleEndVideoCall = useCallback((durationFormatted: string) => {
    const mode = callMode;
    const pendingCall = outgoingCallRef.current ?? outgoingCall;
    const callId = pendingCall?.callId;
    const target = pendingCall?.target;
    const localFingerprint = identity?.fingerprint;
    if (callId && target && localFingerprint) {
      void callSignalingRef.current?.sendSignal({
        type: 'call_end',
        senderFingerprint: localFingerprint,
        targetFingerprint: target,
        payload: { callId },
      });
    }
    clearCallInviteTimer();
    outgoingCallRef.current = null;
    setOutgoingCall(null);
    stopActiveMediaCall();
    setIsVideoCallOpen(false);
    setIsVideoCallMinimized(false);
    triggerPinnedToast(`${mode === 'voice' ? 'Voice' : 'Video'} call ended • ${durationFormatted}`);

    const callRecordMsg: ChatMessage = {
      id: 'call-' + Date.now(),
      senderId: 'me',
      text: `${mode === 'voice' ? '📞 Voice' : '📹 Video'} call with ${profile?.name?.split(' ')[0] || 'Unknown'} • Duration: ${durationFormatted}`,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      isRead: true,
    };
    setMessages((prev) => [...prev, callRecordMsg]);
  }, [callMode, callSignalingRef, identity?.fingerprint, profile, stopActiveMediaCall, clearCallInviteTimer, triggerPinnedToast]);

  const handleEndGroupCall = useCallback((durationFormatted: string) => {
    const mode = callMode;
    groupCallManagerRef.current?.end();
    groupCallManagerRef.current = null;
    setGroupCallManager(null);
    setIsGroupCallOpen(false);
    triggerPinnedToast(`Group ${mode === 'voice' ? 'voice' : 'video'} call ended • ${durationFormatted}`);

    const callRecordMsg: ChatMessage = {
      id: 'call-' + Date.now(),
      senderId: 'me',
      text: `📹 Group ${mode === 'voice' ? 'voice' : 'video'} call with ${groupMembers.length + 1} participant${groupMembers.length !== 0 ? 's' : ''} • Duration: ${durationFormatted}`,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      isRead: true,
    };
    setMessages((prev) => [...prev, callRecordMsg]);
  }, [callMode, groupMembers, callSignalingRef, triggerPinnedToast]);

  const handleDeclineIncomingGroupCall = useCallback(() => {
    const incoming = incomingCall;
    const localFingerprint = identity?.fingerprint;
    const signaling = callSignalingRef.current;
    if (incoming && localFingerprint && signaling) {
      void signaling.sendSignal({
        type: 'call_decline',
        senderFingerprint: localFingerprint,
        targetFingerprint: incoming.from,
        payload: { callId: incoming.callId },
      });
    }
    incomingCallRef.current = null;
    setIncomingCall(null);

    const callRecordMsg: ChatMessage = {
      id: 'call-' + Date.now(),
      senderId: 'me',
      text: `📞 Missed ${incoming?.mode === 'video' ? 'video' : 'voice'} call from ${profile?.name?.split(' ')[0] || 'Unknown'}`,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      isRead: true,
    };
    setMessages((prev) => [...prev, callRecordMsg]);
  }, [incomingCall, identity?.fingerprint, callSignalingRef, profile]);

  useEffect(() => {
    return () => {
      mediaCallRef.current?.end();
      mediaCallRef.current = null;
      if (callInviteTimerRef.current !== null) {
        window.clearTimeout(callInviteTimerRef.current);
        callInviteTimerRef.current = null;
      }
      incomingCallRef.current = null;
      outgoingCallRef.current = null;
      setIncomingCall(null);
      setOutgoingCall(null);
      setIsVideoCallOpen(false);
    };
  }, [chatId]);

  return {
    isVideoCallOpen,
    setIsVideoCallOpen,
    isVideoCallMinimized,
    setIsVideoCallMinimized,
    callMode,
    setCallMode,
    isCallMicOn,
    setIsCallMicOn,
    isCallCameraOn,
    setIsCallCameraOn,
    localCallStream,
    setLocalCallStream,
    remoteCallStream,
    setRemoteCallStream,
    callConnectionStatus,
    setCallConnectionStatus,
    incomingCall,
    outgoingCall,
    isGroupCallOpen,
    groupCallManager,
    groupCallStatus: _groupCallStatus,
    setGroupCallStatus,
    handleStartCall,
    handleStartGroupCall,
    handleAcceptIncomingCall,
    handleEndVideoCall,
    handleEndGroupCall,
    handleDeclineIncomingGroupCall,
    clearCallInviteTimer,
    stopActiveMediaCall,
    beginMediaCall,
  };
};