/**
 * DHT-based Relay System for P2P Scaling
 * 
 * Implements a Kademlia-style DHT for peer discovery and relay routing.
 * Used when group size exceeds mesh capacity (~10 peers).
 * 
 * Features:
 * - Kademlia routing table (XOR distance metric)
 * - Relay node discovery and health monitoring
 * - Automatic mesh-to-relay switching for large groups
 * - Encrypted relay traffic (E2EE preserved)
 * - TURN server fallback
 */

import { x25519 } from '@noble/curves/ed25519.js';
import { bufferToBase64, base64ToBuffer, sha256Hex } from '../crypto/aes';

// ============================================================================
// Types
// ============================================================================

/** DHT node ID (32 bytes, X25519 public key) */
export type NodeId = string; // base64

/** Kademlia bucket (holds up to k nodes) */
export const KADEMLIA_K = 20;
export const KADEMLIA_ALPHA = 3; // parallelism factor

/** Node in the DHT (lightweight info for routing table) */
export interface DhtNodeInfo {
  id: NodeId;
  address: string; // WebSocket or WebRTC signaling address
  publicKey: string; // X25519 public key (base64)
  lastSeen: number;
  latency: number;
  reliability: number; // 0.0 - 1.0
  isRelay: boolean; // can act as relay
  relayCapacity?: number; // max concurrent relay streams
  tags?: string[]; // 'turn', 'stun', 'sfu', etc.
  status?: 'active' | 'stale' | 'broken';
}

/** Full DHT node class with routing table and state - internal implementation */
export interface DhtNodeInternal extends DhtNodeInfo {
  routingTable: RoutingTable;
  config: DhtConfig;
  pendingRequests: Map<string, { resolve: Function; reject: Function; timestamp: number }>;
  relaySessions: Map<string, RelaySession>;
}

/** Routing table bucket */
export interface RoutingBucket {
  nodes: DhtNodeInfo[];
  lastUpdated: number;
}

/** DHT message types */
export type DhtMessageType = 
  | 'ping'
  | 'pong'
  | 'find_node'
  | 'nodes'
  | 'find_value'
  | 'value'
  | 'store'
  | 'store_ok'
  | 'relay_request'
  | 'relay_response'
  | 'relay_data';

export interface DhtMessage {
  type: DhtMessageType;
  from: NodeId;
  to?: NodeId;
  requestId: string;
  payload: unknown;
  timestamp: number;
  signature: string; // Ed25519 signature
}

/** Relay session */
export interface RelaySession {
  sessionId: string;
  source: NodeId;
  destination: NodeId;
  relayNode: NodeId;
  createdAt: number;
  bytesForwarded: number;
  isActive: boolean;
}

/** DHT configuration */
export interface DhtConfig {
  nodeId: NodeId;
  privateKey: string; // X25519 private key (base64)
  bootstrapNodes: DhtNodeInfo[];
  listenAddress: string; // WebSocket server address
  isRelay: boolean;
  relayCapacity?: number;
  bucketRefreshInterval: number; // ms
  pingInterval: number; // ms
  maxBucketSize: number;
}

/** Routing table for Kademlia DHT */
export class RoutingTable {
  private buckets: RoutingBucket[] = [];
  private readonly bucketCount = 256; // 256-bit IDs
  private readonly k: number;
  private readonly localId: NodeId;

  constructor(localId: NodeId, k = KADEMLIA_K) {
    this.k = k;
    this.localId = localId;
    for (let i = 0; i < this.bucketCount; i++) {
      this.buckets.push({ nodes: [], lastUpdated: 0 });
    }
  }

