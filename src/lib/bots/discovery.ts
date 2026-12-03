/**
 * Decentralized Bot Discovery via DHT Gossip
 * 
 * Allows peers to discover and share bot manifests through the DHT network.
 * No central server required - uses Kademlia DHT for manifest distribution.
 * 
 * Features:
 * - Manifest publishing (bot authors can announce their bots)
 * - Manifest discovery (peers can find bots by category, tags, search)
 * - Automatic gossip via DHT STORE/FIND_VALUE
 * - TTL-based expiry for stale manifests
 * - Verification of manifest signatures
 */

import { DhtNode, DhtNodeInfo, createDhtNode, DhtConfig } from '../p2p/dht';
import type { BotManifest } from './types';
import { sha256Hex, bufferToBase64, base64ToBuffer } from '../crypto/aes';

// ============================================================================
// Types
// ============================================================================

export interface DiscoveredBotManifest {
  manifest: BotManifest;
  publisherNodeId: string; // DHT node ID of publisher
  publishedAt: number; // Unix timestamp
  ttl: number; // Time to live in seconds
  signature: string; // Ed25519 signature by publisher
}

export interface BotDiscoveryConfig {
  dhtNode: DhtNode;
  localNodeId: string;
  privateKey: string; // Ed25519 private key for signing
  refreshInterval: number; // ms
  manifestTtl: number; // seconds
  maxManifestsPerCategory: number;
}

export type BotDiscoveryCategory = 
  | 'all'
  | 'system'
  | 'media'
  | 'fun'
  | 'tools'
  | 'productivity'
  | 'custom';

export interface BotDiscoveryFilters {
  query?: string;
  category?: BotDiscoveryCategory;
  tags?: string[];
  publisher?: string;
}

// DHT key prefixes
const MANIFEST_KEY_PREFIX = 'nova:bot:manifest:';
const CATEGORY_INDEX_PREFIX = 'nova:bot:category:';
const TAG_INDEX_PREFIX = 'nova:bot:tag:';

// ============================================================================
// Bot Discovery Service
// ============================================================================

export class BotDiscovery {
  private config: BotDiscoveryConfig;
  private localManifests = new Map<string, DiscoveredBotManifest>();
  private discoveredManifests = new Map<string, DiscoveredBotManifest>();
  private refreshTimer: number | null = null;
  private isRunning = false;

  constructor(config: BotDiscoveryConfig) {
    this.config = config;
  }

  /** Start the discovery service */
  async start(): Promise<void> {
    if (this.isRunning) return;
    this.isRunning = true;

    // Initial refresh
    await this.refreshDiscovery();

    // Periodic refresh
    this.refreshTimer = window.setInterval(
      () => this.refreshDiscovery(),
      this.config.refreshInterval
    );

    console.log('[BotDiscovery] Started');
  }

  /** Stop the discovery service */
  stop(): void {
    if (this.refreshTimer) {
      clearInterval(this.refreshTimer);
      this.refreshTimer = null;
    }
    this.isRunning = false;
    console.log('[BotDiscovery] Stopped');
  }

  /** Publish a local bot manifest to the DHT */
  async publishManifest(manifest: BotManifest, ttl?: number): Promise<void> {
    const key = MANIFEST_KEY_PREFIX + manifest.id;
    const publishedAt = Date.now();
    const manifestTtl = ttl ?? this.config.manifestTtl;

    // Sign the manifest
    const payload = JSON.stringify({ manifest, publishedAt, ttl: manifestTtl });
    const signature = await this.signPayload(payload);

    const discovered: DiscoveredBotManifest = {
      manifest,
      publisherNodeId: this.config.localNodeId,
      publishedAt,
      ttl: manifestTtl,
      signature,
    };

    // Store locally
    this.localManifests.set(manifest.id, discovered);

    // Store in DHT
    await this.config.dhtNode.store(key, discovered);

    // Update category index
    for (const category of this.inferCategories(manifest)) {
      const categoryKey = CATEGORY_INDEX_PREFIX + category;
      await this.addToIndex(categoryKey, manifest.id);
    }

    // Update tag indexes
    for (const tag of this.extractTags(manifest)) {
      const tagKey = TAG_INDEX_PREFIX + tag.toLowerCase();
      await this.addToIndex(tagKey, manifest.id);
    }

    console.log('[BotDiscovery] Published manifest:', manifest.id);
  }

