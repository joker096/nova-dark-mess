import { P2PSignalingClient, SignalingMessage } from './signaling';
import { P2PMessengerChannel } from './webrtc';
import { DhtNode, ScalingManager, SfuClient, createDhtNode } from './dht';

export type MediaCallMode = 'voice' | 'video';

export type GroupCallStatus =
  | 'idle'
  | 'requesting-media'
  | 'connecting'
  | 'connected'
  | 'failed'
  | 'ended';

/** Transport mode for the group call */
export type GroupCallTransportMode = 'mesh' | 'relay' | 'sfu';

export interface GroupCallRecordingState {
  isRecording: boolean;
  /** Timestamp when recording started. */
  startedAt?: number;
  /** Fingerprint of the participant who started the recording. */
  startedBy?: string;
}

export interface GroupCallParticipant {
  fingerprint: string;
  name: string;
  avatar?: string;
  isLocal: boolean;
  isMuted: boolean;
  isCameraOff: boolean;
  isScreenSharing: boolean;
  /** Hand is raised (request to speak). */
  isHandRaised: boolean;
  /** Timestamp when the hand was raised. */
  handRaisedAt?: number;
  stream?: MediaStream;
  screenStream?: MediaStream;
  connectionStatus: 'connecting' | 'connected' | 'failed' | 'disconnected';
  /** Transport mode for this participant's connection */
  transportMode?: GroupCallTransportMode;
  /** Role in the call. Only the host can moderate. */
  role: 'host' | 'member';
}

export interface GroupCallOptions {
  localFingerprint: string;
  localName: string;
  localAvatar?: string;
  /** Fingerprint of the call host (the only peer allowed to moderate). */
  hostFingerprint: string;
  mode: MediaCallMode;
  signalingUrl?: string;
  signaling?: P2PSignalingClient;
  iceServers?: RTCIceServer[];
  icePolicy?: 'direct' | 'relay-only';
  /** Maximum participants for mesh mode (default: 8) */
  meshMaxSize?: number;
  /** Minimum participants for relay mode (default: 9) */
  relayMinSize?: number;
  /** Minimum participants for SFU mode (default: 20) */
  sfuMinSize?: number;
  /** DHT bootstrap nodes for relay/SFU discovery */
  dhtBootstrapNodes?: Array<{ id: string; address: string; publicKey: string; isRelay: boolean }>;
  /** Enable automatic transport mode switching based on participant count */
  autoScaling?: boolean;
  /** Called when transport mode changes */
  onTransportModeChange?: (mode: GroupCallTransportMode) => void;
  /** Called when a participant joins/updates/leaves */
  onParticipantsChange?: (participants: Map<string, GroupCallParticipant>) => void;
  /** Called when call status changes */
  onStatusChange?: (status: GroupCallStatus) => void;
  /** Called when local stream is ready */
  onLocalStream?: (stream: MediaStream) => void;
  /** Called when screen share stream is ready */
  onLocalScreenStream?: (stream: MediaStream) => void;
  /** Called when error occurs */
  onError?: (error: Error) => void;
  /** Called when a participant raises or lowers their hand. */
  onHandChange?: (fingerprint: string, raised: boolean) => void;
  /** Host-only: mute a remote participant's microphone. */
  onMuteParticipant?: (fingerprint: string) => void;
  /** Host-only: remove a participant from the call. */
  onKickParticipant?: (fingerprint: string) => void;
  /** Called when the call recording state changes. */
  onRecordingChange?: (state: GroupCallRecordingState) => void;
}

type ParticipantMap = Map<string, GroupCallParticipant>;
type PeerConnectionMap = Map<string, RTCPeerConnection>;
type SignalingMap = Map<string, P2PMessengerChannel>;

/**
 * Mesh-based group video call. Each participant connects to every other participant.
 * Suitable for small groups (up to ~8-10 participants).
 * For larger groups, an SFU (Selective Forwarding Unit) would be needed.
 */
export class GroupCallManager {
  private readonly options: GroupCallOptions;
  private signaling: P2PSignalingClient | null = null;
  private ownsSignaling = false;
  private participants: ParticipantMap = new Map();
  private peerConnections: PeerConnectionMap = new Map();
  private channels: SignalingMap = new Map();
  private localStream: MediaStream | null = null;
  private localScreenStream: MediaStream | null = null;
  private status: GroupCallStatus = 'idle';
  private isScreenSharing = false;
  private isRecording = false;
  private recordingStartedAt: number | null = null;
  private recordingStartedBy: string | null = null;
  private mediaRecorder: MediaRecorder | null = null;
  private recordingChunks: BlobPart[] = [];
  private recordingAudioContext: AudioContext | null = null;
  private recordingDestination: MediaStreamAudioDestinationNode | null = null;
  private recordingStream: MediaStream | null = null;
  private recordingSources = new Map<string, MediaStreamAudioSourceNode[]>();
  private pendingInvites: Map<string, { offer: RTCSessionDescriptionInit; timestamp: number }> = new Map();
  private inviteTimeout = 30000;
  private readonly statusListeners = new Set<(status: GroupCallStatus) => void>();
  private readonly participantsListeners = new Set<
    (participants: Map<string, GroupCallParticipant>) => void
  >();
  private readonly handChangeListeners = new Set<(fingerprint: string, raised: boolean) => void>();
  private readonly muteParticipantListeners = new Set<(fingerprint: string) => void>();
  private readonly kickParticipantListeners = new Set<(fingerprint: string) => void>();
  private readonly localStreamListeners = new Set<(stream: MediaStream) => void>();
  private readonly localScreenStreamListeners = new Set<(stream: MediaStream) => void>();
  private readonly recordingListeners = new Set<(state: GroupCallRecordingState) => void>();

