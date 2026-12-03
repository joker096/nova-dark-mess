import React from 'react';
import { useReducedMotion } from '../accessibility/a11y';

export type SkeletonVariant = 'text' | 'avatar' | 'bubble' | 'card' | 'button' | 'input' | 'image';

interface SkeletonProps {
  variant?: SkeletonVariant;
  width?: string | number;
  height?: string | number;
  className?: string;
  animation?: 'pulse' | 'wave' | 'none';
  count?: number;
  gap?: string;
}

const VARIANT_DEFAULTS: Record<SkeletonVariant, { width: string; height: string; borderRadius: string }> = {
  text: { width: '100%', height: '1rem', borderRadius: 'var(--nova-radius-sm, 4px)' },
  avatar: { width: '40px', height: '40px', borderRadius: '50%' },
  bubble: { width: '60%', height: '2.5rem', borderRadius: 'var(--nova-radius-card, 16px)' },
  card: { width: '100%', height: '120px', borderRadius: 'var(--nova-radius-card, 16px)' },
  button: { width: '100px', height: '40px', borderRadius: 'var(--nova-radius-field, 12px)' },
  input: { width: '100%', height: '48px', borderRadius: 'var(--nova-radius-field, 12px)' },
  image: { width: '100%', height: '200px', borderRadius: 'var(--nova-radius-media, 12px)' },
};

export function Skeleton({
  variant = 'text',
  width,
  height,
  className = '',
  animation = 'pulse',
  count = 1,
  gap = '0.75rem',
}: SkeletonProps) {
  const reducedMotion = useReducedMotion();
  const defaults = VARIANT_DEFAULTS[variant];
  const effectiveAnimation = reducedMotion ? 'none' : animation;

  const skeletonStyle: React.CSSProperties = {
    width: width ?? defaults.width,
    height: height ?? defaults.height,
    borderRadius: defaults.borderRadius,
    background: 'linear-gradient(90deg, var(--nova-overlay-medium) 25%, var(--nova-overlay-strong) 50%, var(--nova-overlay-medium) 75%)',
    backgroundSize: '200% 100%',
    animation: effectiveAnimation === 'pulse' ? 'nova-pulse 1.5s ease-in-out infinite' :
               effectiveAnimation === 'wave' ? 'nova-wave 1.5s ease-in-out infinite' : 'none',
  };

  if (count > 1) {
    return (
      <div className={`flex flex-col gap-[${gap}] ${className}`} role="status" aria-busy="true" aria-label="Loading">
        {Array.from({ length: count }, (_, i) => (
          <div key={i} style={skeletonStyle} className="nova-skeleton" />
        ))}
      </div>
    );
  }

  return <div style={skeletonStyle} className={`nova-skeleton ${className}`} role="status" aria-busy="true" aria-label="Loading" />;
}

