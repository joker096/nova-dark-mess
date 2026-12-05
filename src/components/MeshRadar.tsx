import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { IconActivity as Activity, IconGlobe as Globe, IconShieldExclamation as ShieldExclamation, IconLink as Link, IconMinus as Minus, IconPlus as Plus } from '@tabler/icons-react';
import { useLanguage } from '../context/LanguageContext';
import { Typography } from '../lib/ui';
import { COMPOSER_BUTTON } from '../lib/ui/composerSizes';
import { TOUCH_TARGET } from '../lib/ui/designTokens';
import { cn } from '../lib/ui/classNames';

export interface MeshNode {
  id: string;
  label: string;
  x: number;
  y: number;
  status: 'online' | 'offline' | 'relaying' | 'connecting';
  hops: number;
  latency: number;
  isLocal: boolean;
}

export interface MeshLink {
  id: string;
  from: string;
  to: string;
  status: 'active' | 'idle' | 'blocked';
  latency: number;
  bytesPerSecond: number;
}

interface MeshRadarProps {
  className?: string;
  nodes?: MeshNode[];
  links?: MeshLink[];
  autoAnimate?: boolean;
}

const DEFAULT_NODES: MeshNode[] = [
  { id: 'local', label: 'You', x: 300, y: 300, status: 'online', hops: 0, latency: 5, isLocal: true },
  { id: 'node-1', label: 'Node Alpha', x: 450, y: 200, status: 'online', hops: 1, latency: 24, isLocal: false },
  { id: 'node-2', label: 'Node Beta', x: 420, y: 420, status: 'relaying', hops: 1, latency: 31, isLocal: false },
  { id: 'node-3', label: 'Node Gamma', x: 600, y: 280, status: 'online', hops: 2, latency: 45, isLocal: false },
  { id: 'node-4', label: 'Node Delta', x: 150, y: 450, status: 'offline', hops: 3, latency: 999, isLocal: false },
  { id: 'node-5', label: 'Node Epsilon', x: 520, y: 480, status: 'connecting', hops: 2, latency: 120, isLocal: false },
];

const DEFAULT_LINKS: MeshLink[] = [
  { id: 'l1', from: 'local', to: 'node-1', status: 'active', latency: 24, bytesPerSecond: 12500 },
  { id: 'l2', from: 'local', to: 'node-2', status: 'active', latency: 31, bytesPerSecond: 8900 },
  { id: 'l3', from: 'node-1', to: 'node-3', status: 'active', latency: 45, bytesPerSecond: 6200 },
  { id: 'l4', from: 'node-2', to: 'node-5', status: 'idle', latency: 120, bytesPerSecond: 1200 },
  { id: 'l5', from: 'node-1', to: 'node-4', status: 'blocked', latency: 999, bytesPerSecond: 0 },
  { id: 'l6', from: 'node-3', to: 'node-5', status: 'active', latency: 38, bytesPerSecond: 4100 },
];

const STATUS_COLORS: Record<string, string> = {
  online: '#10b981',
  offline: '#6b7280',
  relaying: '#f59e0b',
  connecting: '#3b82f6',
};

const STATUS_BADGE_COLORS: Record<string, string> = {
  online: 'bg-[#10b981]',
  offline: 'bg-[#6b7280]',
  relaying: 'bg-[#f59e0b]',
  connecting: 'bg-[#3b82f6]',
};

const LINK_COLORS: Record<string, string> = {
  active: '#10b981',
  idle: '#f59e0b',
  blocked: '#ef4444',
};

const SCALE_STEP = 0.3;
const MAX_SCALE = 3;
const MIN_SCALE = 0.3;