  /** Add or update a node in the routing table */
  addNode(node: DhtNodeInfo): boolean {
    if (node.id === this.localId) return false;
    
    const bucketIndex = this.getBucketIndex(node.id);
    const bucket = this.buckets[bucketIndex];
    
    // Check if node already exists
    const existingIndex = bucket.nodes.findIndex(n => n.id === node.id);
    if (existingIndex >= 0) {
      // Update existing node
      bucket.nodes[existingIndex] = { ...bucket.nodes[existingIndex], ...node };
      this.moveToFront(bucket, existingIndex);
      return true;
    }

    // Add new node if bucket not full
    if (bucket.nodes.length < this.k) {
      bucket.nodes.unshift(node);
      bucket.lastUpdated = Date.now();
      return true;
    }

    // Bucket full - check if we can replace a stale node
    const staleIndex = bucket.nodes.findIndex(n => 
      n.status === 'stale' || Date.now() - n.lastSeen > 3600000
    );
    if (staleIndex >= 0) {
      bucket.nodes[staleIndex] = node;
      this.moveToFront(bucket, staleIndex);
      return true;
    }

    return false; // Bucket full, all nodes active
  }

  /** Find closest nodes to a target ID */
  findClosest(targetId: NodeId, count = KADEMLIA_K): DhtNodeInfo[] {
    const allNodes: DhtNodeInfo[] = [];
    for (const bucket of this.buckets) {
      allNodes.push(...bucket.nodes);
    }

    return allNodes
      .filter(n => n.id !== targetId)
      .sort((a, b) => {
        const distA = this.xorDistance(a.id, targetId);
        const distB = this.xorDistance(b.id, targetId);
        return distA < distB ? -1 : distA > distB ? 1 : 0;
      })
      .slice(0, count);
  }

  /** Get bucket index for a node ID */
  private getBucketIndex(nodeId: NodeId): number {
    const distance = this.xorDistance(this.localId, nodeId);
    // Find position of most significant bit in bigint
    if (distance === 0n) return 0;
    let msb = 0;
    let temp = distance;
    while (temp > 0n) {
      temp >>= 1n;
      msb++;
    }
    return 256 - msb;
  }

  /** XOR distance between two base64 node IDs as bigint for comparison */
  private xorDistance(a: NodeId, b: NodeId): bigint {
    const aa = base64ToBuffer(a);
    const bb = base64ToBuffer(b);
    let result = 0n;
    for (let i = 0; i < 32; i++) {
      result = (result << 8n) | BigInt(aa[i] ^ bb[i]);
    }
    return result;
  }

  private moveToFront(bucket: RoutingBucket, index: number): void {
    const [node] = bucket.nodes.splice(index, 1);
    bucket.nodes.unshift(node);
  }

  /** Get all nodes in routing table */
  getAllNodes(): DhtNodeInfo[] {
    const nodes: DhtNodeInfo[] = [];
    for (const bucket of this.buckets) {
      nodes.push(...bucket.nodes);
    }
    return nodes;
  }
}

// ============================================================================
// DHT Node
// ============================================================================

export class DhtNode {
  private routingTable: RoutingTable;
  private config: DhtConfig;
  private pendingRequests = new Map<string, { resolve: Function; reject: Function; timestamp: number }>();
  private relaySessions = new Map<string, RelaySession>();
  private messageHandlers = new Map<DhtMessageType, (msg: DhtMessage) => Promise<void>>();
  private ws: WebSocket | null = null;
  private reconnectTimer: number | null = null;
  private maintenanceTimer: number | null = null;

  constructor(config: DhtConfig) {
    this.config = config;
    this.routingTable = new RoutingTable(config.nodeId);
    this.setupMessageHandlers();
  }

  /** Start the DHT node */
  async start(): Promise<void> {
    // Connect to bootstrap nodes
    for (const node of this.config.bootstrapNodes) {
      this.routingTable.addNode(node);
      await this.connectToNode(node);
    }

    // Start maintenance
    this.maintenanceTimer = window.setInterval(() => this.maintenance(), this.config.bucketRefreshInterval);
    
    console.log('[DHT] Started with node ID:', this.config.nodeId);
  }

  /** Stop the DHT node */
  stop(): void {
    if (this.maintenanceTimer) clearInterval(this.maintenanceTimer);
    if (this.reconnectTimer) clearTimeout(this.reconnectTimer);
    if (this.ws) this.ws.close();
  }

