export type TransportType = 'webrtc' | 'websocket' | 'mesh' | 'tor';

export type ConnectionStatus =
  | 'disconnected'
  | 'connecting'
  | 'connected'
  | 'blocked'
  | 'degraded';

export interface TransportBackend {
  id: TransportType;
  name: string;
  priority: number; // Lower = higher priority
  isAvailable: boolean;
  isBlocked: boolean;
  latency: number; // ms
  lastProbe: number | null;
  connect: () => Promise<void>;
  disconnect: () => Promise<void>;
  send: (data: Uint8Array) => Promise<void>;
  onMessage?: (data: Uint8Array) => void;
  onStatusChange?: (status: ConnectionStatus) => void;
}

export interface TransportManagerOptions {
  backends: TransportBackend[];
  /** Interval between automatic probe rounds (ms). Default: 60000. */
  autoProbeInterval?: number; // ms, default: 60000
  probeTimeout?: number; // ms, default: 5000
  failoverThreshold?: number; // consecutive failures before failover, default: 3
  /** Minimum ms between probes of the same backend. Default: 30000. */
  minProbeInterval?: number; // ms, default: 30000
}

export interface TransportStatus {
  current: TransportType | null;
  status: ConnectionStatus;
  latency: number;
  backends: Record<TransportType, {
    available: boolean;
    blocked: boolean;
    latency: number;
  }>;
}

export class TransportManager {
  private backends: Map<TransportType, TransportBackend> = new Map();
  private currentBackend: TransportType | null = null;
  private status: ConnectionStatus = 'disconnected';
  private latency: number = 0;
  private consecutiveFailures: number = 0;
  private probeTimer: NodeJS.Timeout | null = null;
  private options: Required<TransportManagerOptions>;
  private messageHandlers = new Set<{ handler: (data: Uint8Array) => void }>();
  private statusChangeHandlers = new Set<{ handler: (status: TransportStatus) => void }>();
  private cachedStatus: TransportStatus | null = null;
  private statusDirty = true;

  constructor(options: TransportManagerOptions) {
    this.options = {
      backends: options.backends,
      autoProbeInterval: options.autoProbeInterval ?? 60_000,
      probeTimeout: options.probeTimeout ?? 5_000,
      failoverThreshold: options.failoverThreshold ?? 3,
      minProbeInterval: options.minProbeInterval ?? 30_000,
    };

    // Register backends
    for (const backend of options.backends) {
      this.backends.set(backend.id, backend);
      // Wire backend status changes
      backend.onStatusChange = (s) => {
        this.handleBackendStatusChange(backend.id, s);
      };
      backend.onMessage = (data) => {
        this.handleIncomingMessage(data);
      };
    }

    // Select initial backend (highest priority available)
    this.currentBackend = this.selectBestBackend()?.id ?? null;
    this.markStatusDirty();
  }

  /**
   * Get current transport status.
   */
  getStatus(): TransportStatus {
    if (!this.statusDirty && this.cachedStatus) return this.cachedStatus;
    this.cachedStatus = {
      current: this.currentBackend,
      status: this.status,
      latency: this.latency,
      backends: Object.fromEntries(
        Array.from(this.backends.entries()).map(([id, backend]) => [
          id,
          {
            available: backend.isAvailable,
            blocked: backend.isBlocked,
            latency: backend.latency,
          },
        ]),
      ) as TransportStatus['backends'],
    };
    this.statusDirty = false;
    return this.cachedStatus;
  }

  private markStatusDirty(): void {
    this.statusDirty = true;
    this.cachedStatus = null;
  }

  /**
   * Get all registered backends.
   */
  getBackends(): TransportBackend[] {
    return Array.from(this.backends.values());
  }

  /**
   * Connect using the current best backend.
   */
  async connect(): Promise<void> {
    const backend = this.selectBestBackend();
    if (!backend) {
      this.status = 'blocked';
      this.markStatusDirty();
      this.notifyStatusChange();
      throw new Error('No available transport backend');
    }

    await this.connectToBackend(backend.id);
    this.markStatusDirty();
  }

  /**
   * Disconnect from current backend.
   */
  async disconnect(): Promise<void> {
    if (this.currentBackend) {
      const backend = this.backends.get(this.currentBackend);
      if (backend) {
        await backend.disconnect();
      }
    }
    this.currentBackend = null;
    this.status = 'disconnected';
    this.latency = 0;
    this.markStatusDirty();
    this.notifyStatusChange();
  }

  /**
   * Send data through the current backend.
   */
  async send(data: Uint8Array): Promise<void> {
    if (!this.currentBackend) {
      throw new Error('No active transport backend');
    }
    if (this.status !== 'connected') {
      throw new Error('Transport is not connected');
    }

    let backend = this.backends.get(this.currentBackend);
    if (!backend || backend.isBlocked || !backend.isAvailable) {
      // Fail over first, then resolve the backend again. The pre-failover
      // reference is no longer valid once currentBackend has changed.
      await this.failover();
      backend = this.currentBackend ? this.backends.get(this.currentBackend) : undefined;
      if (!backend || backend.isBlocked || !backend.isAvailable) {
        throw new Error('No available transport backend after failover');
      }
    }

    try {
      await backend.send(data);
      this.consecutiveFailures = 0;
      this.markStatusDirty();
    } catch (err) {
      this.consecutiveFailures++;
      if (this.consecutiveFailures >= this.options.failoverThreshold) {
        await this.failover();
      }
      throw err;
    }
  }