  // Scaling infrastructure
  private dhtNode: Awaited<ReturnType<typeof createDhtNode>> | null = null;
  private scalingManager: ScalingManager | null = null;
  private sfuClient: SfuClient | null = null;
  private currentTransportMode: GroupCallTransportMode = 'mesh';

  constructor(options: GroupCallOptions) {
    this.options = options;
    this.initializeLocalParticipant();
    this.initializeScaling();

    // Forward constructor callbacks to the public listener sets so both
    // styles (options callbacks and .onX subscriptions) work.
    this.options.onHandChange &&
      this.handChangeListeners.add(this.options.onHandChange);
    this.options.onMuteParticipant &&
      this.muteParticipantListeners.add(this.options.onMuteParticipant);
    this.options.onKickParticipant &&
      this.kickParticipantListeners.add(this.options.onKickParticipant);
    this.options.onRecordingChange &&
      this.recordingListeners.add(this.options.onRecordingChange);
  }

  private async initializeScaling(): Promise<void> {
    if (!this.options.autoScaling) return;

    const meshMaxSize = this.options.meshMaxSize ?? 8;
    const relayMinSize = this.options.relayMinSize ?? 9;
    const sfuMinSize = this.options.sfuMinSize ?? 20;

    // Initialize DHT node
    const bootstrapNodes = (this.options.dhtBootstrapNodes ?? []).map(n => ({
      id: n.id,
      address: n.address,
      publicKey: n.publicKey,
      lastSeen: Date.now(),
      latency: 0,
      reliability: 1.0,
      isRelay: n.isRelay,
      ...(n.isRelay ? { relayCapacity: 100 } : {}),
      tags: n.isRelay ? ['relay'] : [],
      status: 'active' as const,
    }));

    this.dhtNode = await createDhtNode(bootstrapNodes, true);

    // Initialize scaling manager
    this.scalingManager = new ScalingManager({
      meshMaxSize: this.options.meshMaxSize ?? 8,
      relayMinSize: this.options.relayMinSize ?? 9,
      sfuMinSize: this.options.sfuMinSize ?? 20,
      dhtNode: this.dhtNode,
    });

    // Listen for mode changes
    this.scalingManager.onModeChange(async (mode) => {
      this.currentTransportMode = mode;
      this.options.onTransportModeChange?.(mode);
      await this.handleTransportModeChange(mode);
    });
  }

  /** Evaluate and apply the appropriate transport mode based on participant count */
  private async evaluateScaling(): Promise<void> {
    if (!this.scalingManager) return;

    const participantCount = this.participants.size;
    await this.scalingManager.evaluateMode(participantCount);
  }

  /** Handle transport mode change */
  private async handleTransportModeChange(mode: GroupCallTransportMode): Promise<void> {
    console.log('[GroupCall] Transport mode changed to:', mode);

    // Update all participants with new transport mode
    for (const [fingerprint, participant] of this.participants) {
      if (fingerprint !== this.options.localFingerprint) {
        this.updateParticipant(fingerprint, { transportMode: mode });
      }
    }

    // Handle mode-specific setup
    switch (mode) {
      case 'mesh':
        // Already using mesh - direct P2P connections
        break;
      case 'relay':
        await this.setupRelayMode();
        break;
      case 'sfu':
        await this.setupSfuMode();
        break;
    }
  }

  /** Setup relay mode - use DHT relays for message forwarding */
  private async setupRelayMode(): Promise<void> {
    if (!this.dhtNode) return;

    console.log('[GroupCall] Setting up relay mode');

    // For each participant, establish relay connection through DHT
    for (const [fingerprint, participant] of this.participants) {
      if (fingerprint === this.options.localFingerprint) continue;
      
      try {
        const session = await this.dhtNode!.requestRelay(fingerprint);
        if (session) {
          this.updateParticipant(fingerprint, { 
            transportMode: 'relay',
            connectionStatus: 'connected'
          });
        }
      } catch (error) {
        console.error('[GroupCall] Failed to establish relay for', fingerprint, error);
        this.updateParticipant(fingerprint, { connectionStatus: 'failed' });
      }
    }
  }

  /** Setup SFU mode - connect to SFU for group calls */
  private async setupSfuMode(): Promise<void> {
    if (!this.dhtNode || !this.localStream) return;

    console.log('[GroupCall] Setting up SFU mode');

    // Initialize SFU client
    const sfuClient = new SfuClient({
      dhtNode: this.dhtNode!,
      maxParticipants: this.options.sfuMinSize ?? 20,
      videoCodec: 'VP8',
      audioCodec: 'opus',
    });

    this.sfuClient = sfuClient;

    // Generate a room ID based on call participants
    const roomId = `call_${this.options.localFingerprint}_${Date.now()}`;

    try {
      await sfuClient.join(roomId, this.localStream!);
      
      // Update all participants to SFU mode
      for (const [fingerprint, participant] of this.participants) {
        if (fingerprint !== this.options.localFingerprint) {
          this.updateParticipant(fingerprint, { 
            transportMode: 'sfu',
            connectionStatus: 'connected'
          });
        }
      }
    } catch (error) {
      console.error('[GroupCall] Failed to join SFU:', error);
      // Fallback to relay mode
      await this.handleTransportModeChange('relay');
    }
  }