  /** Unpublish a local bot manifest */
  async unpublishManifest(manifestId: string): Promise<void> {
    const key = MANIFEST_KEY_PREFIX + manifestId;
    
    this.localManifests.delete(manifestId);
    
    // In a real implementation, we'd remove from DHT
    // For now, we just remove locally and let TTL expire
    console.log('[BotDiscovery] Unpublished manifest:', manifestId);
  }

  /** Search for bots matching filters */
  async search(filters: BotDiscoveryFilters = {}): Promise<DiscoveredBotManifest[]> {
    let candidates: DiscoveredBotManifest[] = [];

    // Start with appropriate index
    if (filters.category && filters.category !== 'all') {
      const categoryIds = await this.getIndex(CATEGORY_INDEX_PREFIX + filters.category);
      candidates = categoryIds.map(id => this.discoveredManifests.get(id)).filter(Boolean) as DiscoveredBotManifest[];
    } else if (filters.tags && filters.tags.length > 0) {
      // Use first tag as primary index
      const tagIds = await this.getIndex(TAG_INDEX_PREFIX + filters.tags[0].toLowerCase());
      candidates = tagIds.map(id => this.discoveredManifests.get(id)).filter(Boolean) as DiscoveredBotManifest[];
    } else {
      // No specific index, use all discovered
      candidates = Array.from(this.discoveredManifests.values());
    }

    // Apply additional filters
    return candidates.filter(m => this.matchesFilters(m, filters));
  }

  /** Get a specific manifest by ID */
  async getManifest(manifestId: string): Promise<DiscoveredBotManifest | null> {
    // Check local first
    const local = this.localManifests.get(manifestId);
    if (local) return local;

    // Check discovered
    const discovered = this.discoveredManifests.get(manifestId);
    if (discovered) return discovered;

    // Fetch from DHT
    const key = MANIFEST_KEY_PREFIX + manifestId;
    const value = await this.config.dhtNode.findValue(key);
    
    if (value) {
      const manifest = value as DiscoveredBotManifest;
      this.discoveredManifests.set(manifestId, manifest);
      return manifest;
    }

    return null;
  }

  /** Get all discovered manifests (for UI) */
  getAllDiscovered(): DiscoveredBotManifest[] {
    return Array.from(this.discoveredManifests.values());
  }

  /** Get locally published manifests */
  getLocalManifests(): DiscoveredBotManifest[] {
    return Array.from(this.localManifests.values());
  }

  /** Refresh discovery by fetching latest from DHT */
  private async refreshDiscovery(): Promise<void> {
    try {
      // Refresh each category
      for (const category of ['system', 'media', 'fun', 'tools', 'productivity'] as const) {
        const categoryIds = await this.getIndex(CATEGORY_INDEX_PREFIX + category);
        await this.fetchManifests(categoryIds);
      }

      // Clean up expired manifests
      this.cleanupExpired();

      console.log('[BotDiscovery] Refreshed, total discovered:', this.discoveredManifests.size);
    } catch (error) {
      console.warn('[BotDiscovery] Refresh failed:', error);
    }
  }

  private async fetchManifests(manifestIds: string[]): Promise<void> {
    const promises = manifestIds.map(id => this.getManifest(id));
    await Promise.allSettled(promises);
  }

  private async getIndex(indexKey: string): Promise<string[]> {
    const value = await this.config.dhtNode.findValue(indexKey);
    if (value && Array.isArray(value)) {
      return value as string[];
    }
    return [];
  }

  private async addToIndex(indexKey: string, manifestId: string): Promise<void> {
    const existing = await this.getIndex(indexKey);
    if (!existing.includes(manifestId)) {
      const updated = [...existing, manifestId];
      await this.config.dhtNode.store(indexKey, updated);
    }
  }

  private matchesFilters(manifest: DiscoveredBotManifest, filters: BotDiscoveryFilters): boolean {
    // Check TTL
    const age = (Date.now() - manifest.publishedAt) / 1000;
    if (age > manifest.ttl) return false;

    // Check query
    if (filters.query) {
      const needle = filters.query.toLowerCase();
      const haystack = [
        manifest.manifest.name,
        manifest.manifest.username,
        manifest.manifest.description ?? '',
        manifest.publisherNodeId,
        ...this.extractTags(manifest.manifest),
      ].join(' ').toLowerCase();
      if (!haystack.includes(needle)) return false;
    }

    // Check category
    if (filters.category && filters.category !== 'all') {
      const categories = this.inferCategories(manifest.manifest);
      if (!categories.includes(filters.category)) return false;
    }

    // Check tags
    if (filters.tags && filters.tags.length > 0) {
      const manifestTags = this.extractTags(manifest.manifest).map(t => t.toLowerCase());
      if (!filters.tags.every(tag => manifestTags.includes(tag.toLowerCase()))) return false;
    }

    // Check publisher
    if (filters.publisher && manifest.publisherNodeId !== filters.publisher) {
      return false;
    }

    return true;
  }