export const MeshRadar: React.FC<MeshRadarProps> = ({
  className = '',
  nodes = DEFAULT_NODES,
  links = DEFAULT_LINKS,
  autoAnimate = false,
}) => {
  const { t } = useLanguage();
  const svgRef = useRef<SVGSVGElement>(null);
  const [view, setView] = useState({ x: 0, y: 0, scale: 1 });
  const [selectedNode, setSelectedNode] = useState<string | null>(null);
  const [hoveredLink, setHoveredLink] = useState<string | null>(null);
  const isDragging = useRef(false);
  const dragStart = useRef({ x: 0, y: 0 });

  const stats = useMemo(() => {
    const online = nodes.filter((n) => n.status === 'online').length;
    const offline = nodes.filter((n) => n.status === 'offline').length;
    const relaying = nodes.filter((n) => n.status === 'relaying').length;
    const connecting = nodes.filter((n) => n.status === 'connecting').length;
    const totalBps = links.reduce((sum, l) => sum + l.bytesPerSecond, 0);
    return { online, offline, relaying, connecting, totalBps };
  }, [nodes, links]);

  const setViewScale = useCallback((newScale: number, centerX: number, centerY: number) => {
    setView((prev) => {
      const nextScale = Math.min(Math.max(newScale, MIN_SCALE), MAX_SCALE);
      const scaleRatio = nextScale / prev.scale;
      return {
        scale: nextScale,
        x: centerX - (centerX - prev.x) * scaleRatio,
        y: centerY - (centerY - prev.y) * scaleRatio,
      };
    });
  }, []);

  const handleWheel = useCallback((e: WheelEvent) => {
    e.preventDefault();
    const svg = svgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    const centerX = e.clientX - rect.left;
    const centerY = e.clientY - rect.top;
    const delta = e.deltaY > 0 ? -SCALE_STEP : SCALE_STEP;
    setViewScale(view.scale + delta, centerX, centerY);
  }, [view.scale]);

  const handleDblClick = useCallback((e: React.MouseEvent<SVGSVGElement>) => {
    const svg = svgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    const centerX = e.clientX - rect.left;
    const centerY = e.clientY - rect.top;
    setViewScale(1, centerX, centerY);
    setView({ x: 0, y: 0, scale: 1 });
  }, []);

  const handlePointerDown = useCallback((e: React.PointerEvent<SVGSVGElement>) => {
    isDragging.current = true;
    dragStart.current = { x: e.clientX, y: e.clientY };
    (e.target as SVGSVGElement).setPointerCapture(e.pointerId);
  }, []);

  const handlePointerMove = useCallback((e: React.PointerEvent<SVGSVGElement>) => {
    if (!isDragging.current) return;
    const dx = e.clientX - dragStart.current.x;
    const dy = e.clientY - dragStart.current.y;
    setView((prev) => ({
      ...prev,
      x: prev.x + dx / prev.scale,
      y: prev.y + dy / prev.scale,
    }));
    dragStart.current = { x: e.clientX, y: e.clientY };
  }, []);

  const handlePointerUp = () => {
    isDragging.current = false;
  };

  const selectedNodeData = nodes.find((n) => n.id === selectedNode);
  const hoveredLinkData = links.find((l) => l.id === hoveredLink);

  const handleLinkMouseEnter = useCallback((linkId: string) => {
    setHoveredLink(linkId);
  }, []);

  const handleLinkMouseLeave = useCallback(() => {
    setHoveredLink(null);
  }, []);

  const handleNodeClick = useCallback((nodeId: string) => {
    setSelectedNode(selectedNode === nodeId ? null : nodeId);
  }, []);


  const handleLinkMouseEnterWrapper = useCallback((linkId: string) => {
    setHoveredLink(linkId);
  }, []);

  const handleLinkMouseLeaveWrapper = useCallback(() => {
    setHoveredLink(null);
  }, []);

  const handleNodeClickWrapper = useCallback((nodeId: string) => {
    setSelectedNode(selectedNode === nodeId ? null : nodeId);
  }, []);

  const STATUS_BADGE_COLORS = {
    online: 'bg-[#10b981]',
    offline: 'bg-[#6b7280]',
    relaying: 'bg-[#f59e0b]',
    connecting: 'bg-[#3b82f6]',
  };

  const STATUS_BADGE_CLASSES = {
    online: 'w-2 h-2 rounded-full bg-[#10b981]',
    offline: 'w-2 h-2 rounded-full bg-[#6b7280]',
    relaying: 'w-2 h-2 rounded-full bg-[#f59e0b]',
    connecting: 'w-2 h-2 rounded-full bg-[#3b82f6]',
  };

  return (
    <section
      className={cn('relative w-full h-[600px] rounded-2xl bg-[#0b0c10] border border-white/10 shadow-2xl shadow-black/80 overflow-hidden', className)}
    >
      {/* Header */}
      <div className="absolute inset-x-0 top-0 z-30 px-6 py-4 bg-[#12131c]/80 backdrop-blur-md border-b border-white/10 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Globe className="w-4 h-4 text-[var(--nova-accent-color,#ff4e18)]" />
          <Typography.Title size="sm" as="h2" data-testid="mesh-radar-title" className="text-white">{t('meshMap.title')}</Typography.Title>
        </div>
        {/* Zoom controls */}
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setViewScale(view.scale + SCALE_STEP, 400, 300)}
            disabled={view.scale >= MAX_SCALE}
            className={cn(TOUCH_TARGET.base, 'rounded-full flex items-center justify-center text-white/70 hover:text-white transition active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed', view.scale >= MAX_SCALE ? 'bg-white/5' : 'bg-white/10 hover:bg-white/20')}
            title={t('common.zoomIn') || 'Zoom in'}
          >
            <Plus className="w-3 h-3" />
          </button>
          <button
            type="button"
            onClick={() => setView({ scale: 1, x: 0, y: 0 })}
            className={cn(COMPOSER_BUTTON.base, 'rounded-full flex items-center justify-center nova-caption font-medium text-white/70 hover:text-white transition active:scale-95 bg-white/10 hover:bg-white/20')}
            title={t('common.zoomReset') || 'Reset zoom'}
          >
            {Math.round(view.scale * 100)}%
          </button>
          <button
            type="button"
            onClick={() => setViewScale(view.scale - SCALE_STEP, 400, 300)}
            disabled={view.scale <= MIN_SCALE}
            className={cn(TOUCH_TARGET.base, 'rounded-full flex items-center justify-center text-white/70 hover:text-white transition active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed', view.scale <= MIN_SCALE ? 'bg-white/5' : 'bg-white/10 hover:bg-white/20')}
            title={t('common.zoomOut') || 'Zoom out'}
          >
            <Minus className="w-3 h-3" />
          </button>
        </div>
        <div className="flex items-center gap-4 nova-caption text-[#8c919d]">
          <div className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-[#10b981]" />{' '}
            <span data-testid="mesh-radar-online-count">{stats.online} {t('common.online')}</span>
          </div>
          <div className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-[#f59e0b]" />{' '}
            <span data-testid="mesh-radar-relaying-count">{stats.relaying} {t('meshMap.relaying') || 'relaying'}</span>
          </div>
          <div className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-[#6b7280]" />{' '}
            <span data-testid="mesh-radar-offline-count">{stats.offline} {t('common.offline')}</span>
          </div>
          <div className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-[#3b82f6]" />{' '}
            <span data-testid="mesh-radar-connecting-count">{stats.connecting} {t('common.connecting') || 'connecting'}</span>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <span className="text-xs font-mono text-[var(--nova-accent-color,#ff4e18)]">
            {Math.round(stats.totalBps / 1000)} KB/s
          </span>
          <span className="text-xs text-[#8c919d]">{t('channel.statsThroughput') || 'throughput'}</span>
        </div>
      </div>

      {/* SVG Canvas */}
      <div className="relative w-full h-full flex items-center justify-center overflow-hidden">
        <svg
          ref={svgRef}
          className={cn('w-full h-full transition-transform duration-150 ease-out', view.scale > 1 ? 'cursor-grabbing' : 'cursor-grab')}
          viewBox="0 0 800 600"
          preserveAspectRatio="xMidYMid meet"
          onWheel={(e) => handleWheel(e.nativeEvent as WheelEvent)}
          onDoubleClick={handleDblClick}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerLeave={handlePointerUp}
          style={{ touchAction: view.scale > 1 ? 'none' : 'auto' }}
        >
          {/* Defs */}
          <defs>
            <marker id="arrowhead" markerWidth="10" markerHeight="7" refX="0" refY="3.5" orient="auto">
              <polygon points="0 0, 10 3.5, 0 7" fill="currentColor" />
            </marker>
            <filter id="glow" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="2.5" result="coloredBlur" />
              <feMerge>
                <feMergeNode in="coloredBlur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          <g transform={'translate(' + view.x + 'px, ' + view.y + 'px) scale(' + view.scale + ')'}>
            {/* Links (connections) */}
            <g className="links-layer">
              {links.map((link) => {
                const fromNode = nodes.find((n) => n.id === link.from);
                const toNode = nodes.find((n) => n.id === link.to);
                if (!fromNode || !toNode) return null;
                const isActive = link.status === 'active';
                const isHovered = hoveredLink === link.id;
                const isSelectedPath =
                  selectedNode &&
                  (link.from === selectedNode || link.to === selectedNode);

                return (
                  <line
                    key={link.id}
                    x1={fromNode.x}
                    y1={fromNode.y}
                    x2={toNode.x}
                    y2={toNode.y}
                    stroke={LINK_COLORS[link.status]}
                    strokeOpacity={isHovered || isSelectedPath ? 1 : 0.4}
                    strokeWidth={isActive ? 2 : 1.5}
                    strokeDasharray={link.status === 'idle' ? '4 4' : link.status === 'blocked' ? '8 4' : '0'}
                    className="transition-all duration-200 cursor-pointer"
                    onMouseEnter={() => handleLinkMouseEnterWrapper(link.id)}
                    onMouseLeave={handleLinkMouseLeaveWrapper}
                    onClick={() => {
                      setSelectedNode(link.from === selectedNode ? null : link.from);
                    }}
                  >
                    {isActive && (
                      <animateMotion
                        dur="2s"
                        repeatCount="indefinite"
                        path={'M ' + fromNode.x + ' ' + fromNode.y + ' L ' + toNode.x + ' ' + toNode.y}
                      />
                    )}
                  </line>
                );
              })}
            </g>

            {/* Nodes */}
            <g className="nodes-layer">
              {nodes.map((node) => {
                const isSelected = selectedNode === node.id;
                const statusColor = STATUS_COLORS[node.status];

                return (
                  <g
                    key={node.id}
                    className="cursor-pointer transition-all duration-200"
                    onClick={() => handleNodeClickWrapper(node.id)}
                  >
                    <circle
                      cx={node.x}
                      cy={node.y}
                      r={isSelected ? 14 : 10}
                      fill={statusColor}
                      stroke={isSelected ? '#ffffff' : 'rgba(255,255,255,0.2)'}
                      strokeWidth={2}
                      filter={isSelected || node.status === 'relaying' ? 'url(#glow)' : undefined}
                      className="transition-all duration-200"
                    />
                    {node.isLocal && (
                      <circle
                        cx={node.x}
                        cy={node.y}
                        r={6}
                        fill="transparent"
                        stroke={statusColor}
                        strokeWidth="2"
                        strokeDasharray="4 4"
                        className="animate-pulse"
                      />
                    )}
                    {node.status === 'relaying' && (
                      <animate
                        attributeName="r"
                        values="10;12;10"
                        dur="1.5s"
                        repeatCount="indefinite"
                      />
                    )}
                    <foreignObject x={node.x - 60} y={node.y + 18} width="120" height="24">
                      <div
                        className={cn('nova-caption font-medium whitespace-nowrap', node.status === 'offline' ? 'text-[#6b7280]' : 'text-white')}
                        data-testid={node.isLocal ? 'mesh-radar-local-node' : node.id === 'node-1' ? 'mesh-radar-node-alpha' : undefined}
                      >
                        {node.label}
                      </div>
                    </foreignObject>
                    <foreignObject x={node.x - 40} y={node.y + 40} width="80" height="16">
                      <div className="nova-caption text-[#8c919d] whitespace-nowrap">
                        {node.hops} hops • {node.latency}ms
                      </div>
                    </foreignObject>
                  </g>
                );
              })}
            </g>

            {/* Center overlay (selected node info) */}
            {selectedNodeData && (
              <g className="info-overlay">
                <rect
                  x={20}
                  y={20}
                  width={220}
                  height={120}
                  rx={8}
                  fill="#12131c"
                  stroke="rgba(255,255,255,0.1)"
                  strokeWidth={1}
                />
                <text x={30} y={45} fill="white" fontSize="14" fontWeight="bold">
                  {selectedNodeData.label}
                </text>
                <text x={30} y={65} fill="#8c919d" fontSize="11">
                  {t('meshMap.status')}: {selectedNodeData.status}
                </text>
                <text x={30} y={80} fill="#8c919d" fontSize="11">
                  {t('meshMap.hops')}: {selectedNodeData.hops} • {t('meshMap.latency')}: {selectedNodeData.latency}ms
                </text>
                <text x={30} y={95} fill="#8c919d" fontSize="11">
                  {t('meshMap.rtt')}: {selectedNodeData.latency * 2}ms
                </text>
                <text x={30} y={110} fill="#8c919d" fontSize="11">
                  {t('meshMap.bandwidth')}: {Math.round((links.find(l => l.from === selectedNodeData.id || l.to === selectedNodeData.id)?.bytesPerSecond || 0) / 1000)} KB/s
                </text>
              </g>
            )}

            {/* Hovered link info */}
            {hoveredLinkData && (
              <g className="info-overlay">
                <rect
                  x={500}
                  y={20}
                  width={280}
                  height={80}
                  rx={8}
                  fill="#12131c"
                  stroke="rgba(255,255,255,0.1)"
                  strokeWidth={1}
                />
                <text x={510} y={45} fill="white" fontSize="14" fontWeight="bold">
                  {t('meshMap.linkStatus')}: {hoveredLinkData.status}
                </text>
                <text x={510} y={65} fill="#8c919d" fontSize="11">
                  {t('meshMap.latency')}: {hoveredLinkData.latency}ms
                </text>
                <text x={510} y={80} fill="#8c919d" fontSize="11">
                  {t('channel.statsThroughput')}: {Math.round(hoveredLinkData.bytesPerSecond / 1000)} KB/s
                </text>
              </g>
            )}
          </g>
        </svg>
      </div>

      {/* Footer stats */}
      <div className="absolute inset-x-0 bottom-0 z-30 px-6 py-3 bg-[#12131c]/80 backdrop-blur-md border-t border-white/10 flex items-center justify-between nova-caption text-[#8c919d]">
        <div className="flex items-center gap-1">
          <Activity className="w-3 h-3" />
          <span data-testid="mesh-radar-mesh-nodes">{nodes.length} {t('meshMap.meshNodes') || 'mesh nodes'}</span>
        </div>
        <div className="flex items-center gap-1">
          <span data-testid="mesh-radar-active-routes">{links.filter((l) => l.status === 'active').length} {t('meshMap.activeRoutes') || 'active routes'}</span>
          <span className="text-[#6b7280]">|</span>
          <span data-testid="mesh-radar-blocked">{links.filter((l) => l.status === 'blocked').length} {t('common.blocked')}</span>
        </div>
        <div className="flex items-center gap-1">
          <ShieldExclamation className="w-3 h-3" />
          <span>{t('meshMap.e2eeMeshRouting') || 'E2EE mesh routing'}</span>
        </div>
        <div className="flex items-center gap-1">
          <Link className="w-3 h-3" />
          <span>{t('meshMap.dhtDiscoveryActive') || 'DHT discovery active'}</span>
        </div>
      </div>

      {/* Status badge */}
      <div className="absolute top-4 right-4 z-30 flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#10b981]/10 border border-[#10b981]/20 nova-caption text-[#10b981]" data-testid="mesh-radar-status-badge">
        <span className="w-1.5 h-1.5 rounded-full bg-[#10b981] animate-pulse" />
        <span>{t('meshMap.meshOnline') || 'MESH ONLINE'}</span>
      </div>
    </section>
  );
};

MeshRadar.displayName = 'MeshRadar';

export default MeshRadar;