  /** Handle incoming scaling mode change from signaling */
  private async handleScalingModeChange(peerFingerprint: string, mode: GroupCallTransportMode): Promise<void> {
    this.updateParticipant(peerFingerprint, { transportMode: mode });
  }

  private initializeLocalParticipant(): void {
    this.participants.set(this.options.localFingerprint, {
      fingerprint: this.options.localFingerprint,
      name: this.options.localName,
      avatar: this.options.localAvatar,
      isLocal: true,
      isMuted: false,
      isCameraOff: this.options.mode === 'voice',
      isHandRaised: false,
      isScreenSharing: false,
      connectionStatus: 'connected',
      role: this.options.localFingerprint === this.options.hostFingerprint ? 'host' : 'member',
    });
  }

  private setStatus(status: GroupCallStatus): void {
    if (this.status === status) return;
    this.status = status;
    this.options.onStatusChange?.(status);
    this.statusListeners.forEach((listener) => listener(status));
  }

  private emitParticipantsChange(): void {
    const snapshot = new Map(this.participants);
    this.options.onParticipantsChange?.(snapshot);
    this.participantsListeners.forEach((listener) => listener(new Map(this.participants)));
  }

  private getOrCreateParticipant(fingerprint: string, name: string, avatar?: string): GroupCallParticipant {
    let participant = this.participants.get(fingerprint);
    if (!participant) {
      participant = {
        fingerprint,
        name,
        avatar,
        isLocal: false,
        isMuted: false,
        isCameraOff: true,
        isHandRaised: false,
        isScreenSharing: false,
        connectionStatus: 'connecting',
        role: 'member',
      };
      this.participants.set(fingerprint, participant);
      // Evaluate scaling when new participant joins
      this.evaluateScaling();
    }
    return participant;
  }

  private updateParticipant(fingerprint: string, updates: Partial<GroupCallParticipant>): void {
    const participant = this.participants.get(fingerprint);
    if (participant) {
      Object.assign(participant, updates);
      this.emitParticipantsChange();
    }
  }

  private removeParticipant(fingerprint: string): void {
    this.disconnectRecordingSourcesFor(fingerprint);
    this.participants.delete(fingerprint);
    this.closePeerConnection(fingerprint);
    this.emitParticipantsChange();
    // Evaluate scaling when participant leaves
    this.evaluateScaling();
  }

  private ensureSignaling(): P2PSignalingClient {
    if (!this.signaling) {
      this.signaling = this.options.signaling ?? new P2PSignalingClient({ url: this.options.signalingUrl });
      this.ownsSignaling = !this.options.signaling;
      this.setupSignalingListener();
    }
    return this.signaling;
  }

  private setupSignalingListener(): void {
    if (!this.signaling) return;
    this.signaling.onMessage((msg) => this.handleSignalingMessage(msg));
  }

  private getOrCreateChannel(peerFingerprint: string): P2PMessengerChannel {
    let channel = this.channels.get(peerFingerprint);
    if (!channel) {
      const signaling = this.ensureSignaling();
      channel = new P2PMessengerChannel(
        this.options.localFingerprint,
        peerFingerprint,
        signaling,
        { iceServers: this.options.iceServers, icePolicy: this.options.icePolicy }
      );
      channel.onStateChange((state) => this.handleChannelState(peerFingerprint, state));
      channel.onRemoteStream((stream) => this.handleRemoteStream(peerFingerprint, stream));
      this.channels.set(peerFingerprint, channel);
    }
    return channel;
  }

  /**
   * Attach the local camera/mic to a peer connection, swapping in the screen
   * track when a broadcast is active. Used for both initial offers and late
   * joiners so everybody sees the same active presentation.
   */
  private async attachLocalMediaToChannel(channel: P2PMessengerChannel): Promise<void> {
    if (this.localStream) {
      channel.attachLocalStream(this.localStream);
    }

    if (!this.isScreenSharing || !this.localScreenStream) return;

    const pc = (channel as any).pc as RTCPeerConnection | null;
    const videoTrack = this.localScreenStream.getVideoTracks()[0];
    if (!pc || !videoTrack) return;

    const sender = pc.getSenders().find((s: RTCRtpSender) => s.track?.kind === 'video');
    if (sender) {
      await sender.replaceTrack(videoTrack);
    } else {
      pc.addTrack(videoTrack, this.localScreenStream);
    }
  }

  private getOrCreatePeerConnection(peerFingerprint: string): RTCPeerConnection {
    const _channel = this.getOrCreateChannel(peerFingerprint);
    // Access the internal peer connection - we'll need to add a getter or use the channel's methods
    // For now, the channel manages the peer connection internally
    return null as any; // Channel handles PC internally
  }

  private handleChannelState(peerFingerprint: string, state: { status: string; isDirectP2P: boolean }): void {
    const participant = this.participants.get(peerFingerprint);
    if (!participant) return;

    const newStatus = state.status === 'connected' ? 'connected' :
                      state.status === 'failed' ? 'failed' : 'connecting';
    this.updateParticipant(peerFingerprint, { connectionStatus: newStatus });

    if (state.status === 'connected' && (this.localStream || this.localScreenStream)) {
      const channel = this.channels.get(peerFingerprint);
      if (channel) {
        void this.attachLocalMediaToChannel(channel);
      }
    }
  }

