import React, { useState } from 'react';
import { IconShieldCheck as ShieldCheckIcon, IconLock as LockIcon, IconGlobe as GlobeIcon, IconShield as ShieldIcon, IconRoute as RouteIcon, IconBolt as BotIcon, IconVideo as VideoIcon, IconMicrophone as MicrophoneIcon, IconRecordMail as RecordIcon, IconShieldLock as TorIcon, IconRobot as RobotIcon, IconEdit as EditIcon, IconPlus as PlusIcon, IconTrash as TrashIcon } from '@tabler/icons-react';
import { SettingsSection, SettingsTile, SettingsRow, IconSegmented } from '@/components/settings/settingsPrimitives';
import { Typography, NovaButton, NovaInput, NovaSelect, NovaToggle } from '@/lib/ui';
import type { TFunction } from 'i18next';
import type { OrganizationPolicies } from '@/lib/admin/adminControls';

const POLICY_CATEGORIES = [
  { key: 'feature', label: 'Features', icon: <ShieldCheckIcon className="w-5 h-5" /> },
  { key: 'retention', label: 'Retention', icon: <LockIcon className="w-5 h-5" /> },
  { key: 'security', label: 'Security', icon: <ShieldIcon className="w-5 h-5" /> },
  { key: 'network', label: 'Network', icon: <RouteIcon className="w-5 h-5" /> },
  { key: 'bots', label: 'Bots', icon: <BotIcon className="w-5 h-5" /> },
  { key: 'calls', label: 'Calls', icon: <VideoIcon className="w-5 h-5" /> },
];

const FEATURE_POLICIES = [
  { key: 'mediaSharing', label: 'Media Sharing', description: 'Allow sharing images, videos, and files', icon: <ShieldCheckIcon className="w-4 h-4" /> },
  { key: 'voiceMessages', label: 'Voice Messages', description: 'Allow sending voice notes', icon: <MicrophoneIcon className="w-4 h-4" /> },
  { key: 'videoCalls', label: 'Video Calls', description: 'Allow video calling', icon: <VideoIcon className="w-4 h-4" /> },
  { key: 'screenSharing', label: 'Screen Sharing', description: 'Allow screen sharing during calls', icon: <GlobeIcon className="w-4 h-4" /> },
  { key: 'fileSharing', label: 'File Sharing', description: 'Allow file transfers', icon: <LockIcon className="w-4 h-4" /> },
  { key: 'locationSharing', label: 'Location Sharing', description: 'Allow sharing live location', icon: <RouteIcon className="w-4 h-4" /> },
  { key: 'pollCreation', label: 'Poll Creation', description: 'Allow creating polls', icon: <ShieldCheckIcon className="w-4 h-4" /> },
  { key: 'botInstallation', label: 'Bot Installation', description: 'Allow installing bots', icon: <RobotIcon className="w-4 h-4" /> },
  { key: 'stickers', label: 'Stickers', description: 'Allow sticker packs', icon: <ShieldCheckIcon className="w-4 h-4" /> },
  { key: 'reactions', label: 'Reactions', description: 'Allow message reactions', icon: <ShieldCheckIcon className="w-4 h-4" /> },
];

const SECURITY_POLICIES = [
  { key: 'e2eeRequired', label: 'E2EE Required', description: 'Require end-to-end encryption for all chats', icon: <LockIcon className="w-4 h-4" /> },
  { key: 'forwardingAllowed', label: 'Message Forwarding', description: 'Allow forwarding messages', icon: <ShieldCheckIcon className="w-4 h-4" /> },
  { key: 'screenshotBlocking', label: 'Screenshot Blocking', description: 'Block screenshots in chats', icon: <ShieldCheckIcon className="w-4 h-4" /> },
  { key: 'pinRequired', label: 'PIN Required', description: 'Require PIN to open app', icon: <LockIcon className="w-4 h-4" /> },
  { key: 'biometricUnlock', label: 'Biometric Unlock', description: 'Allow fingerprint/face unlock', icon: <ShieldCheckIcon className="w-4 h-4" /> },
  { key: 'autoLockTimeout', label: 'Auto Lock Timeout', description: 'Minutes before auto-lock', icon: <LockIcon className="w-4 h-4" /> },
];

