import React, { useState, useEffect } from 'react';
import { IconRefresh as Refresh, IconActivity as Activity } from '@tabler/icons-react';
import { Typography } from '../../lib/ui';
import { formatAdminAction, formatAdminLogTime } from '../../lib/social/groupAdminLog';
import { loadGroupAdminLog, type GroupAdminLogEntry } from '../../lib/social/groupAdminLog';
import type { TFunction } from 'i18next';

interface GroupAdminLogTabProps {
  groupId: string;
  t: TFunction<'translation', undefined>;
}

export const GroupAdminLogTab: React.FC<GroupAdminLogTabProps> = ({ groupId, t }) => {
  const [logs, setLogs] = useState<GroupAdminLogEntry[]>([]);
  const [loading, setLoading] = useState(false);

  const loadLogs = () => {
    setLoading(true);
    try {
      const loadedLogs = loadGroupAdminLog(groupId);
      setLogs(loadedLogs);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (groupId) loadLogs();
  }, [groupId]);

  return (
    <div className="flex-1 overflow-y-auto p-4 space-y-4">
      <div className="flex items-center justify-between">
        <Typography.Title size="md">{t('group.adminLog')}</Typography.Title>
        <button
          onClick={loadLogs}
          disabled={loading}
          className="px-3 py-1.5 rounded-lg bg-[var(--nova-accent-color)]/15 border border-[var(--nova-accent-color)]/30 text-[var(--nova-accent-color)] text-xs font-semibold hover:bg-[var(--nova-accent-color)]/25 disabled:opacity-50 transition cursor-pointer flex items-center gap-1.5"
        >
          <Activity className="w-3 h-3" />
          {t('common.refresh')}
        </button>
      </div>

      {logs.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <div className="w-12 h-12 rounded-full bg-[var(--nova-surface-raised)] border border-[var(--nova-border-subtle)] flex items-center justify-center text-[var(--nova-text-muted)] mb-3">
            <Activity className="w-5 h-5" />
          </div>
          <p className="text-xs font-semibold text-[var(--nova-text-primary)]">{t('group.noAdminLog')}</p>
          <p className="text-xs text-[var(--nova-text-muted)] mt-1">{t('group.noAdminLogDesc')}</p>
        </div>
      ) : (
        <div className="space-y-2 max-h-[500px] overflow-y-auto">
          {logs.slice().reverse().map((log) => (
            <div
              key={log.id}
              className="p-3 rounded-xl bg-[var(--nova-overlay-weak)] border border-[var(--nova-border-subtle)]"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <div className="w-8 h-8 rounded-full bg-[var(--nova-accent-color)]/20 flex items-center justify-center text-[var(--nova-accent-color)] shrink-0">
                    <Activity className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-[var(--nova-text-primary)] truncate">
                      {formatAdminAction(log.action, (key: string) => t(key))}
                    </p>
                    <p className="nova-caption text-[var(--nova-text-muted)] truncate">
                      {log.actorName || log.actor}
                      {log.targetName && <span className="mx-1 text-[var(--nova-text-secondary)]">→</span>}
                      {log.targetName && <span className="text-[var(--nova-text-secondary)]">{log.targetName}</span>}
                    </p>
                  </div>
                </div>
                <Typography.Caption className="shrink-0 text-[var(--nova-text-muted)]">
                  {formatAdminLogTime(log.timestamp)}
                </Typography.Caption>
              </div>
              {log.metadata && Object.keys(log.metadata).length > 0 && (
                <div className="mt-2 p-2 rounded-lg bg-[var(--nova-surface)] border border-[var(--nova-border-subtle)]">
                  <Typography.Caption className="font-semibold text-[var(--nova-text-muted)]">{t('common.details')}</Typography.Caption>
                  <pre className="mt-1 text-[10px] text-[var(--nova-text-secondary)] overflow-x-auto whitespace-pre-wrap">
                    {JSON.stringify(log.metadata, null, 2)}
                  </pre>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};