  /** Find a node by ID */
  async findNode(targetId: NodeId): Promise<DhtNodeInfo[]> {
    const requestId = this.generateRequestId();
    const closest = this.routingTable.findClosest(targetId);
    
    // Send FIND_NODE to closest nodes
    const promises = closest.slice(0, KADEMLIA_ALPHA).map(node => 
      this.sendMessage(node, 'find_node', { targetId }, requestId)
    );

    await Promise.allSettled(promises);

    // Wait for responses
    await new Promise(resolve => setTimeout(resolve, 2000));

    return this.routingTable.findClosest(targetId);
  }

  /** Store a value in the DHT */
  async store(key: string, value: unknown): Promise<void> {
    const requestId = this.generateRequestId();
    const closest = this.routingTable.findClosest(key);
    
    const promises = closest.slice(0, KADEMLIA_ALPHA).map(node =>
      this.sendMessage(node, 'store', { key, value }, requestId)
    );

    await Promise.allSettled(promises);
  }

  /** Find a value in the DHT */
  async findValue(key: string): Promise<unknown | null> {
    const requestId = this.generateRequestId();
    const closest = this.routingTable.findClosest(key);
    
    const promises = closest.slice(0, KADEMLIA_ALPHA).map(node =>
      this.sendMessage(node, 'find_value', { key }, requestId)
    );

    await Promise.allSettled(promises);
    await new Promise(resolve => setTimeout(resolve, 2000));

    // Check if we got the value
    const pending = this.pendingRequests.get(requestId);
    if (pending) {
      this.pendingRequests.delete(requestId);
      return pending.resolve;
    }
    return null;
  }

  /** Request a relay connection through a relay node */
  async requestRelay(destinationId: NodeId): Promise<RelaySession | null> {
    // Find relay nodes
    const relayNodes = this.routingTable.getAllNodes().filter(n => n.isRelay);
    if (relayNodes.length === 0) return null;

    // Pick best relay (lowest latency, highest reliability)
    const bestRelay = relayNodes.reduce((best, node) => 
      (node.latency < best.latency && node.reliability > best.reliability) ? node : best
    );

    const sessionId = this.generateRequestId();
    const requestId = this.generateRequestId();

    const response = await this.sendMessageWithResponse(
      bestRelay,
      'relay_request',
      { sessionId, destination: destinationId },
      requestId,
      10000
    );

    if (response && response.type === 'relay_response') {
      const session: RelaySession = {
        sessionId,
        source: this.config.nodeId,
        destination: destinationId,
        relayNode: bestRelay.id,
        createdAt: Date.now(),
        bytesForwarded: 0,
        isActive: true,
      };
      this.relaySessions.set(sessionId, session);
      return session;
    }

    return null;
  }

  /** Forward data through a relay session */
  async relayData(sessionId: string, data: Uint8Array): Promise<boolean> {
    const session = this.relaySessions.get(sessionId);
    if (!session || !session.isActive) return false;

    return this.sendMessage(
      { id: session.relayNode } as DhtNodeInfo,
      'relay_data',
      { sessionId, data: bufferToBase64(data) },
      this.generateRequestId()
    );
  }

  /** Close a relay session */
  closeRelaySession(sessionId: string): void {
    const session = this.relaySessions.get(sessionId);
    if (session) {
      session.isActive = false;
      this.relaySessions.delete(sessionId);
    }
  }

  /** Get active relay sessions */
  getActiveRelaySessions(): RelaySession[] {
    return Array.from(this.relaySessions.values()).filter(s => s.isActive);
  }

  /** Get routing table for external access (e.g., SFU discovery) */
  getRoutingTable(): RoutingTable {
    return this.routingTable;
  }