  private handleRemoteStream(peerFingerprint: string, stream: MediaStream): void {
    const participant = this.participants.get(peerFingerprint);
    if (!participant) return;

    // Check if this is a screen share stream (has video track with specific label)
    const videoTracks = stream.getVideoTracks();
    const isScreenShare = videoTracks.some(t => t.label.toLowerCase().includes('screen') || t.label.toLowerCase().includes('display'));

    if (isScreenShare) {
      participant.screenStream = stream;
      participant.isScreenSharing = true;
    } else {
      participant.stream = stream;
      participant.isCameraOff = false;
    }
    if (this.isRecording) {
      this.connectRecordingSourcesFor(peerFingerprint);
    }
    this.emitParticipantsChange();
  }

  private async handleSignalingMessage(msg: SignalingMessage): Promise<void> {
    if (msg.targetFingerprint !== this.options.localFingerprint) return;

    const peerFingerprint = msg.senderFingerprint;
    const _channel = this.getOrCreateChannel(peerFingerprint);

    try {
        if (msg.type === 'group-call-invite') {
        // Someone is inviting us to a group call
        const payload = msg.payload as {
          callId: string;
          mode: MediaCallMode;
          transportMode?: GroupCallTransportMode;
          hostFingerprint?: string;
          participants: Array<{ fingerprint: string; name: string; avatar?: string; role?: 'host' | 'member' }>;
        };

        // Update transport mode if provided
        if (payload.transportMode) {
          this.currentTransportMode = payload.transportMode;
        }
        if (payload.hostFingerprint) {
          // Cast is safe: options is mutable during setup
          (this.options as GroupCallOptions).hostFingerprint = payload.hostFingerprint;
        }

        if (this.status === 'idle') {
          this.setStatus('connecting');
          // Add all participants
          for (const p of payload.participants) {
            if (p.fingerprint !== this.options.localFingerprint) {
              this.getOrCreateParticipant(p.fingerprint, p.name, p.avatar);
              if (p.role) {
                const participant = this.participants.get(p.fingerprint);
                if (participant) participant.role = p.role;
              }
            }
          }
          // Set local role based on host fingerprint
          const local = this.participants.get(this.options.localFingerprint);
          if (local) {
            local.role =
              this.options.localFingerprint === this.options.hostFingerprint ? 'host' : 'member';
          }
          this.emitParticipantsChange();
        }

        // Accept the invite by sending our offer to the inviter
        await this.sendOfferToPeer(peerFingerprint);
      } else if (msg.type === 'group-call-offer') {
        // Peer sent us an offer
        await this.handleOffer(peerFingerprint, msg.payload as RTCSessionDescriptionInit);
      } else if (msg.type === 'group-call-answer') {
        // Peer answered our offer
        await this.handleAnswer(peerFingerprint, msg.payload as RTCSessionDescriptionInit);
      } else if (msg.type === 'group-call-candidate') {
        // ICE candidate
        await this.handleCandidate(peerFingerprint, msg.payload as RTCIceCandidateInit);
      } else if (msg.type === 'group-call-leave') {
        // Peer left the call
        this.removeParticipant(peerFingerprint);
      } else if (msg.type === 'group-call-end') {
        // Call ended by host
        this.end();
      } else if (msg.type === 'group-call-hand') {
        const payload = msg.payload as { raised: boolean; handRaisedAt?: number };
        this.updateParticipant(peerFingerprint, {
          isHandRaised: !!payload.raised,
          handRaisedAt: payload.handRaisedAt,
        });
        this.options.onHandChange?.(peerFingerprint, !!payload.raised);
      } else if (msg.type === 'group-call-mute') {
        // Host asked us to mute
        const isHost = msg.senderFingerprint === this.options.hostFingerprint;
        if (isHost) {
          this.setMicrophoneEnabled(false);
        }
      } else if (msg.type === 'group-call-kick') {
        // Host kicked us
        const isHost = msg.senderFingerprint === this.options.hostFingerprint;
        if (isHost) {
          this.end();
        }
      } else if (msg.type === 'group-call-hands-lowered') {
        const isHost = msg.senderFingerprint === this.options.hostFingerprint;
        if (isHost) {
          const participant = this.participants.get(this.options.localFingerprint);
          if (participant?.isHandRaised) {
            participant.isHandRaised = false;
            participant.handRaisedAt = undefined;
            this.emitParticipantsChange();
            this.options.onHandChange?.(this.options.localFingerprint, false);
          }
        }
      } else if (msg.type === 'group-call-recording-started') {
        // Host started recording; show the indicator for everyone else.
        const isHost = msg.senderFingerprint === this.options.hostFingerprint;
        if (isHost && !this.isRecording) {
          const payload = msg.payload as { startedAt?: number; startedBy?: string };
          this.applyRecordingState(
            true,
            payload.startedAt ?? Date.now(),
            payload.startedBy ?? msg.senderFingerprint,
          );
        }
      } else if (msg.type === 'group-call-recording-stopped') {
        const isHost = msg.senderFingerprint === this.options.hostFingerprint;
        if (isHost && this.isRecording && !this.mediaRecorder) {
          this.applyRecordingState(false);
        }
      } else if (msg.type === 'group-call-screen-share') {
        const payload = msg.payload as { sharing?: boolean };
        const participant = this.participants.get(peerFingerprint);
        if (participant) {
          participant.isScreenSharing = !!payload.sharing;
          this.emitParticipantsChange();
        }
      }
    } catch (error) {
      console.error('[GroupCall] Signaling error:', error);
      this.updateParticipant(peerFingerprint, { connectionStatus: 'failed' });
    }
  }

