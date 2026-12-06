import React from 'react';
import { IconMapPin as MapPin, IconNavigation as Navigation, IconShare2 as Share2 } from '@tabler/icons-react';
import { LazyMedia } from '../../LazyMedia';
import type { TFunction } from 'i18next';
import type { LocationData } from '../../../types/messenger';

interface LocationBubbleProps {
  location: LocationData;
  t: TFunction<'translation', undefined>;
}

export const LocationBubble: React.FC<LocationBubbleProps> = ({
  location,
  t,
}) => {
  const staticMapUrl = (location as any).thumbnail || 
    `https://static-maps.yandex.ru/1.x/?ll=${location.longitude},${location.latitude}&size=400,200&z=15&l=map&pt=${location.longitude},${location.latitude},pm2rdm`;

  return (
    <div className="flex flex-col gap-2">
      <div className="relative aspect-video rounded-xl overflow-hidden bg-[var(--nova-overlay-weak)]">
        <LazyMedia
          src={staticMapUrl}
          alt={location.title}
          className="w-full h-full object-cover"
        />
        {location.isLive && (
          <div className="absolute top-2 left-2 flex items-center gap-1 px-2 py-0.5 rounded-full bg-red-500/90 text-white text-xs font-semibold animate-pulse">
            <span className="w-1.5 h-1.5 rounded-full bg-white" />
            <span>{t('location.live', 'Live')}</span>
          </div>
        )}
      </div>
      
      <div className="flex items-center gap-2 p-2 bg-[var(--nova-surface-raised)]/50 rounded-xl border border-[var(--nova-border-subtle)]">
        <MapPin className="w-4 h-4 text-[var(--nova-accent-color)] shrink-0" />
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium text-[var(--nova-text-primary)] truncate">{location.title}</p>
          {location.address && (
            <p className="nova-caption text-[var(--nova-text-muted)] truncate">{location.address}</p>
          )}
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            className="p-2 rounded-lg bg-[var(--nova-overlay-weak)] hover:bg-[var(--nova-overlay-medium)] text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] transition cursor-pointer"
            title={t('location.openInMaps', 'Open in Maps')}
          >
            <Navigation className="w-4 h-4" />
          </button>
          <button
            type="button"
            className="p-2 rounded-lg bg-[var(--nova-overlay-weak)] hover:bg-[var(--nova-overlay-medium)] text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] transition cursor-pointer"
            title={t('location.share', 'Share')}
          >
            <Share2 className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};