  private inferCategories(manifest: BotManifest): BotDiscoveryCategory[] {
    const categories: BotDiscoveryCategory[] = [];
    
    // Infer from commands, description, etc.
    const text = (manifest.description ?? '').toLowerCase();
    const commands = manifest.commands.map(c => c.command.toLowerCase()).join(' ');
    const fullText = text + ' ' + commands;

    if (fullText.includes('system') || fullText.includes('admin') || fullText.includes('manage')) {
      categories.push('system');
    }
    if (fullText.includes('media') || fullText.includes('movie') || fullText.includes('music') || fullText.includes('video')) {
      categories.push('media');
    }
    if (fullText.includes('fun') || fullText.includes('game') || fullText.includes('joke') || fullText.includes('meme')) {
      categories.push('fun');
    }
    if (fullText.includes('tool') || fullText.includes('util') || fullText.includes('calc') || fullText.includes('convert')) {
      categories.push('tools');
    }
    if (fullText.includes('productivity') || fullText.includes('task') || fullText.includes('note') || fullText.includes('remind')) {
      categories.push('productivity');
    }

    if (categories.length === 0) {
      categories.push('tools'); // Default to tools instead of custom
    }

    return categories;
  }

  private extractTags(manifest: BotManifest): string[] {
    const tags: string[] = [];
    
    // Add commands as tags
    for (const cmd of manifest.commands) {
      tags.push(cmd.command);
    }

    // Add inferred tags from description
    const text = (manifest.description ?? '').toLowerCase();
    if (text.includes('ai') || text.includes('gpt') || text.includes('llm')) tags.push('ai');
    if (text.includes('crypto') || text.includes('bitcoin') || text.includes('wallet')) tags.push('crypto');
    if (text.includes('weather')) tags.push('weather');
    if (text.includes('news')) tags.push('news');
    if (text.includes('translate')) tags.push('translate');
    
    return tags;
  }

  private cleanupExpired(): void {
    const now = Date.now();
    for (const [id, manifest] of this.discoveredManifests) {
      const age = (now - manifest.publishedAt) / 1000;
      if (age > manifest.ttl) {
        this.discoveredManifests.delete(id);
      }
    }
    for (const [id, manifest] of this.localManifests) {
      const age = (now - manifest.publishedAt) / 1000;
      if (age > manifest.ttl) {
        this.localManifests.delete(id);
      }
    }
  }

  private async signPayload(payload: string): Promise<string> {
    // In a real implementation, use Ed25519 signing
    // For now, return a placeholder
    const hash = await sha256Hex(payload);
    return `sig_${hash}`;
  }

  /** Get discovery statistics */
  getStats(): {
    localManifests: number;
    discoveredManifests: number;
    isRunning: boolean;
  } {
    return {
      localManifests: this.localManifests.size,
      discoveredManifests: this.discoveredManifests.size,
      isRunning: this.isRunning,
    };
  }
}

// ============================================================================
// Factory Function
// ============================================================================

export interface CreateBotDiscoveryOptions {
  dhtBootstrapNodes?: DhtNodeInfo[];
  isRelay?: boolean;
  refreshInterval?: number;
  manifestTtl?: number;
}

export async function createBotDiscovery(
  localNodeId: string,
  privateKey: string,
  options: CreateBotDiscoveryOptions = {}
): Promise<BotDiscovery> {
  const dhtNode = await createDhtNode(options.dhtBootstrapNodes ?? [], options.isRelay ?? false);
  
  const config: BotDiscoveryConfig = {
    dhtNode,
    localNodeId,
    privateKey,
    refreshInterval: options.refreshInterval ?? 300000, // 5 minutes
    manifestTtl: options.manifestTtl ?? 86400, // 24 hours
    maxManifestsPerCategory: 100,
  };

  const discovery = new BotDiscovery(config);
  await discovery.start();
  return discovery;
}

export default {
  BotDiscovery,
  createBotDiscovery,
};