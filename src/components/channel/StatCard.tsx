import React from 'react';
import { IconTrendingUp as TrendingUp, IconTrendingDown as TrendingDown } from '@tabler/icons-react';
import type { TFunction } from 'i18next';

interface StatCardProps {
  label: string;
  value: string;
  icon: React.ReactNode;
  color: string;
  trend?: { value: string; positive: boolean };
  t: TFunction<'translation', undefined>;
}

export const StatCard: React.FC<StatCardProps> = ({ label, value, icon, color, trend, t }) => (
  <div className="p-4 rounded-xl bg-[var(--nova-canvas)] border border-[var(--nova-border)]">
    <div className="flex items-center justify-between">
      <span className={color}>{icon}</span>
      <span className="nova-caption font-medium text-[var(--nova-text-tertiary)]">{label}</span>
    </div>
    <p className="mt-2 text-2xl font-bold text-[var(--nova-text-primary)] tabular-nums">{value}</p>
    {trend && (
      <div className="mt-1.5 flex items-center gap-1">
        {trend.positive ? (
          <TrendingUp className="w-3 h-3 text-green-400" />
        ) : (
          <TrendingDown className="w-3 h-3 text-red-400" />
        )}
        <span className={`nova-caption font-medium ${trend.positive ? 'text-green-400' : 'text-red-400'}`}>
          {trend.value}
        </span>
      </div>
    )}
  </div>
);