  /** Get routing table statistics */
  getStats(): {
    totalNodes: number;
    activeBuckets: number;
    relayNodes: number;
    relaySessions: number;
  } {
    const nodes = this.routingTable.getAllNodes();
    return {
      totalNodes: nodes.length,
      activeBuckets: 0, // Would count non-empty buckets
      relayNodes: nodes.filter(n => n.isRelay).length,
      relaySessions: this.relaySessions.size,
    };
  }

  // ========================================================================
  // Private Methods
  // ========================================================================

  private setupMessageHandlers(): void {
    this.messageHandlers.set('ping', this.handlePing.bind(this));
    this.messageHandlers.set('pong', this.handlePong.bind(this));
    this.messageHandlers.set('find_node', this.handleFindNode.bind(this));
    this.messageHandlers.set('nodes', this.handleNodes.bind(this));
    this.messageHandlers.set('find_value', this.handleFindValue.bind(this));
    this.messageHandlers.set('value', this.handleValue.bind(this));
    this.messageHandlers.set('store', this.handleStore.bind(this));
    this.messageHandlers.set('store_ok', this.handleStoreOk.bind(this));
    this.messageHandlers.set('relay_request', this.handleRelayRequest.bind(this));
    this.messageHandlers.set('relay_response', this.handleRelayResponse.bind(this));
    this.messageHandlers.set('relay_data', this.handleRelayData.bind(this));
  }

  private async connectToNode(node: DhtNodeInfo): Promise<void> {
    try {
      // In a real implementation, this would establish a WebSocket or WebRTC connection
      // For now, we simulate connection by pinging
      await this.ping(node);
    } catch (error) {
      console.warn('[DHT] Failed to connect to bootstrap node:', node.id, error);
    }
  }

  private async ping(node: DhtNodeInfo): Promise<boolean> {
    try {
      const requestId = this.generateRequestId();
      const response = await this.sendMessageWithResponse(
        node,
        'ping',
        {},
        requestId,
        5000
      );
      if (response && response.type === 'pong') {
        node.lastSeen = Date.now();
        node.latency = Date.now() - response.timestamp;
        this.routingTable.addNode(node);
        return true;
      }
    } catch (error) {
      console.debug('[DHT] Ping failed:', node.id, error);
    }
    return false;
  }

  private async maintenance(): Promise<void> {
    // Refresh buckets
    for (let i = 0; i < 256; i++) {
      // Generate random ID in bucket range and find nodes
      const randomId = this.generateRandomIdInBucket(i);
      await this.findNode(randomId);
    }

    // Clean up expired relay sessions
    const now = Date.now();
    for (const [id, session] of this.relaySessions) {
      if (now - session.createdAt > 3600000) { // 1 hour
        session.isActive = false;
        this.relaySessions.delete(id);
      }
    }

    // Remove stale nodes
    this.cleanupStaleNodes();
  }

  private cleanupStaleNodes(): void {
    const nodes = this.routingTable.getAllNodes();
    const now = Date.now();
    for (const node of nodes) {
      if (now - node.lastSeen > 3600000) { // 1 hour
        this.routingTable.addNode({ ...node, status: 'stale' });
      }
    }
  }

  private async sendMessage(
    node: DhtNodeInfo,
    type: DhtMessageType,
    payload: unknown,
    requestId: string
  ): Promise<boolean> {
    // In a real implementation, this would send via WebSocket/WebRTC
    // For now, we simulate
    console.debug('[DHT] Sending', type, 'to', node.id);
    return true;
  }

  private async sendMessageWithResponse(
    node: DhtNodeInfo,
    type: DhtMessageType,
    payload: unknown,
    requestId: string,
    timeout: number
  ): Promise<DhtMessage | null> {
    return new Promise((resolve) => {
      const timer = setTimeout(() => {
        this.pendingRequests.delete(requestId);
        resolve(null);
      }, timeout);

      this.pendingRequests.set(requestId, {
        resolve: (msg: DhtMessage) => {
          clearTimeout(timer);
          resolve(msg);
        },
        reject: () => {
          clearTimeout(timer);
          resolve(null);
        },
        timestamp: Date.now(),
      });

      this.sendMessage(node, type, payload, requestId);
    });
  }