const NETWORK_POLICIES = [
  { key: 'torEnabled', label: 'Tor Enabled', description: 'Route traffic through Tor', icon: <TorIcon className="w-4 h-4" /> },
  { key: 'relayRequired', label: 'Relay Required', description: 'Require relay for all connections', icon: <RouteIcon className="w-4 h-4" /> },
  { key: 'customRelayUrl', label: 'Custom Relay URL', description: 'Allow custom relay server', icon: <GlobeIcon className="w-4 h-4" /> },
  { key: 'pushNotifications', label: 'Push Notifications', description: 'Allow push notifications', icon: <ShieldCheckIcon className="w-4 h-4" /> },
];

const BOT_POLICIES = [
  { key: 'botsEnabled', label: 'Bots Enabled', description: 'Allow bot interactions', icon: <BotIcon className="w-4 h-4" /> },
  { key: 'botStoreAccess', label: 'Bot Store Access', description: 'Allow browsing bot store', icon: <ShieldCheckIcon className="w-4 h-4" /> },
  { key: 'customBots', label: 'Custom Bots', description: 'Allow installing custom bots', icon: <RobotIcon className="w-4 h-4" /> },
];

const CALL_POLICIES = [
  { key: 'callsEnabled', label: 'Calls Enabled', description: 'Allow voice and video calls', icon: <VideoIcon className="w-4 h-4" /> },
  { key: 'recordingAllowed', label: 'Call Recording', description: 'Allow recording calls', icon: <RecordIcon className="w-4 h-4" /> },
  { key: 'screenShareCalls', label: 'Screen Share in Calls', description: 'Allow screen sharing during calls', icon: <GlobeIcon className="w-4 h-4" /> },
];

interface AdminPoliciesProps {
  policies: any;
  onPolicyChange: (key: string, value: any) => void;
  t: TFunction<'translation', undefined>;
}

export const AdminPolicies: React.FC<AdminPoliciesProps> = ({
  policies,
  onPolicyChange,
  t,
}) => {
  const [activeCategory, setActiveCategory] = useState('feature');

  const renderPolicyList = (items: any[], prefix: string, title: string) => (
    <SettingsSection title={title}>
      {items.map((item) => (
        <SettingsTile
          key={item.key}
          icon={item.icon}
          label={t(`admin.policy.${item.key}`, { defaultValue: item.label })}
          description={t(`admin.policy.${item.key}.desc`, { defaultValue: item.description })}
          badge={
            <NovaToggle
              checked={policies[`${prefix}.${item.key}`] || false}
              onChange={(checked: boolean) => onPolicyChange(`${prefix}.${item.key}`, checked)}
            />
          }
          onClick={() => {}}
        />
      ))}
    </SettingsSection>
  );

  return (
    <div className="space-y-6">
      <IconSegmented
        value={activeCategory}
        onChange={setActiveCategory}
        options={POLICY_CATEGORIES.map(c => ({ value: c.key, label: c.label, icon: c.icon }))}
        ariaLabel={t('admin.policyCategories', 'Policy Categories')}
      />

      {activeCategory === 'feature' && renderPolicyList(FEATURE_POLICIES, 'features', t('admin.policyFeatures', 'Features'))}
      {activeCategory === 'retention' && (
        <SettingsSection title={t('admin.policyRetention', 'Retention')}>
          <Typography.Caption className="text-[var(--nova-text-muted)]">Retention policies are managed in the Retention section.</Typography.Caption>
        </SettingsSection>
      )}
      {activeCategory === 'security' && renderPolicyList(SECURITY_POLICIES, 'security', t('admin.policySecurity', 'Security'))}
      {activeCategory === 'network' && renderPolicyList(NETWORK_POLICIES, 'network', t('admin.policyNetwork', 'Network'))}
      {activeCategory === 'bots' && renderPolicyList(BOT_POLICIES, 'bots', t('admin.policyBots', 'Bots'))}
      {activeCategory === 'calls' && renderPolicyList(CALL_POLICIES, 'calls', t('admin.policyCalls', 'Calls'))}
    </div>
  );
};

export default AdminPolicies;