  private async handleOffer(peerFingerprint: string, offer: RTCSessionDescriptionInit): Promise<void> {
    const channel = this.getOrCreateChannel(peerFingerprint);
    const pc = (channel as any).pc; // Access internal PC - we need to expose this
    if (!pc) return;

    await this.attachLocalMediaToChannel(channel);
    await pc.setRemoteDescription(offer);
    const answer = await pc.createAnswer();
    await pc.setLocalDescription(answer);

    await this.sendSignaling(peerFingerprint, 'group-call-answer', answer);
  }

  private async handleAnswer(peerFingerprint: string, answer: RTCSessionDescriptionInit): Promise<void> {
    const channel = this.channels.get(peerFingerprint);
    const pc = channel ? (channel as any).pc : null;
    if (!pc) return;

    await pc.setRemoteDescription(answer);
  }

  private async handleCandidate(peerFingerprint: string, candidate: RTCIceCandidateInit): Promise<void> {
    const channel = this.channels.get(peerFingerprint);
    const pc = channel ? (channel as any).pc : null;
    if (!pc) return;

    try {
      await pc.addIceCandidate(candidate);
    } catch {
      // Ignore candidate errors
    }
  }

  private async sendOfferToPeer(peerFingerprint: string): Promise<void> {
    const channel = this.getOrCreateChannel(peerFingerprint);
    const pc = (channel as any).pc;
    if (!pc) return;

    // Attach local stream (and the active screen track) if we have one
    await this.attachLocalMediaToChannel(channel);

    const offer = await pc.createOffer();
    await pc.setLocalDescription(offer);

    await this.sendSignaling(peerFingerprint, 'group-call-offer', offer);
  }

  private async sendSignaling(targetFingerprint: string, type: string, payload: any): Promise<void> {
    const signaling = this.ensureSignaling();
    await signaling.sendSignal({
      type: type as any,
      senderFingerprint: this.options.localFingerprint,
      targetFingerprint,
      payload,
    });
  }

  private async sendSignalingToAll(type: string, payload: any): Promise<void> {
    const signaling = this.ensureSignaling();
    for (const fingerprint of this.participants.keys()) {
      if (fingerprint === this.options.localFingerprint) continue;
      await signaling.sendSignal({
        type: type as any,
        senderFingerprint: this.options.localFingerprint,
        targetFingerprint: fingerprint,
        payload,
      });
    }
  }

  private closePeerConnection(peerFingerprint: string): void {
    const channel = this.channels.get(peerFingerprint);
    if (channel) {
      channel.close();
      this.channels.delete(peerFingerprint);
    }
  }

  /** Start the group call as host - invite participants */
  public async start(participantFingerprints: string[]): Promise<void> {
    if (this.status !== 'idle') return;

    this.setStatus('requesting-media');

    // Get local media
    try {
      const stream = await navigator.mediaDevices.getUserMedia(this.buildConstraints());
      this.localStream = stream;
      this.options.onLocalStream?.(stream);
      this.localStreamListeners.forEach((listener) => listener(stream));

      // Update local participant
      this.updateParticipant(this.options.localFingerprint, {
        stream,
        isCameraOff: this.options.mode === 'voice',
      });
    } catch (err) {
      const error = err instanceof Error ? err : new Error(String(err));
      this.setStatus('failed');
      this.options.onError?.(error);
      return;
    }

    this.setStatus('connecting');

    // Initialize signaling
    this.ensureSignaling();
    await this.signaling?.connect();

    // Add all participants locally first
    for (const fingerprint of participantFingerprints.filter(f => f !== this.options.localFingerprint)) {
      this.getOrCreateParticipant(fingerprint, fingerprint, undefined);
    }

    // Evaluate and apply scaling mode
    await this.evaluateScaling();

    // Initialize signaling
    this.ensureSignaling();
    await this.signaling?.connect();

    // Send invites to all participants
    const participantInfos = participantFingerprints
      .filter(f => f !== this.options.localFingerprint)
      .map(f => {
        const p = this.participants.get(f);
        return { fingerprint: f, name: p?.name || f, avatar: p?.avatar };
      });

    for (const fingerprint of participantFingerprints.filter(f => f !== this.options.localFingerprint)) {
      await this.sendSignaling(fingerprint, 'group-call-invite', {
        callId: `call_${Date.now()}`,
        mode: this.options.mode,
        transportMode: this.currentTransportMode,
        hostFingerprint: this.options.hostFingerprint,
        participants: [
          { fingerprint: this.options.localFingerprint, name: this.options.localName, avatar: this.options.localAvatar, role: 'host' },
          ...participantInfos.map(p => ({ ...p, role: 'member' as const })),
        ],
      });
    }

    this.emitParticipantsChange();
  }

  /** Join an existing group call (called when receiving invite) */
  public async join(): Promise<void> {
    if (this.status !== 'idle') return;

    this.setStatus('requesting-media');

    try {
      const stream = await navigator.mediaDevices.getUserMedia(this.buildConstraints());
      this.localStream = stream;
      this.options.onLocalStream?.(stream);
      this.localStreamListeners.forEach((listener) => listener(stream));

      this.updateParticipant(this.options.localFingerprint, {
        stream,
        isCameraOff: this.options.mode === 'voice',
      });
    } catch (err) {
      const error = err instanceof Error ? err : new Error(String(err));
      this.setStatus('failed');
      this.options.onError?.(error);
      return;
    }

    this.setStatus('connecting');
    this.ensureSignaling();
    await this.signaling?.connect();
  }