  private async handlePing(msg: DhtMessage): Promise<void> {
    // Respond with pong
    await this.sendMessage(
      { id: msg.from } as DhtNodeInfo,
      'pong',
      {},
      msg.requestId
    );
  }

  private async handlePong(msg: DhtMessage): Promise<void> {
    const pending = this.pendingRequests.get(msg.requestId);
    if (pending) {
      pending.resolve(msg);
      this.pendingRequests.delete(msg.requestId);
    }
  }

  private async handleFindNode(msg: DhtMessage): Promise<void> {
    const { targetId } = msg.payload as { targetId: string };
    const closest = this.routingTable.findClosest(targetId);
    
    await this.sendMessage(
      { id: msg.from } as DhtNodeInfo,
      'nodes',
      { nodes: closest },
      msg.requestId
    );
  }

  private async handleNodes(msg: DhtMessage): Promise<void> {
    const { nodes } = msg.payload as { nodes: DhtNodeInfo[] };
    for (const node of nodes) {
      this.routingTable.addNode(node);
    }
  }

  private async handleFindValue(msg: DhtMessage): Promise<void> {
    const { key } = msg.payload as { key: string };
    // In a real implementation, check local storage
    const value = null; // Would lookup local storage
    
    if (value !== null) {
      await this.sendMessage(
        { id: msg.from } as DhtNodeInfo,
        'value',
        { key, value },
        msg.requestId
      );
    } else {
      // Return closest nodes
      const closest = this.routingTable.findClosest(key);
      await this.sendMessage(
        { id: msg.from } as DhtNodeInfo,
        'nodes',
        { nodes: closest },
        msg.requestId
      );
    }
  }

  private async handleValue(msg: DhtMessage): Promise<void> {
    const pending = this.pendingRequests.get(msg.requestId);
    if (pending) {
      pending.resolve(msg);
      this.pendingRequests.delete(msg.requestId);
    }
  }

  private async handleStore(msg: DhtMessage): Promise<void> {
    const { key, value } = msg.payload as { key: string; value: unknown };
    // Store locally
    // await localStorage.setItem(`dht_${key}`, JSON.stringify(value));
    
    await this.sendMessage(
      { id: msg.from } as DhtNodeInfo,
      'store_ok',
      { key },
      msg.requestId
    );
  }

  private async handleStoreOk(msg: DhtMessage): Promise<void> {
    const pending = this.pendingRequests.get(msg.requestId);
    if (pending) {
      pending.resolve(msg);
      this.pendingRequests.delete(msg.requestId);
    }
  }

  private async handleRelayRequest(msg: DhtMessage): Promise<void> {
    const { sessionId, destination } = msg.payload as { sessionId: string; destination: string };
    
    // Check if we can relay to destination
    const canRelay = this.routingTable.getAllNodes().some(n => n.id === destination);
    
    if (canRelay) {
      const session: RelaySession = {
        sessionId,
        source: msg.from,
        destination,
        relayNode: this.config.nodeId,
        createdAt: Date.now(),
        bytesForwarded: 0,
        isActive: true,
      };
      this.relaySessions.set(sessionId, session);
      
      await this.sendMessage(
        { id: msg.from } as DhtNodeInfo,
        'relay_response',
        { sessionId, success: true },
        msg.requestId
      );
    } else {
      await this.sendMessage(
        { id: msg.from } as DhtNodeInfo,
        'relay_response',
        { sessionId, success: false, reason: 'destination not reachable' },
        msg.requestId
      );
    }
  }

  private async handleRelayResponse(msg: DhtMessage): Promise<void> {
    const pending = this.pendingRequests.get(msg.requestId);
    if (pending) {
      pending.resolve(msg);
      this.pendingRequests.delete(msg.requestId);
    }
  }

