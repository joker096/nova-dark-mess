import React from 'react';
import {IconExternalLink as ExternalLink, IconMapPin as MapPin, IconNavigation as Navigation, IconRadio as Radio} from '@tabler/icons-react';
import { LocationData } from '../../types/messenger';
import { useLanguage } from '../../context/LanguageContext';
import { TOUCH_TARGET } from '../../lib/ui/designTokens';

interface LocationBubbleProps {
  location: LocationData;

}

export const LocationBubble: React.FC<LocationBubbleProps> = React.memo(({ location }) => {
  const { t } = useLanguage();

  const mapUrl = `https://www.google.com/maps?q=${location.latitude},${location.longitude}`;

  const isLiveActive = location.isLive && (!location.liveUntil || location.liveUntil > Date.now());

  return (
    <div className="w-full min-w-0 max-w-sm select-none">
      {/* Map Snapshot Visual Canvas */}
      {/* A map is a dark surface in both themes: opt out of the light-theme
          colour remap so the vector streets and the marker stay readable. */}
      <div
        data-theme-preserve="dark"
        className="relative h-32 rounded-xl overflow-hidden bg-[#13141f] border border-white/10 mb-2 group shadow-lg shadow-black/60"
      >
        {/* Vector Grid & Map Lines */}
        <div className="absolute inset-0 opacity-20 bg-[radial-gradient(#ffffff_1px,transparent_1px)] [background-size:12px_12px]" />
        <svg className="absolute inset-0 w-full h-full opacity-30" xmlns="http://www.w3.org/2000/svg">
          <path d="M-10,30 Q60,50 140,20 T300,40" fill="none" stroke="#38bdf8" strokeWidth="3" />
          <path d="M40,-10 Q80,60 90,140" fill="none" stroke="#ff4e18" strokeWidth="2.5" />
          <path d="M120,-10 L160,140" fill="none" stroke="#ffffff" strokeWidth="1.5" strokeDasharray="3 3" />
          <circle cx="50%" cy="50%" r="28" fill="none" stroke="#06b6d4" strokeWidth="1" strokeDasharray="2 2" opacity="0.35" />
        </svg>

        {/* Live Badge Overlay */}
        {location.isLive && (
          <div className="absolute top-2 left-2 z-20 flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-900/90 border border-emerald-400/40 text-emerald-300 nova-caption font-bold shadow-lg shadow-emerald-500/40 backdrop-blur-md">
            <Radio className="w-3 h-3 text-emerald-400 animate-pulse" />
            <span>
              {isLiveActive
                ? t('location.liveActive', 'LIVE GPS')
                : t('location.liveEnded', 'LIVE ENDED')}
            </span>
          </div>
        )}

        {/* Center Marker */}
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          {location.isLive ? (
            <div className="relative flex items-center justify-center">
              <span className="absolute ${TOUCH_TARGET.base} rounded-full bg-emerald-500/30 animate-ping" />
              <div className="w-7 h-7 rounded-full bg-emerald-500 border-2 border-white flex items-center justify-center shadow-lg shadow-emerald-500/60">
                <Navigation className="w-3.5 h-3.5 text-white transform -rotate-45" />
              </div>
            </div>
          ) : (
            <div className="relative flex flex-col items-center">
              <div className="${TOUCH_TARGET.base} rounded-full bg-[var(--nova-accent-color,#ff4e18)] border-2 border-white flex items-center justify-center shadow-lg shadow-[var(--nova-accent-color,#ff4e18)]/60 ring-2 ring-[var(--nova-accent-color,#ff4e18)]/40 shrink-0">
                <MapPin className="w-3.5 h-3.5 text-white" />
              </div>
            </div>
          )}
        </div>

        {/* Hover overlay button to open in maps */}
        <a
          href={mapUrl}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(e) => e.stopPropagation()}
          className="absolute inset-0 z-10 bg-black/45 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center gap-1.5 text-white font-semibold text-xs backdrop-blur-sm"
        >
          <ExternalLink className="w-4 h-4 text-white" />
          <span>{t('location.openInMaps', 'Open in Maps')}</span>
        </a>
      </div>

      {/* Place Description & Action */}
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <p className="text-xs font-bold text-[var(--nova-text-primary)] truncate leading-tight">{location.title}</p>
          {location.address && (
            <p className="nova-caption text-[var(--nova-text-secondary)]/80 truncate mt-0.5">{location.address}</p>
          )}
          {location.duration && (
            <p className="nova-caption text-emerald-400 font-medium mt-0.5">
              {t('location.broadcastDuration', { duration: location.duration, defaultValue: `Sharing for ${location.duration}` })}
            </p>
          )}
        </div>

        <a
          href={mapUrl}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(e) => e.stopPropagation()}
          className="${TOUCH_TARGET.base} rounded-lg border border-[var(--nova-border-subtle)] bg-[var(--nova-surface-raised)] text-[var(--nova-text-primary)] hover:bg-[var(--nova-surface-high)] hover:text-[var(--nova-accent-color,#ff4e18)] transition-all cursor-pointer shrink-0"
          title={t('location.openInMaps', 'Open in Maps')}
          aria-label={t('location.openInMaps', 'Open in Maps')}
        >
          <ExternalLink className="w-4 h-4" />
        </a>
      </div>
    </div>
  );
});