  /** Start screen sharing */
  public async startScreenShare(): Promise<void> {
    if (this.isScreenSharing) return;

    try {
      // `cursor` is a browser-only hint that the TS DOM lib does not model yet.
      const screenStream = await navigator.mediaDevices.getDisplayMedia({
        video: { cursor: 'always' } as MediaTrackConstraints,
        audio: true,
      });

      this.localScreenStream = screenStream;
      this.isScreenSharing = true;
      this.options.onLocalScreenStream?.(screenStream);
      this.localScreenStreamListeners.forEach((listener) => listener(screenStream));

      // Update local participant
      this.updateParticipant(this.options.localFingerprint, {
        screenStream,
        isScreenSharing: true,
      });
      if (this.isRecording) {
        this.connectRecordingSourcesFor(this.options.localFingerprint);
      }

      // Replace video track in all peer connections
      const videoTrack = screenStream.getVideoTracks()[0];
      for (const [_fingerprint, channel] of this.channels) {
        const pc = (channel as any).pc;
        if (!pc) continue;

        const sender = pc.getSenders().find((s: RTCRtpSender) => s.track?.kind === 'video');
        if (sender && videoTrack) {
          await sender.replaceTrack(videoTrack);
        } else if (videoTrack) {
          pc.addTrack(videoTrack, screenStream);
        }
      }

      await this.sendSignalingToAll('group-call-screen-share', {
        sharing: true,
        fingerprint: this.options.localFingerprint,
      });

      // Handle screen share end
      videoTrack?.addEventListener('ended', () => {
        this.stopScreenShare();
      });
    } catch (err) {
      const error = err instanceof Error ? err : new Error(String(err));
      this.options.onError?.(error);
    }
  }

  /** Stop screen sharing and restore camera */
  public async stopScreenShare(): Promise<void> {
    if (!this.isScreenSharing) return;

    this.localScreenStream?.getTracks().forEach(t => t.stop());
    this.localScreenStream = null;
    this.isScreenSharing = false;

    // Restore camera track (or detach video when the call has no camera)
    const videoTrack = this.localStream?.getVideoTracks()[0];
    for (const [_fingerprint, channel] of this.channels) {
      const pc = (channel as any).pc;
      if (!pc) continue;

      const sender = pc.getSenders().find((s: RTCRtpSender) => s.track?.kind === 'video');
      if (sender) {
        await sender.replaceTrack(videoTrack ?? null);
      }
    }

    this.updateParticipant(this.options.localFingerprint, {
      screenStream: undefined,
      isScreenSharing: false,
    });
    await this.sendSignalingToAll('group-call-screen-share', {
      sharing: false,
      fingerprint: this.options.localFingerprint,
    });
    if (this.isRecording) {
      this.connectRecordingSourcesFor(this.options.localFingerprint);
    }
  }

  /** Toggle microphone */
  public setMicrophoneEnabled(enabled: boolean): boolean {
    if (!this.localStream) return false;
    const tracks = this.localStream.getAudioTracks();
    tracks.forEach(track => { track.enabled = enabled; });
    this.updateParticipant(this.options.localFingerprint, { isMuted: !enabled });
    return tracks.length > 0;
  }

  /** Toggle camera */
  public setCameraEnabled(enabled: boolean): boolean {
    if (!this.localStream) return false;
    const tracks = this.localStream.getVideoTracks();
    tracks.forEach(track => { track.enabled = enabled; });
    this.updateParticipant(this.options.localFingerprint, { isCameraOff: !enabled });
    return tracks.length > 0;
  }

  /** Flip camera (front/back) */
  public async flipCamera(facing: 'front' | 'back'): Promise<boolean> {
    const track = this.localStream?.getVideoTracks()[0];
    if (!track) return false;
    try {
      await track.applyConstraints({ facingMode: facing === 'front' ? 'user' : 'environment' });
      return true;
    } catch {
      return false;
    }
  }

  /** Raise or lower the local hand. */
  public setHandRaised(raised: boolean): void {
    const local = this.participants.get(this.options.localFingerprint);
    if (!local) return;
    local.isHandRaised = raised;
    local.handRaisedAt = raised ? Date.now() : undefined;
    this.emitParticipantsChange();
    this.options.onHandChange?.(this.options.localFingerprint, raised);
    // Signal to other peers
    void this.sendSignalingToAll(
      'group-call-hand',
      { raised, handRaisedAt: local.handRaisedAt },
    );
  }

  /** Host only: mute a participant's microphone (signals the peer to mute). */
  public muteParticipant(fingerprint: string): void {
    const participant = this.participants.get(fingerprint);
    if (!participant || participant.role !== 'member') return;
    const isHost = this.options.localFingerprint === this.options.hostFingerprint;
    if (!isHost) return;
    participant.isMuted = true;
    this.emitParticipantsChange();
    this.options.onMuteParticipant?.(fingerprint);
    void this.sendSignaling(fingerprint, 'group-call-mute', {});
  }

  /** Host only: kick a participant from the call. */
  public kickParticipant(fingerprint: string): void {
    const participant = this.participants.get(fingerprint);
    if (!participant || participant.role !== 'member') return;
    const isHost = this.options.localFingerprint === this.options.hostFingerprint;
    if (!isHost) return;
    this.removeParticipant(fingerprint);
    this.options.onKickParticipant?.(fingerprint);
    void this.sendSignaling(fingerprint, 'group-call-kick', {});
  }

  /** Lower all hands (host only). */
  public lowerAllHands(): void {
    const isHost = this.options.localFingerprint === this.options.hostFingerprint;
    if (!isHost) return;
    for (const [fingerprint, participant] of this.participants) {
      if (fingerprint === this.options.localFingerprint) continue;
      if (participant.isHandRaised) {
        participant.isHandRaised = false;
        participant.handRaisedAt = undefined;
      }
    }
    this.emitParticipantsChange();
    void this.sendSignalingToAll('group-call-hands-lowered', {});
  }