  /**
   * Manually select a transport backend.
   */
  async selectBackend(id: TransportType): Promise<void> {
    const backend = this.backends.get(id);
    if (!backend) {
      throw new Error(`Unknown transport backend: ${id}`);
    }
    if (backend.isBlocked || !backend.isAvailable) {
      throw new Error(`Transport backend ${id} is not available`);
    }

    await this.disconnect();
    await this.connectToBackend(id);
  }

  /**
   * Probe all backends to measure latency and availability.
   */
  async probeAllBackends(): Promise<void> {
    const now = Date.now();
    const promises = Array.from(this.backends.values()).map(async (backend) => {
      // Never disconnect the active backend just to measure its latency.
      // Active transports report liveness through their own status callbacks.
      if (backend.id === this.currentBackend && this.status === 'connected') return;

      // Skip backends probed recently to avoid redundant radio wakeups.
      if (
        backend.lastProbe !== null &&
        now - backend.lastProbe < this.options.minProbeInterval
      ) {
        return;
      }
      const start = Date.now();
      try {
        // Simple probe - try to connect and measure latency
        await backend.connect();
        await backend.disconnect();
        backend.latency = Date.now() - start;
        backend.lastProbe = Date.now();
        backend.isBlocked = false;
        backend.isAvailable = true;
      } catch {
        backend.isBlocked = true;
        backend.isAvailable = false;
        backend.latency = 0;
        backend.lastProbe = Date.now();
      }
    });

    await Promise.all(promises);
    this.selectBestBackend();
    this.markStatusDirty();
  }

  /**
   * Register a message handler for incoming transport payloads.
   *
   * The returned function removes only this registration and is safe to call
   * more than once. Keeping registrations distinct allows the same callback
   * to be subscribed independently by multiple lifecycle owners.
   */
  onMessage(handler: (data: Uint8Array) => void): () => void {
    const subscription = { handler };
    this.messageHandlers.add(subscription);
    return () => {
      this.messageHandlers.delete(subscription);
    };
  }

  /**
   * Register a transport-status handler and return its lifecycle cleanup.
   */
  onStatusChange(handler: (status: TransportStatus) => void): () => void {
    const subscription = { handler };
    this.statusChangeHandlers.add(subscription);
    return () => {
      this.statusChangeHandlers.delete(subscription);
    };
  }

  /**
   * Start automatic probing.
   */
  startProbing(): void {
    if (this.probeTimer) clearInterval(this.probeTimer);
    this.probeTimer = setInterval(() => {
      this.probeAllBackends();
    }, this.options.autoProbeInterval);
  }

  /**
   * Stop automatic probing.
   */
  stopProbing(): void {
    if (this.probeTimer) {
      clearInterval(this.probeTimer);
      this.probeTimer = null;
    }
  }

  /**
   * Manually trigger a failover to the next best backend.
   */
  async failover(): Promise<void> {
    const current = this.currentBackend;
    const available = this.getAvailableBackends().filter(
      (b) => b.id !== current,
    );

    if (available.length === 0) {
      this.status = 'blocked';
      this.markStatusDirty();
      this.notifyStatusChange();
      return;
    }

    // Sort by priority (lower = better)
    available.sort((a, b) => a.priority - b.priority);
    const next = available[0];

    await this.disconnect();
    await this.connectToBackend(next.id);
    this.markStatusDirty();
    this.notifyStatusChange();
  }

  private selectBestBackend(): TransportBackend | null {
    const available = this.getAvailableBackends();
    if (available.length === 0) return null;

    available.sort((a, b) => a.priority - b.priority);
    return available[0];
  }

  private getAvailableBackends(): TransportBackend[] {
    return Array.from(this.backends.values()).filter(
      (b) => b.isAvailable && !b.isBlocked,
    );
  }

  private async connectToBackend(id: TransportType): Promise<void> {
    const backend = this.backends.get(id);
    if (!backend) throw new Error(`Unknown backend: ${id}`);

    this.status = 'connecting';
    this.notifyStatusChange();

    try {
      await backend.connect();
      this.currentBackend = id;
      this.status = 'connected';
      this.latency = backend.latency;
      this.consecutiveFailures = 0;
      this.markStatusDirty();
      this.notifyStatusChange();
    } catch (err) {
      this.status = 'blocked';
      this.markStatusDirty();
      this.notifyStatusChange();
      throw err;
    }
  }

  private handleBackendStatusChange(id: TransportType, status: ConnectionStatus): void {
    const backend = this.backends.get(id);
    if (!backend) return;

    if (status === 'connected') {
      this.latency = backend.latency;
    }

    // If current backend disconnected or blocked, try failover
    if (id === this.currentBackend && (status === 'disconnected' || status === 'blocked')) {
      this.failover();
    }

    this.notifyStatusChange();
    this.markStatusDirty();
  }

  private handleIncomingMessage(data: Uint8Array): void {
    for (const { handler } of this.messageHandlers) {
      handler(data);
    }
  }

  private notifyStatusChange(): void {
    const status = this.getStatus();
    for (const { handler } of this.statusChangeHandlers) {
      handler(status);
    }
  }
}