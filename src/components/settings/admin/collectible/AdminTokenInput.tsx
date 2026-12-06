import React from 'react';
import { IconKey as Key } from '@tabler/icons-react';
import { Typography, NovaInput } from '../../../../lib/ui';
import type { TFunction } from 'i18next';

interface AdminTokenInputProps {
  adminToken: string;
  onChange: (value: string) => void;
  t: TFunction<'translation', undefined>;
}

export const AdminTokenInput: React.FC<AdminTokenInputProps> = ({
  adminToken,
  onChange,
  t,
}) => (
  <div className="p-3 rounded-xl bg-[var(--nova-overlay-weak)] border border-[var(--nova-border-subtle)]">
    <div className="flex items-center gap-2 mb-2">
      <span className="w-4 h-4 text-[var(--nova-text-muted)]">🔑</span>
      <Typography.Label>Admin Token</Typography.Label>
      <Typography.Caption className="text-[var(--nova-text-muted)] flex-1">
        Required for server-side series creation. Set ADMIN_TOKEN env var on server.
      </Typography.Caption>
    </div>
    <NovaInput
      type="password"
      value={adminToken}
      onChange={(e: React.ChangeEvent<HTMLInputElement>) => onChange(e.target.value)}
      placeholder="Enter admin token..."
      className="w-full"
    />
  </div>
);

export default AdminTokenInput;