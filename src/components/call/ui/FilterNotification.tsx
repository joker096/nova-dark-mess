import React from 'react';
import { IconSparkles as Sparkles } from '@tabler/icons-react';
import { Typography } from '../../../lib/ui';
import type { TFunction } from 'i18next';

interface FilterNotificationProps {
  activeFilter: string;
  t: (key: string) => string;
}

export const FilterNotification: React.FC<FilterNotificationProps> = ({
  activeFilter,
  t,
}) => {
  if (activeFilter === 'none') return null;

  return (
    <div className="absolute top-20 left-4 z-30 bg-black/50 backdrop-blur-md border border-[var(--nova-accent-color)]/40 px-2.5 py-1 rounded-full nova-caption font-semibold text-[var(--nova-accent-color)] flex items-center gap-1.5 animate-in fade-in">
      <Sparkles className="w-3 h-3" />
      <span>Filter: {activeFilter.toUpperCase()}</span>
    </div>
  );
};

export default FilterNotification;