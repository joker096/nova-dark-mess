import React from 'react';
import { IconLoader2 as Loader2, IconRotate as Rotate, IconArrowDown as ArrowDown } from '@tabler/icons-react';
import type { TFunction } from 'i18next';

interface PullToRefreshProps {
  pullDistance: number;
  isPullRefreshing: boolean;
  t: TFunction<'translation', undefined>;
}

export const PullToRefresh: React.FC<PullToRefreshProps> = ({
  pullDistance,
  isPullRefreshing,
  t,
}) => {
  if (pullDistance <= 0) return null;

  return (
    <div
      className="flex items-center justify-center py-2 text-[var(--nova-text-muted)] transition"
      style={{
        transform: `translateY(${Math.max(pullDistance - 20, 0)}px)`,
      }}
    >
      {isPullRefreshing ? (
        <>
          <Loader2 className="w-5 h-5 text-[var(--nova-accent-color)] animate-spin" />
          <span className="ml-2 text-xs">
            {t("common.refreshing")}
          </span>
        </>
      ) : pullDistance > 60 ? (
        <>
          <Rotate className="w-5 h-5 text-[var(--nova-accent-color)]" />
          <span className="ml-2 text-xs">
            {t("common.releaseToRefresh")}
          </span>
        </>
      ) : (
        <>
          <ArrowDown className="w-5 h-5" />
          <span className="ml-2 text-xs">
            {t("common.pullToRefresh")}
          </span>
        </>
      )}
    </div>
  );
};