  /**
   * Host-only: start mixing the call audio into a local recording.
   * The recording is built with Web Audio + MediaRecorder and never leaves
   * the host's device unless the host explicitly stops and saves it.
   */
  public async startRecording(): Promise<boolean> {
    if (this.isRecording) return true;
    if (this.options.localFingerprint !== this.options.hostFingerprint) {
      this.options.onError?.(new Error('Only the call host can start recording'));
      return false;
    }
    if (!this.localStream) {
      this.options.onError?.(new Error('Cannot record before the call media is ready'));
      return false;
    }
    if (typeof MediaRecorder === 'undefined' || typeof AudioContext === 'undefined') {
      this.options.onError?.(new Error('Call recording is not supported on this device'));
      return false;
    }

    try {
      const audioContext = new AudioContext();
      this.recordingAudioContext = audioContext;
      if (audioContext.state === 'suspended') {
        await audioContext.resume();
      }
      const destination = audioContext.createMediaStreamDestination();
      this.recordingDestination = destination;
      this.recordingStream = destination.stream;
      this.recordingChunks = [];
      this.isRecording = true;
      this.recordingStartedAt = Date.now();
      this.recordingStartedBy = this.options.localFingerprint;

      const localParticipant = this.participants.get(this.options.localFingerprint);
      if (localParticipant && !localParticipant.stream && this.localStream) {
        localParticipant.stream = this.localStream;
      }

      for (const fingerprint of this.participants.keys()) {
        this.connectRecordingSourcesFor(fingerprint);
      }
      if (this.recordingSources.size === 0) {
        throw new Error('No call audio available to record');
      }

      const mimeType = this.pickRecordingMimeType();
      const recorder = mimeType
        ? new MediaRecorder(destination.stream, { mimeType, audioBitsPerSecond: 128000 })
        : new MediaRecorder(destination.stream);
      this.mediaRecorder = recorder;
      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) this.recordingChunks.push(event.data);
      };
      recorder.onerror = () => {
        this.options.onError?.(new Error('Call recording failed'));
      };
      recorder.start(1000);