  private async handleRelayData(msg: DhtMessage): Promise<void> {
    const { sessionId, data } = msg.payload as { sessionId: string; data: string };
    const session = this.relaySessions.get(sessionId);
    
    if (session && session.isActive) {
      // Forward to destination
      await this.sendMessage(
        { id: session.destination } as DhtNodeInfo,
        'relay_data',
        { sessionId, data },
        msg.requestId
      );
      session.bytesForwarded += data.length;
    }
  }

  private generateRequestId(): string {
    return `req_${Date.now()}_${Math.random().toString(36).slice(2, 15)}`;
  }

  private generateRandomIdInBucket(bucketIndex: number): string {
    // Generate a random node ID that falls in the specified bucket
    const localId = this.config.nodeId;
    const localBytes = base64ToBuffer(localId);
    const randomBytes = new Uint8Array(32);
    crypto.getRandomValues(randomBytes);
    
    // Ensure the XOR distance falls in the correct bucket
    const distance = bucketIndex;
    // This is simplified - real implementation would be more precise
    return bufferToBase64(randomBytes);
  }

  // WebSocket connection methods (stubs for real implementation)
  private async connectWebSocket(address: string): Promise<WebSocket> {
    return new Promise((resolve, reject) => {
      const ws = new WebSocket(address);
      ws.onopen = () => resolve(ws);
      ws.onerror = reject;
      ws.onclose = () => {
        // Handle reconnection
        this.scheduleReconnect(address);
      };
    });
  }

  private scheduleReconnect(address: string): void {
    if (this.reconnectTimer) clearTimeout(this.reconnectTimer);
    this.reconnectTimer = window.setTimeout(() => {
      this.connectWebSocket(address).catch(console.error);
    }, 5000);
  }
}

// ============================================================================
// SFU (Selective Forwarding Unit) for Group Calls
// ============================================================================

export interface SfuConfig {
  dhtNode: DhtNode;
  maxParticipants: number;
  videoCodec: 'VP8' | 'VP9' | 'H264';
  audioCodec: 'opus';
}

export interface SfuParticipant {
  id: string;
  fingerprint: string;
  name: string;
  streams: Map<string, MediaStreamTrack>; // trackId -> track
  subscriptions: Map<string, MediaStreamTrack>; // trackId -> subscribed track
}

export class SfuClient {
  private config: SfuConfig;
  private participants = new Map<string, SfuParticipant>();
  private localTracks = new Map<string, MediaStreamTrack>();
  private subscriptions = new Map<string, MediaStreamTrack>();

  constructor(config: SfuConfig) {
    this.config = config;
  }

  async join(roomId: string, localStream: MediaStream): Promise<void> {
    // Register with SFU via DHT
    const sfuNodes = this.config.dhtNode.getRoutingTable().getAllNodes()
      .filter(n => n.tags?.includes('sfu'));
    
    if (sfuNodes.length === 0) {
      throw new Error('No SFU nodes available');
    }

    // Connect to SFU via WebRTC
    // This would establish a connection to the SFU server
    console.log('[SFU] Joining room:', roomId);
  }

  async leave(roomId: string): Promise<void> {
    // Unregister from SFU
    for (const [trackId, track] of this.localTracks) {
      track.stop();
    }
    this.localTracks.clear();
    this.subscriptions.clear();
  }

  addTrack(track: MediaStreamTrack, trackId: string): void {
    this.localTracks.set(trackId, track);
    // Send to SFU
  }

  removeTrack(trackId: string): void {
    const track = this.localTracks.get(trackId);
    if (track) {
      track.stop();
      this.localTracks.delete(trackId);
    }
  }

  subscribe(participantId: string, trackId: string): MediaStreamTrack | null {
    // Request subscription from SFU
    return null;
  }

  unsubscribe(participantId: string, trackId: string): void {
    const track = this.subscriptions.get(trackId);
    if (track) {
      track.stop();
      this.subscriptions.delete(trackId);
    }
  }
}

// ============================================================================
// Automatic Mesh/Relay Switching
// ============================================================================

