import React from 'react';
import { TrendingDown, TrendingUp } from 'lucide-react';

export interface StatCardProps {
  label: string;
  value: string;
  icon: React.ReactNode;
  color: string;
  trend?: { value: string; positive: boolean };
}

/** Compact metric card used by the channel statistics panel. */
export const StatCard: React.FC<StatCardProps> = ({ label, value, icon, color, trend }) => (
  <div className="p-4 rounded-xl bg-[var(--bg-app)] border border-[var(--border)]">
    <div className="flex items-center justify-between">
      <span className={color}>{icon}</span>
      <span className="text-[12px] font-medium text-[var(--text-tertiary)]">{label}</span>
    </div>
    <p className="mt-2 text-2xl font-bold text-[var(--text-primary)] tabular-nums">{value}</p>
    {trend && (
      <div className="mt-1.5 flex items-center gap-1">
        {trend.positive ? (
          <TrendingUp className="w-3 h-3 text-green-400" />
        ) : (
          <TrendingDown className="w-3 h-3 text-red-400" />
        )}
        <span className={`text-[11px] font-medium ${trend.positive ? 'text-green-400' : 'text-red-400'}`}>
          {trend.value}
        </span>
      </div>
    )}
  </div>
);