      this.emitRecordingChange();
      void this.sendSignalingToAll('group-call-recording-started', {
        startedAt: this.recordingStartedAt,
        startedBy: this.recordingStartedBy,
      });
      return true;
    } catch (err) {
      this.cleanupRecordingResources();
      this.isRecording = false;
      this.recordingStartedAt = null;
      this.recordingStartedBy = null;
      const error = err instanceof Error ? err : new Error(String(err));
      this.options.onError?.(error);
      return false;
    }
  }

  /**
   * Stop recording and return the audio blob. Only the host holds the
   * recording; other participants only see the recording indicator.
   */
  public async stopRecording(): Promise<Blob | null> {
    if (!this.isRecording) return null;
    if (!this.isLocalHost()) return null;

    const recorder = this.mediaRecorder;
    if (!recorder) {
      this.cleanupRecordingResources();
      this.applyRecordingState(false);
      return null;
    }

    const mimeType = recorder.mimeType || 'audio/webm';
    const blob = await new Promise<Blob | null>((resolve) => {
      let settled = false;
      const finish = (value: Blob | null) => {
        if (settled) return;
        settled = true;
        resolve(value);
      };
      recorder.onstop = () => {
        finish(
          this.recordingChunks.length > 0
            ? new Blob(this.recordingChunks, { type: mimeType })
            : null,
        );
      };
      try {
        recorder.stop();
      } catch {
        finish(null);
      }
    });

    this.cleanupRecordingResources();
    this.applyRecordingState(false);
    void this.sendSignalingToAll('group-call-recording-stopped', {});
    return blob;
  }

  public getRecordingState(): GroupCallRecordingState {
    return {
      isRecording: this.isRecording,
      startedAt: this.recordingStartedAt ?? undefined,
      startedBy: this.recordingStartedBy ?? undefined,
    };
  }

  public isRecordingActive(): boolean {
    return this.isRecording;
  }

  private isLocalHost(): boolean {
    return this.options.localFingerprint === this.options.hostFingerprint;
  }

  private connectRecordingSourcesFor(fingerprint: string): void {
    const audioContext = this.recordingAudioContext;
    const destination = this.recordingDestination;
    if (!audioContext || !destination || !this.isRecording) return;

    this.disconnectRecordingSourcesFor(fingerprint);

    const participant = this.participants.get(fingerprint);
    if (!participant) return;

    const sources: MediaStreamAudioSourceNode[] = [];
    for (const stream of [participant.stream, participant.screenStream]) {
      if (!stream || stream.getAudioTracks().length === 0) continue;
      try {
        const source = audioContext.createMediaStreamSource(stream);
        source.connect(destination);
        sources.push(source);
      } catch {
        // A stream may disappear while the call is being torn down.
      }
    }
    if (sources.length > 0) {
      this.recordingSources.set(fingerprint, sources);
    }
  }

  private disconnectRecordingSourcesFor(fingerprint: string): void {
    const sources = this.recordingSources.get(fingerprint);
    if (!sources) return;
    for (const source of sources) {
      try {
        source.disconnect();
      } catch {
        // Already disconnected.
      }
    }
    this.recordingSources.delete(fingerprint);
  }

  private cleanupRecordingResources(): void {
    const recorder = this.mediaRecorder;
    if (recorder && recorder.state !== 'inactive') {
      try {
        recorder.stop();
      } catch {
        // Recorder is already stopping.
      }
    }
    this.mediaRecorder = null;
    this.recordingChunks = [];

    for (const fingerprint of Array.from(this.recordingSources.keys())) {
      this.disconnectRecordingSourcesFor(fingerprint);
    }
    this.recordingSources.clear();

    if (this.recordingAudioContext) {
      void this.recordingAudioContext.close().catch(() => undefined);
      this.recordingAudioContext = null;
    }
    this.recordingDestination = null;
    this.recordingStream?.getTracks().forEach((track) => track.stop());
    this.recordingStream = null;
  }

  private applyRecordingState(
    isRecording: boolean,
    startedAt?: number,
    startedBy?: string,
  ): void {
    this.isRecording = isRecording;
    this.recordingStartedAt = isRecording ? startedAt ?? Date.now() : null;
    this.recordingStartedBy = isRecording ? startedBy ?? null : null;
    this.emitRecordingChange();
  }

  private emitRecordingChange(): void {
    const state = this.getRecordingState();
    this.options.onRecordingChange?.(state);
    this.recordingListeners.forEach((listener) => listener(state));
  }

  private pickRecordingMimeType(): string | undefined {
    if (typeof MediaRecorder.isTypeSupported !== 'function') return undefined;
    const candidates = [
      'audio/webm;codecs=opus',
      'audio/webm',
      'audio/ogg;codecs=opus',
      'audio/mp4',
    ];
    return candidates.find((type) => MediaRecorder.isTypeSupported(type));
  }

  /** End the group call */
  public end(): void {
    if (this.status === 'ended') return;

    if (this.isRecording) {
      void this.sendSignalingToAll('group-call-recording-stopped', {});
      this.cleanupRecordingResources();
      this.applyRecordingState(false);
    }

    // Notify all peers
    for (const fingerprint of this.participants.keys()) {
      if (fingerprint !== this.options.localFingerprint) {
        this.sendSignaling(fingerprint, 'group-call-leave', {});
      }
    }

    // Clean up scaling infrastructure
    if (this.sfuClient) {
      this.sfuClient.leave(`call_${this.options.localFingerprint}`);
      this.sfuClient = null;
    }
    if (this.scalingManager) {
      // ScalingManager doesn't need explicit cleanup
    }
    if (this.dhtNode) {
      this.dhtNode.stop();
      this.dhtNode = null;
    }
    this.scalingManager = null;
    this.currentTransportMode = 'mesh';

    // Clean up
    this.localStream?.getTracks().forEach(t => t.stop());
    this.localScreenStream?.getTracks().forEach(t => t.stop());
    this.localStream = null;
    this.localScreenStream = null;
    this.isScreenSharing = false;

    for (const [_fingerprint, channel] of this.channels) {
      channel.close();
    }
    this.channels.clear();
    this.peerConnections.clear();

    if (this.ownsSignaling) {
      this.signaling?.close();
      this.signaling = null;
    }

    this.participants.clear();
    this.initializeLocalParticipant();
    this.setStatus('ended');
    this.emitParticipantsChange();
  }

  private buildConstraints(): MediaStreamConstraints {
    return {
      audio: {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
      },
      video: this.options.mode === 'video'
        ? {
            width: { ideal: 1280 },
            height: { ideal: 720 },
            facingMode: 'user',
          }
        : false,
    };
  }

  public getStatus(): GroupCallStatus {
    return this.status;
  }

  public getParticipants(): ParticipantMap {
    return new Map(this.participants);
  }

  public getLocalStream(): MediaStream | null {
    return this.localStream;
  }

  public getLocalScreenStream(): MediaStream | null {
    return this.localScreenStream;
  }

  /**
   * Subscribes a UI to call updates. Each method returns an unsubscribe
   * function; listeners registered here are additive to the constructor
   * callbacks in `GroupCallOptions`.
   */
  public onStatusChange(listener: (status: GroupCallStatus) => void): () => void {
    this.statusListeners.add(listener);
    return () => this.statusListeners.delete(listener);
  }

  public onParticipantsChange(
    listener: (participants: Map<string, GroupCallParticipant>) => void,
  ): () => void {
    this.participantsListeners.add(listener);
    return () => this.participantsListeners.delete(listener);
  }

  public onHandChange(listener: (fingerprint: string, raised: boolean) => void): () => void {
    this.handChangeListeners.add(listener);
    return () => this.handChangeListeners.delete(listener);
  }

  public onMuteParticipant(listener: (fingerprint: string) => void): () => void {
    this.muteParticipantListeners.add(listener);
    return () => this.muteParticipantListeners.delete(listener);
  }

  public onKickParticipant(listener: (fingerprint: string) => void): () => void {
    this.kickParticipantListeners.add(listener);
    return () => this.kickParticipantListeners.delete(listener);
  }

  public onLocalStream(listener: (stream: MediaStream) => void): () => void {
    this.localStreamListeners.add(listener);
    return () => this.localStreamListeners.delete(listener);
  }

  public onLocalScreenStream(listener: (stream: MediaStream) => void): () => void {
    this.localScreenStreamListeners.add(listener);
    return () => this.localScreenStreamListeners.delete(listener);
  }

  public onRecordingChange(
    listener: (state: GroupCallRecordingState) => void,
  ): () => void {
    this.recordingListeners.add(listener);
    return () => this.recordingListeners.delete(listener);
  }

  public isScreenSharingActive(): boolean {
    return this.isScreenSharing;
  }
}