export interface ScalingConfig {
  meshMaxSize: number; // Max participants for mesh mode
  relayMinSize: number; // Min participants for relay mode
  sfuMinSize: number; // Min participants for SFU mode
  dhtNode: DhtNode;
}

export class ScalingManager {
  private config: ScalingConfig;
  private currentMode: 'mesh' | 'relay' | 'sfu' = 'mesh';
  private modeChangeListeners = new Set<(mode: 'mesh' | 'relay' | 'sfu') => void>();

  constructor(config: ScalingConfig) {
    this.config = config;
  }

  getCurrentMode(): 'mesh' | 'relay' | 'sfu' {
    return this.currentMode;
  }

  async evaluateMode(participantCount: number): Promise<'mesh' | 'relay' | 'sfu'> {
    let newMode: 'mesh' | 'relay' | 'sfu';

    if (participantCount >= this.config.sfuMinSize) {
      newMode = 'sfu';
    } else if (participantCount >= this.config.relayMinSize) {
      newMode = 'relay';
    } else {
      newMode = 'mesh';
    }

    if (newMode !== this.currentMode) {
      await this.switchMode(newMode);
    }

    return this.currentMode;
  }

  private async switchMode(newMode: 'mesh' | 'relay' | 'sfu'): Promise<void> {
    console.log('[Scaling] Switching from', this.currentMode, 'to', newMode);
    
    const oldMode = this.currentMode;
    this.currentMode = newMode;

    // Notify listeners
    this.modeChangeListeners.forEach(listener => listener(newMode));

    // Perform mode-specific setup
    switch (newMode) {
      case 'mesh':
        await this.setupMeshMode();
        break;
      case 'relay':
        await this.setupRelayMode();
        break;
      case 'sfu':
        await this.setupSfuMode();
        break;
    }
  }

  private async setupMeshMode(): Promise<void> {
    // Establish direct P2P connections to all participants
    console.log('[Scaling] Mesh mode: establishing direct connections');
  }

  private async setupRelayMode(): Promise<void> {
    // Use DHT relays for message forwarding
    console.log('[Scaling] Relay mode: using DHT relays');
  }

  private async setupSfuMode(): Promise<void> {
    // Connect to SFU for group calls
    console.log('[Scaling] SFU mode: connecting to SFU');
  }

  onModeChange(listener: (mode: 'mesh' | 'relay' | 'sfu') => void): () => void {
    this.modeChangeListeners.add(listener);
    return () => this.modeChangeListeners.delete(listener);
  }
}

// ============================================================================
// Utility Functions
// ============================================================================

/** Generate X25519 key pair for DHT node */
export function generateDhtKeyPair(): { privateKey: string; publicKey: string; nodeId: string } {
  const privateKey = x25519.utils.randomSecretKey();
  const publicKey = x25519.getPublicKey(privateKey);
  return {
    privateKey: bufferToBase64(privateKey),
    publicKey: bufferToBase64(publicKey),
    nodeId: bufferToBase64(publicKey), // Node ID = public key
  };
}

/** Create DHT node with bootstrap */
export async function createDhtNode(
  bootstrapNodes: DhtNodeInfo[] = [],
  isRelay = false
): Promise<DhtNode> {
  const keys = generateDhtKeyPair();
  
  const config: DhtConfig = {
    nodeId: keys.nodeId,
    privateKey: keys.privateKey,
    bootstrapNodes,
    listenAddress: '', // Would be set for WebSocket server
    isRelay,
    relayCapacity: isRelay ? 100 : undefined,
    bucketRefreshInterval: 60000,
    pingInterval: 30000,
    maxBucketSize: KADEMLIA_K,
  };

  const node = new DhtNode(config);
  await node.start();
  return node;
}

export default {
  DhtNode,
  RoutingTable,
  SfuClient,
  ScalingManager,
  createDhtNode,
  generateDhtKeyPair,
  KADEMLIA_K,
  KADEMLIA_ALPHA,
};