export function MessageListSkeleton({ count = 5 }: { count?: number }) {
  return (
    <div className="flex-1 overflow-y-auto p-4 space-y-3" role="status" aria-busy="true" aria-label="Loading messages">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="max-w-[75%] animate-in fade-in-10 zoom-in-95 duration-200" style={{ animationDelay: `${i * 50}ms` }}>
          <div className="flex items-start gap-2">
            <Skeleton variant="avatar" width="36px" height="36px" className="flex-shrink-0" />
            <div className="flex-1 min-w-0 space-y-1.5">
              <div className="flex items-center gap-2">
                <Skeleton variant="text" width="80px" height="1rem" />
                <Skeleton variant="text" width="40px" height="0.75rem" />
              </div>
              <Skeleton variant="bubble" width="70%" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function ChatListSkeleton({ count = 8 }: { count?: number }) {
  return (
    <div className="flex-1 overflow-y-auto divide-y divide-[var(--nova-border-subtle)]" role="status" aria-busy="true" aria-label="Loading chats">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="flex items-center gap-3 px-4 py-3 animate-in fade-in-10 zoom-in-95 duration-200" style={{ animationDelay: `${i * 50}ms` }}>
          <Skeleton variant="avatar" width="48px" height="48px" className="flex-shrink-0" />
          <div className="flex-1 min-w-0 space-y-1">
            <div className="flex items-center justify-between">
              <Skeleton variant="text" width="100px" height="1rem" />
              <Skeleton variant="text" width="40px" height="0.75rem" />
            </div>
            <div className="flex items-center gap-2">
              <Skeleton variant="text" width="60%" height="0.875rem" />
              <Skeleton variant="avatar" width="18px" height="18px" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

/**
 * Full-screen placeholder for a lazily loaded screen: a tool row and a list of
 * rows that match the first paint of the main list, so the switch from the
 * fallback to real content does not jump.
 */
export function ScreenSkeleton() {
  return (
    <div className="flex h-full w-full flex-col bg-[var(--nova-canvas)]" role="status" aria-busy="true" aria-label="Loading screen">
      <div className="flex items-center gap-3 border-b border-[var(--nova-border)] px-4 py-3">
        <Skeleton variant="avatar" width="40px" height="40px" className="flex-shrink-0" />
        <div className="flex-1 min-w-0 space-y-1.5">
          <Skeleton variant="text" width="120px" height="1rem" />
          <Skeleton variant="text" width="64px" height="0.75rem" />
        </div>
        <Skeleton variant="button" width="40px" height="40px" className="flex-shrink-0" />
      </div>
      <ChatListSkeleton count={7} />
    </div>
  );
}

export function SettingsSkeleton({ sectionCount = 4, tilesPerSection = 3 }: { sectionCount?: number; tilesPerSection?: number }) {
  return (
    <div className="flex-1 overflow-y-auto p-6 space-y-8" role="status" aria-busy="true" aria-label="Loading settings">
      {Array.from({ length: sectionCount }, (_, si) => (
        <div key={si} className="space-y-4 animate-in fade-in-10 zoom-in-95 duration-200" style={{ animationDelay: `${si * 100}ms` }}>
          <Skeleton variant="text" width="60px" height="0.75rem" className="text-[var(--nova-text-tertiary)] uppercase tracking-wide" />
          <div className="space-y-3 rounded-2xl bg-[var(--nova-surface)] p-4">
            {Array.from({ length: tilesPerSection }, (_, ti) => (
              <div key={ti} className="flex items-center gap-3">
                <Skeleton variant="avatar" width="36px" height="36px" className="flex-shrink-0" />
                <div className="flex-1 min-w-0 space-y-1">
                  <Skeleton variant="text" width="80px" height="1rem" />
                  <Skeleton variant="text" width="120px" height="0.875rem" />
                </div>
                <Skeleton variant="button" width="52px" height="28px" className="flex-shrink-0" />
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

export function ProfileSkeleton() {
  return (
    <div className="flex flex-col items-center space-y-4 p-6" role="status" aria-busy="true" aria-label="Loading profile">
      <Skeleton variant="avatar" width="96px" height="96px" className="rounded-2xl" />
      <div className="space-y-2 w-full max-w-xs text-center">
        <Skeleton variant="text" width="120px" height="1.5rem" className="mx-auto" />
        <Skeleton variant="text" width="160px" height="1rem" className="mx-auto" />
      </div>
      <div className="flex gap-3 w-full max-w-xs">
        <Skeleton variant="button" className="flex-1" />
        <Skeleton variant="button" className="flex-1" />
      </div>
    </div>
  );
}

export function MediaGridSkeleton({ count = 6, columns = 3 }: { count?: number; columns?: number }) {
  return (
    <div
      className="grid gap-2"
      style={{ gridTemplateColumns: `repeat(${columns}, 1fr)` }}
      role="status"
      aria-busy="true"
      aria-label="Loading media"
    >
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="aspect-square rounded-xl overflow-hidden animate-in fade-in-10 zoom-in-95 duration-200" style={{ animationDelay: `${i * 50}ms` }}>
          <Skeleton variant="image" width="100%" height="100%" />
        </div>
      ))}
    </div>
  );
}

export function ComposerSkeleton() {
  return (
    <div className="flex items-end gap-2 p-4 border-t border-[var(--nova-border)] bg-[var(--nova-surface)]" role="status" aria-busy="true" aria-label="Loading composer">
      <Skeleton variant="avatar" width="36px" height="36px" className="flex-shrink-0" />
      <div className="flex-1 flex items-center gap-2">
        <Skeleton variant="input" className="flex-1" />
        <Skeleton variant="button" width="44px" height="44px" className="flex-shrink-0" />
      </div>
    </div>
  );
}

export function ChannelListSkeleton({ count = 5 }: { count?: number }) {
  return (
    <div className="flex-1 overflow-y-auto space-y-3 p-4" role="status" aria-busy="true" aria-label="Loading channels">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="rounded-xl border border-[var(--nova-border)] bg-[var(--nova-surface)] p-4 animate-in fade-in-10 zoom-in-95 duration-200" style={{ animationDelay: `${i * 50}ms` }}>
          <div className="flex items-start gap-3">
            <Skeleton variant="avatar" width="48px" height="48px" className="flex-shrink-0" />
            <div className="flex-1 min-w-0 space-y-2">
              <div className="flex items-center justify-between">
                <Skeleton variant="text" width="100px" height="1rem" />
                <Skeleton variant="text" width="50px" height="0.75rem" />
              </div>
              <Skeleton variant="text" width="80%" height="1rem" />
              <div className="flex items-center gap-3">
                <Skeleton variant="text" width="60px" height="0.875rem" />
                <Skeleton variant="text" width="60px" height="0.875rem" />
                <Skeleton variant="text" width="60px" height="0.875rem" />
              </div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export default Skeleton;