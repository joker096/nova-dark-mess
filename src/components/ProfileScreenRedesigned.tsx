import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { ScrollableRow, NovaSelectableButton, NovaModal, NovaMenu } from '../lib/ui';
import {
  ArrowLeft,
  Share2,
  Edit2,
  MessageSquare,
  Phone,
  Video,
  MoreHorizontal,
  QrCode,
  FileText,
  Key,
  Link2,
  Mic,
  Check,
  Copy,
  Play,
  Pause,
  ChevronLeft,
  ChevronRight as LucideChevronRight,
  X,
  Download,
  Volume2,
  VolumeX,
  Sparkles,
  ShieldCheck,
  Camera,
  Crown,
  Settings,
  Shield,
  Bell,
  Palette,
  Database,
  Info,
  User,
  Lock,
  Eye,
  Moon,
  Sun,
  Cloud,
  Trash2,
  Pin,
  Heart,
  Star,
  Globe,
  Wifi,
  Fingerprint,
} from 'lucide-react';
import { CURRENT_USER } from '../data/mockMessengerData';
import { chatRepository } from '../lib/chats/chatRepository';
import type { ChatMessage, ContactProfile, SharedMediaItem } from '../types/messenger';
import {
  loadContactOverrides,
  saveContactOverride,
  type ContactOverride,
} from '../lib/contacts/contactOverrides';
import { VideoCallOverlay } from './VideoCallOverlay';
import { useLanguage } from '../context/LanguageContext';
import { useFocusTrap } from '../lib/ui/useFocusTrap';
import { useSecurity } from '../hooks/useSecurity';
import { useAccount } from '../hooks/useAccount';
import { NICKNAME_TOO_SHORT_ERROR } from '../lib/account/account';
import { ContactShareModal } from './ContactShareModal';
import { toDataURL } from 'qrcode';
import { buildDeepLink } from '../lib/network/deepLinks';
import {
  DeviceLinkManager,
  encodeDeviceLinkOffer,
  encodeDeviceLinkResponse,
  parseDeviceLinkOffer,
  parseDeviceLinkResponse,
} from '../lib/p2p/deviceLinking';
import { createHandle } from '../lib/crypto/handles';
import { isPremium } from '../lib/premium';
import { LazyMedia } from './LazyMedia';
import { ProfileAudioCallOverlay } from './profile/ProfileAudioCallOverlay';
import { ProfileEditScreen } from './profile/ProfileEditScreen';
import { ProfileQrCodeModal } from './profile/ProfileQrCodeModal';
import { createThumbnail } from '../lib/media/imageThumbnail';
import { triggerHaptic } from '../lib/ui/appearance';
import { MediaGallery } from './MediaGallery';
import { getProfileSettingsTarget } from './profile/settingsNavigation';

interface ProfileScreenProps {
  profileId: string;
  onBack: () => void;
  onOpenChat: () => void;
  onOpenSettings?: (targetId?: string) => void;
}

interface SettingsItem {
  key: string;
  label: string;
  description: string;
  labelKey?: string;
  descriptionKey?: string;
  action: string;
  danger?: boolean;
  icon?: React.ComponentType<React.SVGProps<SVGSVGElement>>;
  readonly?: boolean;
  external?: boolean;
}

interface SettingsSection {
  id: string;
  label: string;
  labelKey: string;
  icon: React.ComponentType<React.SVGProps<SVGSVGElement>>;
  items: SettingsItem[];
}

const SETTINGS_SECTIONS: SettingsSection[] = [
  {
    id: 'privacy',
    label: 'Privacy & Security',
    labelKey: 'profile.privacy',
    icon: Shield,
    items: [
      { key: 'appLock', label: 'App Lock', description: 'PIN, biometric, auto-lock timer', labelKey: 'privacy.appLock', descriptionKey: 'privacy.appLockDesc', action: 'appLock', icon: Lock },
      { key: 'visibility', label: 'Profile Visibility', description: 'Who can see your photo, status, last seen', labelKey: 'privacy.profileVisibility', descriptionKey: 'privacy.profileVisibilityDesc', action: 'visibility', icon: Eye },
      { key: 'readReceipts', label: 'Read Receipts', description: 'Show when you\'ve read messages', labelKey: 'privacy.readReceipts', descriptionKey: 'privacy.readReceiptsDesc', action: 'readReceipts', icon: Check },
      { key: 'blockedUsers', label: 'Blocked Users', description: 'Manage blocked contacts', labelKey: 'settings.blockedUsers', descriptionKey: 'privacy.blockedContactsDesc', action: 'blockedUsers', icon: User },
      { key: 'deviceLinking', label: 'Linked Devices', description: 'Manage linked desktop/tablet devices', labelKey: 'profile.linkedDevices', descriptionKey: 'settings.deviceLinkingDesc', action: 'deviceLinking', icon: Globe },
    ],
  },
  {
    id: 'notifications',
    label: 'Notifications',
    labelKey: 'settings.notifications',
    icon: Bell,
    items: [
      { key: 'notifyAll', label: 'All Messages', description: 'Sound, vibration, preview', labelKey: 'foldersObj.notifyAll', descriptionKey: 'settings.notifyAllDesc', action: 'notifyAll', icon: Bell },
      { key: 'notifyMentions', label: 'Mentions & Replies', description: 'Notify when mentioned or replied to', labelKey: 'foldersObj.notifyMentions', descriptionKey: 'settings.notifyMentionsDesc', action: 'notifyMentions', icon: MessageSquare },
      { key: 'notifyChannels', label: 'Channel Posts', description: 'New posts in followed channels', labelKey: 'settings.notifyChannels', descriptionKey: 'settings.notifyChannelsDesc', action: 'notifyChannels', icon: Globe },
      { key: 'notifyCalls', label: 'Calls', description: 'Incoming call alerts', labelKey: 'settings.calls', descriptionKey: 'settings.notifyCallsDesc', action: 'notifyCalls', icon: Phone },
      { key: 'privateNotifications', label: 'Private Notifications', description: 'Hide content on lock screen', labelKey: 'settings.privateNotifications', descriptionKey: 'settings.privateNotificationsDesc', action: 'privateNotifications', icon: Lock },
    ],
  },
  {
    id: 'appearance',
    label: 'Appearance',
    labelKey: 'settings.appearance',
    icon: Palette,
    items: [
      { key: 'theme', label: 'Theme', description: 'Dark, Light, System', labelKey: 'settings.theme', descriptionKey: 'settings.themeDesc', action: 'theme', icon: Moon },
      { key: 'accentColor', label: 'Accent Color', description: 'Crimson, Sapphire, Amethyst, Emerald', labelKey: 'settings.accentColor', descriptionKey: 'settings.accentColorDesc', action: 'accentColor', icon: Palette },
      { key: 'fontScale', label: 'Font Size', description: '85% - 150%', labelKey: 'settings.fontSize', descriptionKey: 'settings.fontScaleDesc', action: 'fontScale', icon: Palette },
      { key: 'chatThemes', label: 'Chat Themes', description: 'Per-chat background gradients', labelKey: 'chat.chatTheme', descriptionKey: 'settings.chatThemesDesc', action: 'chatThemes', icon: Palette },
      { key: 'animations', label: 'Animations', description: 'Reduce motion', labelKey: 'settings.animations', descriptionKey: 'settings.animationsDesc', action: 'animations', icon: Sparkles },
    ],
  },
  {
    id: 'data',
    label: 'Data & Storage',
    labelKey: 'settings.dataStorage',
    icon: Database,
    items: [
      { key: 'storageUsage', label: 'Storage Usage', description: 'Media, cache, documents', labelKey: 'settings.storageUsage', descriptionKey: 'settings.storageUsageDesc', action: 'storageUsage', icon: Database },
      { key: 'autoDownload', label: 'Auto-download Media', description: 'Wi-Fi, Mobile, Roaming', labelKey: 'settings.autoDownload', descriptionKey: 'settings.autoDownloadDesc', action: 'autoDownload', icon: Wifi },
      { key: 'clearCache', label: 'Clear Cache', description: 'Free up space', labelKey: 'settings.clearCache', descriptionKey: 'settings.clearCacheDesc', action: 'clearCache', icon: Trash2 },
      { key: 'exportData', label: 'Export Data', description: 'Download your data', labelKey: 'settings.exportMyData', descriptionKey: 'settings.exportMyDataDesc', action: 'exportData', icon: Download },
      { key: 'deleteAccount', label: 'Delete Account', description: 'Permanently remove account', labelKey: 'profile.deleteAccount', descriptionKey: 'settings.deleteAccountDesc', action: 'deleteAccount', danger: true, icon: Trash2 },
    ],
  },
  {
    id: 'about',
    label: 'About',
    labelKey: 'settings.about',
    icon: Info,
    items: [
      { key: 'version', label: 'Version', description: 'v1.0.87', labelKey: 'settings.version', action: 'version', readonly: true, icon: Info },
      { key: 'license', label: 'Licenses', description: 'Open source licenses', labelKey: 'settings.license', descriptionKey: 'settings.licenseDesc', action: 'license', icon: FileText },
      { key: 'privacyPolicy', label: 'Privacy Policy', description: 'Read our privacy policy', labelKey: 'settings.privacyPolicy', descriptionKey: 'settings.privacyPolicyDesc', action: 'privacyPolicy', external: true, icon: Shield },
      { key: 'terms', label: 'Terms of Service', description: 'Read terms of service', labelKey: 'settings.termsOfService', descriptionKey: 'settings.termsDesc', action: 'terms', external: true, icon: FileText },
      { key: 'support', label: 'Help & Support', description: 'Contact us', labelKey: 'settings.help', descriptionKey: 'settings.supportDesc', action: 'support', icon: MessageSquare },
    ],
  },
];

export function ProfileScreen({ profileId, onBack, onOpenChat, onOpenSettings }: ProfileScreenProps) {
  const { t } = useLanguage();
  const { account, updateAccount } = useAccount();
  const isOwnProfile = profileId === CURRENT_USER.id || (Boolean(account.id) && profileId === account.id);

  const emptyProfile: ContactProfile = {
    name: isOwnProfile ? account.displayName || t('common.you') : t('chat.newConversation'),
    avatar: isOwnProfile ? account.avatar ?? '' : '',
    status: isOwnProfile ? account.status ?? '' : t('common.offline'),
    phone: isOwnProfile ? account.phone ?? '' : '',
    nickname: isOwnProfile ? account.nickname ?? '' : '',
    mediaCount: 0,
    filesCount: 0,
    linksCount: 0,
    voiceCount: 0,
    mediaItems: [],
    sharedMedia: [],
  };
  const baseProfile =
    chatRepository.getProfile(profileId) ??
    (import.meta.env.PROD || isOwnProfile ? emptyProfile : chatRepository.getProfile('katie') ?? emptyProfile);
  const [contactOverride, setContactOverride] = useState<ContactOverride | null>(() =>
    isOwnProfile ? null : loadContactOverrides()[profileId] ?? null,
  );
  const profile = isOwnProfile
    ? {
        ...baseProfile,
        name: account.displayName,
        nickname: account.nickname,
        phone: account.phone,
        avatar: account.avatar,
        status: account.status,
      }
    : { ...baseProfile, ...(contactOverride ?? {}) };
  const initials = profile.name
    .split(' ')
    .map((w) => w[0])
    .filter(Boolean)
    .join('')
    .toUpperCase()
    .slice(0, 2);
  const premium = isPremium();
  const { identity, p2pManager } = useSecurity();
  const ownHandle = identity
    ? createHandle(identity.signingPublicKey, account.displayName).handle
    : null;

  const safetySource = isOwnProfile ? (identity?.fingerprint || '') : profile.nickname;
  const safetyEmoji = safetySource
    .split('')
    .map((c) => SAFETY_EMOJIS[c.charCodeAt(0) % SAFETY_EMOJIS.length])
    .slice(0, 8)
    .join(' ');
  const [activeTab, setActiveTab] = useState<'media' | 'files' | 'links' | 'voice' | 'settings'>('media');
  const [mediaFilter, setMediaFilter] = useState<'all' | 'photos' | 'videos'>('all');
  const [settingsSearch, setSettingsSearch] = useState('');
  const [expandedSettings, setExpandedSettings] = useState<string[]>(['privacy', 'notifications']);
  const profileTabsRef = useRef<HTMLDivElement>(null);
  const settingsListRef = useRef<HTMLDivElement>(null);

  // Extract shared content from conversation history
  const extractSharedContent = useCallback(() => {
    const history = chatRepository.getMessages(profileId);
    const media: SharedMediaItem[] = [];
    const files: { id: string; name: string; size: string; date: string; mimeType?: string }[] = [];
    const links: { id: string; title: string; url: string; desc: string; date: string }[] = [];
    const voice: { id: string; duration: string; date: string; url?: string }[] = [];

    history.forEach((msg, idx) => {
      const msgDate = msg.time;
      const baseId = `${profileId}-${idx}`;

      // Images
      if (msg.images && msg.images.length > 0) {
        msg.images.forEach((img, imgIdx) => {
          media.push({
            id: `${baseId}-img-${imgIdx}`,
            type: 'image',
            url: img,
            thumbnail: img,
            date: msgDate,
            monthGroup: msgDate,
            caption: msg.text,
            messageId: msg.id,
            senderId: msg.senderId,
          });
        });
      }

      // Files / Documents
      if (msg.file) {
        files.push({
          id: `${baseId}-file`,
          name: msg.file.name,
          size: msg.file.size ? `${(msg.file.size / 1024 / 1024).toFixed(1)} MB` : 'Unknown size',
          date: msgDate,
          mimeType: msg.file.mimeType,
        });
      }
      if (msg.document) {
        files.push({
          id: `${baseId}-doc`,
          name: msg.document.name,
          size: msg.document.size,
          date: msgDate,
          mimeType: msg.document.type,
        });
      }

      // Links
      if (msg.text) {
        const urlRegex = /(https?:\/\/[^\s]+)/g;
        const urls = msg.text.match(urlRegex);
        if (urls) {
          urls.forEach((url, linkIdx) => {
            const titleMatch = msg.text?.match(new RegExp(`[^.]*${url.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}[^.]*`));
            const title = titleMatch?.[0]?.trim() || url;
            links.push({
              id: `${baseId}-link-${linkIdx}`,
              title: title.length > 50 ? title.substring(0, 50) + '...' : title,
              url,
              desc: msg.text?.substring(0, 100) || '',
              date: msgDate,
            });
          });
        }
      }

      // Voice notes
      if (msg.voiceNote) {
        voice.push({
          id: `${baseId}-voice`,
          duration: msg.voiceNote.duration,
          date: msgDate,
          url: msg.voiceNote.audioUrl,
        });
      }
    });

    return { media, files, links, voice };
  }, [profileId]);

  // Get extracted content
  const { media: extractedMedia, files: extractedFiles, links: extractedLinks, voice: extractedVoice } = extractSharedContent();

  // Merge with profile.sharedMedia
  const existingUrls = new Set((profile.sharedMedia ?? []).map((item) => item.url));
  const uniqueExtractedMedia = extractedMedia.filter((item) => !existingUrls.has(item.url));
  const allMediaItems: SharedMediaItem[] = [
    ...(profile.sharedMedia ?? []),
    ...uniqueExtractedMedia,
  ];

  // Media counts
  const photosCount = allMediaItems.filter(m => m.type === 'image').length;
  const videosCount = allMediaItems.filter(m => m.type === 'video').length;

  // Filtered media
  const filteredMedia = useMemo(() => {
    if (mediaFilter === 'all') return allMediaItems;
    const typeMap: Record<'photos' | 'videos', 'image' | 'video'> = { photos: 'image', videos: 'video' };
    return allMediaItems.filter(m => m.type === typeMap[mediaFilter]);
  }, [allMediaItems, mediaFilter]);

  // Group media by month
  const groupedMedia = useMemo(() => {
    const groups: Record<string, SharedMediaItem[]> = {};
    filteredMedia.forEach(item => {
      const date = new Date(item.date);
      const monthKey = date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
      if (!groups[monthKey]) groups[monthKey] = [];
      groups[monthKey].push(item);
    });
    return groups;
  }, [filteredMedia]);

  // Settings search filter
  const filteredSettings = useMemo(() => {
    if (!settingsSearch) return SETTINGS_SECTIONS;
    const query = settingsSearch.toLowerCase();
    return SETTINGS_SECTIONS.map(section => ({
      ...section,
      items: section.items.filter(item => {
        const label = t(item.labelKey ?? `settings.${item.key}`, { defaultValue: item.label });
        const description = t(item.descriptionKey ?? `settings.${item.key}Desc`, { defaultValue: item.description });
        return `${label} ${description}`.toLowerCase().includes(query);
      }),
    })).filter(section => section.items.length > 0);
  }, [settingsSearch, t]);

  // Premium badge
  const [showQrModal, setShowQrModal] = useState(false);
  const [showCallModal, setShowCallModal] = useState<'audio' | null>(null);
  const [showVideoCall, setShowVideoCall] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [editingField, setEditingField] = useState<'nickname' | 'phone' | null>(null);
  const [phoneRevealed, setPhoneRevealed] = useState(false);
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState('');
  const [fieldDraft, setFieldDraft] = useState('');
  const [showContactEdit, setShowContactEdit] = useState(false);
  const [editingOwnProfile, setEditingOwnProfile] = useState(false);
  const [contactDraft, setContactDraft] = useState({ name: '', nickname: '', phone: '' });
  const [shareContactOpen, setShareContactOpen] = useState(false);
  const [showSafetyModal, setShowSafetyModal] = useState(false);
  const [peerSafetyInput, setPeerSafetyInput] = useState('');
  const [safetyQrUrl, setSafetyQrUrl] = useState<string | null>(null);
  const [showDeviceLinkModal, setShowDeviceLinkModal] = useState(false);
  const qrDialogRef = useFocusTrap<HTMLDivElement>(showQrModal, () => setShowQrModal(false));
  const safetyDialogRef = useFocusTrap<HTMLDivElement>(showSafetyModal, () => setShowSafetyModal(false));
  const deviceLinkDialogRef = useFocusTrap<HTMLDivElement>(showDeviceLinkModal, () => setShowDeviceLinkModal(false));
  const [deviceLinkQrUrl, setDeviceLinkQrUrl] = useState<string | null>(null);
  const [deviceLinkCode, setDeviceLinkCode] = useState('');
  const [deviceLinkUrl, setDeviceLinkUrl] = useState('');
  const deviceLinkManagerRef = useRef<DeviceLinkManager | null>(null);
  const secondaryLinkManagerRef = useRef<DeviceLinkManager | null>(null);
  const [deviceLinkMode, setDeviceLinkMode] = useState<'primary' | 'join'>('primary');
  const [deviceLinkOfferInput, setDeviceLinkOfferInput] = useState('');
  const [deviceLinkReplyInput, setDeviceLinkReplyInput] = useState('');
  const [deviceLinkReply, setDeviceLinkReply] = useState<string | null>(null);
  const [deviceLinkError, setDeviceLinkError] = useState<string | null>(null);
  const [linkedDeviceCount, setLinkedDeviceCount] = useState(0);
  const [historySyncStatus, setHistorySyncStatus] = useState<'idle' | 'syncing' | 'synced'>('idle');
  const [historySyncCount, setHistorySyncCount] = useState<{ chats: number; messages: number } | null>(null);
  const [isScanningCamera, setIsScanningCamera] = useState(false);
  const cameraVideoRef = useRef<HTMLVideoElement | null>(null);
  const cameraStreamRef = useRef<MediaStream | null>(null);
  const [avatar, setAvatar] = useState(profile.avatar);
  const [avatarLoadFailed, setAvatarLoadFailed] = useState(false);
  const [avatarMessage, setAvatarMessage] = useState('');
  const [avatarLightboxOpen, setAvatarLightboxOpen] = useState(false);
  const avatarLightboxRef = useFocusTrap<HTMLDivElement>(avatarLightboxOpen && Boolean(avatar), () => setAvatarLightboxOpen(false));
  const avatarInputRef = useRef<HTMLInputElement>(null);

  // Active Lightbox State
  const [selectedMediaIndex, setSelectedMediaIndex] = useState<number | null>(null);
  const [isVideoPlaying, setIsVideoPlaying] = useState(true);
  const [isMuted, setIsMuted] = useState(false);
  const [mediaToast, setMediaToast] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const stopCameraScan = () => {
    if (cameraStreamRef.current) {
      cameraStreamRef.current.getTracks().forEach((track) => track.stop());
      cameraStreamRef.current = null;
    }
    setIsScanningCamera(false);
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (editingOwnProfile) setEditingOwnProfile(false);
      else if (showQrModal) setShowQrModal(false);
      else if (showSafetyModal) setShowSafetyModal(false);
      else if (showDeviceLinkModal) {
        stopCameraScan();
        setShowDeviceLinkModal(false);
      } else if (showContactEdit) setShowContactEdit(false);
      else if (avatarLightboxOpen) setAvatarLightboxOpen(false);
      else if (selectedMediaIndex !== null) setSelectedMediaIndex(null);
      else if (showVideoCall) setShowVideoCall(false);
      else if (showCallModal) setShowCallModal(null);
      else if (activeTab === 'settings' && settingsSearch) setSettingsSearch('');
      else onBack();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [editingOwnProfile, showQrModal, showSafetyModal, showDeviceLinkModal, showContactEdit, avatarLightboxOpen, selectedMediaIndex, showVideoCall, showCallModal, activeTab, settingsSearch, onBack]);

  // Scroll to top when tab changes
  useEffect(() => {
    if (activeTab === 'settings') {
      settingsListRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [activeTab]);

  const triggerToast = (msg: string) => {
    setMediaToast(msg);
    setTimeout(() => setMediaToast(null), 2000);
  };

  const copyToClipboard = (text: string, _key: string, toastMsg: string) => {
    navigator.clipboard.writeText(text).then(() => triggerToast(toastMsg));
  };

  const openContactEdit = () => {
    setContactDraft({
      name: profile.name,
      nickname: profile.nickname || '',
      phone: profile.phone || '',
    });
    setShowContactEdit(true);
  };

  const updateAvatarEverywhere = (value: string) => {
    setAvatar(value);
    setAvatarLoadFailed(false);
    setAvatarMessage('');
    if (isOwnProfile) {
      try {
        updateAccount({ avatar: value });
      } catch (error) {
        setAvatarMessage(
          error instanceof Error ? error.message : t('profile.avatarSaveFailed', { defaultValue: 'Could not save the photo.' }),
        );
      }
      return;
    }
    saveContactOverride(profileId, { avatar: value });
    setContactOverride((prev) => ({ ...prev, avatar: value }));
  };

  const handleAvatarFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setAvatarMessage(t('profile.avatarChooseImage', { defaultValue: 'Choose an image file.' }));
      return;
    }
    setAvatarMessage(t('profile.avatarProcessing', { defaultValue: 'Preparing photo…' }));
    void createThumbnail(file, { maxWidth: 512, maxHeight: 512, quality: 0.85 })
      .then((dataUrl) => updateAvatarEverywhere(dataUrl))
      .catch(() =>
        setAvatarMessage(t('profile.avatarSaveFailed', { defaultValue: 'Could not save the photo.' })),
      );
  };

  const handleRemoveAvatar = () => {
    updateAvatarEverywhere('');
  };

  // Render Functions
  const renderPremiumCard = () => (
    <div className="relative px-4 pb-6">
      {/* Avatar */}
      <div className="relative mx-auto mb-4">
        <div className="relative w-24 h-24 mx-auto">
          {avatar ? (
            <img
              src={avatar}
              alt={profile.name}
              className="w-full h-full rounded-full object-cover ring-4 ring-[var(--bg-app)] shadow-xl"
            />
          ) : (
            <div className="w-full h-full rounded-full bg-gradient-to-br from-[var(--chat-theme-default-from)] to-[var(--chat-theme-default-to)] flex items-center justify-center text-[var(--text-on-accent)] font-bold text-3xl shadow-xl ring-4 ring-[var(--bg-app)]">
              {initials}
            </div>
          )}
          {premium && (
            <div className="absolute -top-1 -left-1 w-7 h-7 rounded-full bg-amber-400 flex items-center justify-center ring-2 ring-[var(--bg-app)] shadow-lg">
              <Crown className="w-4 h-4 text-[var(--bg-app)]" />
            </div>
          )}
          {isOwnProfile && (
            <label className="absolute bottom-0 right-0 w-10 h-10 rounded-full bg-[var(--nova-accent-color)]/95 text-[var(--text-on-accent)] flex items-center justify-center shadow-lg cursor-pointer border-2 border-[var(--bg-app)] transition hover:scale-105 active:scale-95">
              <input
                ref={avatarInputRef}
                type="file"
                accept="image/*"
                data-testid="avatar-input"
                aria-label={t('profile.changeAvatar')}
                title={t('profile.changeAvatar')}
                onChange={handleAvatarFileChange}
                className="sr-only"
              />
              <Camera className="w-4 h-4" />
            </label>
          )}
        </div>

        {isOwnProfile && avatarMessage && (
          <p role="status" className="mt-2 text-center text-xs text-[var(--nova-accent-color)] max-w-[240px]">
            {avatarMessage}
          </p>
        )}
      </div>

      {/* Name & Status */}
      <div className="text-center">
        {editingName ? (
          <div className="flex items-center justify-center gap-1.5">
            <input
              value={nameDraft}
              onChange={(e) => setNameDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  const next = nameDraft.trim();
                  if (next) updateAccount({ displayName: next });
                  setEditingName(false);
                }
                if (e.key === 'Escape') setEditingName(false);
              }}
              autoFocus
              aria-label={t('profile.name')}
              className="w-44 px-3 py-1.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--nova-accent-color)]/50 text-sm font-semibold text-[var(--text-primary)] text-center outline-none"
            />
            <button
              type="button"
              onClick={() => {
                const next = nameDraft.trim();
                if (next) updateAccount({ displayName: next });
                setEditingName(false);
              }}
              className="p-1.5 rounded-lg bg-[var(--nova-accent-color)] text-[var(--text-on-accent)] transition hover:opacity-90"
              title={t('common.save')}
              aria-label={t('common.save')}
            >
              <Check className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setEditingName(false)}
              className="p-1.5 rounded-lg bg-[var(--bg-surface)] text-[var(--text-secondary)] transition hover:bg-[var(--bg-hover)]"
              title={t('common.cancel')}
              aria-label={t('common.cancel')}
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        ) : (
          <div className="flex items-center justify-center gap-1.5">
            <h1 className="text-2xl font-bold text-[var(--text-primary)] tracking-tight">{profile.name}</h1>
            {isOwnProfile && premium && (
              <span
                data-testid="premium-crown"
                aria-label={t('premium.active')}
                title={t('premium.active')}
                className="text-amber-300 drop-shadow"
              >
                <Crown className="w-5 h-5" />
              </span>
            )}
          </div>
        )}
        <p className="text-sm text-[var(--text-secondary)] mt-1">{profile.status || t('common.offline')}</p>
        {isOwnProfile && account.bio && (
          <p className="mx-auto mt-1 max-w-[280px] text-[13px] leading-relaxed text-[var(--text-tertiary)]">
            {account.bio}
          </p>
        )}
        {isOwnProfile && profile.nickname && (
          <p className="text-xs text-[var(--text-tertiary)] mt-0.5">@{profile.nickname.replace(/^@+/, '')}</p>
        )}
      </div>

      {/* Safety Emoji */}
      {safetyEmoji && (
        <div className="mt-3 flex items-center justify-center gap-1 flex-wrap text-lg select-none">
          {safetyEmoji.split(' ').map((emoji, i) => (
            <span key={i} className="px-1">{emoji}</span>
          ))}
        </div>
      )}

      {/* Quick Actions Row */}
      <div className="mt-5 grid grid-cols-4 gap-2 max-w-[360px] mx-auto">
        {!isOwnProfile && (
          <button
            onClick={onOpenChat}
            className="flex flex-col items-center gap-1.5 group cursor-pointer min-h-[76px] p-2"
            aria-label={t('profile.message')}
          >
            <div className="w-12 h-12 rounded-[var(--radius-xl)] bg-[var(--bg-surface)] group-hover:bg-[var(--nova-accent-color)] group-hover:shadow-lg group-hover:shadow-[var(--nova-accent-color)]/25 border border-[var(--border)] flex items-center justify-center transition duration-200 active:scale-95">
              <MessageSquare className="w-5 h-5 text-[var(--text-primary)] group-hover:text-[var(--text-on-accent)]" />
            </div>
            <span className="text-xs font-medium text-[var(--text-secondary)] group-hover:text-[var(--text-primary)] transition">
              {t('profile.message')}
            </span>
          </button>
        )}
        {!isOwnProfile && (
          <button
            onClick={() => setShowCallModal('audio')}
            className="flex flex-col items-center gap-1.5 group cursor-pointer min-h-[76px] p-2"
            aria-label={t('common.audio')}
          >
            <div className="w-12 h-12 rounded-full bg-[var(--bg-surface)] group-hover:bg-[var(--nova-accent-color)] group-hover:shadow-lg group-hover:shadow-[var(--nova-accent-color)]/25 border border-[var(--border)] flex items-center justify-center transition duration-200 active:scale-95">
              <Phone className="w-5 h-5 text-[var(--text-primary)] group-hover:text-[var(--text-on-accent)]" />
            </div>
            <span className="text-xs font-medium text-[var(--text-secondary)] group-hover:text-[var(--text-primary)] transition">
              {t('common.audio')}
            </span>
          </button>
        )}
        {!isOwnProfile && (
          <button
            onClick={() => setShowVideoCall(true)}
            className="flex flex-col items-center gap-1.5 group cursor-pointer min-h-[76px] p-2"
            aria-label={t('common.video')}
          >
            <div className="w-12 h-12 rounded-full bg-[var(--bg-surface)] group-hover:bg-[var(--nova-accent-color)] group-hover:shadow-lg group-hover:shadow-[var(--nova-accent-color)]/25 border border-[var(--border)] flex items-center justify-center transition duration-200 active:scale-95">
              <Video className="w-5 h-5 text-[var(--text-primary)] group-hover:text-[var(--text-on-accent)]" />
            </div>
            <span className="text-xs font-medium text-[var(--text-secondary)] group-hover:text-[var(--text-primary)] transition">
              {t('common.video')}
            </span>
          </button>
        )}
        <NovaMenu
          label={t('profile.contactOptions')}
          align="start"
          items={
            isOwnProfile
              ? []
              : [
                  {
                    key: 'edit',
                    label: t('profile.editContact'),
                    icon: <Edit2 />,
                    onSelect: openContactEdit,
                  },
                  {
                    key: 'share',
                    label: t('common.share'),
                    icon: <Share2 />,
                    onSelect: () => setShareContactOpen(true),
                  },
                  {
                    key: 'copy-id',
                    label: t('profile.copyId'),
                    icon: <Copy />,
                    onSelect: () => copyToClipboard(profileId, 'contact-id', t('profile.contactIdCopied')),
                  },
                ]
          }
          trigger={
            <button
              type="button"
              onClick={() => {
                if (!isOwnProfile) return;
                if (onOpenSettings) {
                  onOpenSettings();
                  return;
                }
                triggerToast(t('common.more'));
              }}
              className="flex flex-col items-center gap-1.5 group cursor-pointer min-h-[76px] p-2"
              aria-label={isOwnProfile ? t('settings.title') : t('common.more')}
              data-testid="profile-open-settings"
            >
              <div className="w-12 h-12 rounded-full bg-[var(--bg-surface)] group-hover:bg-[var(--bg-hover)] border border-[var(--border)] flex items-center justify-center transition duration-200 active:scale-95">
                <Settings className="w-5 h-5 text-[var(--text-primary)]" />
              </div>
              <span className="text-xs font-medium text-[var(--text-secondary)] group-hover:text-[var(--text-primary)] transition">
                {isOwnProfile ? t('settings.title') : t('common.more')}
              </span>
            </button>
          }
        />
      </div>
    </div>
  );

  const renderMediaTab = () => (
    <div className="space-y-4">
      {/* Sub-filters */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-1">
        <div className="flex items-center gap-1.5 bg-[var(--bg-surface)] p-1 rounded-xl border border-[var(--border)]">
          <button
            onClick={() => setMediaFilter('all')}
            className={`min-h-11 px-3 py-2 rounded-lg text-xs font-medium transition cursor-pointer ${
              mediaFilter === 'all'
                ? 'bg-[var(--bg-hover)] text-[var(--text-primary)] shadow-sm'
                : 'text-[var(--text-tertiary)] hover:text-[var(--text-primary)]'
            }`}
          >
            {t('common.all')} ({allMediaItems.length})
          </button>
          <button
            onClick={() => setMediaFilter('photos')}
            className={`px-2.5 py-1 rounded-lg text-[12px] font-medium transition cursor-pointer ${
              mediaFilter === 'photos'
                ? 'bg-[var(--bg-hover)] text-[var(--text-primary)] shadow-sm'
                : 'text-[var(--text-tertiary)] hover:text-[var(--text-primary)]'
            }`}
          >
            {t('profile.photos')} ({photosCount})
          </button>
          <button
            onClick={() => setMediaFilter('videos')}
            className={`px-2.5 py-1 rounded-lg text-[12px] font-medium transition cursor-pointer flex items-center gap-1 ${
              mediaFilter === 'videos'
                ? 'bg-[var(--bg-hover)] text-[var(--text-primary)] shadow-sm'
                : 'text-[var(--text-tertiary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Play className="w-2.5 h-2.5 fill-current" />
            {t('profile.videos')} ({videosCount})
          </button>
        </div>
        <span className="text-xs text-[var(--text-tertiary)]">{t('profile.fromChatHistory')}</span>
      </div>

      {filteredMedia.length === 0 && (
        <div data-testid="profile-media-empty" className="py-12 text-center text-[var(--text-tertiary)] text-sm">
          {t('profile.noSharedMedia')}
        </div>
      )}

      {/* Media Grouped by Month */}
      {Object.keys(groupedMedia).map((month) => (
        <div key={month} className="space-y-2">
          <div className="flex items-center justify-between px-0.5">
            <h3 className="text-[12px] font-bold text-[var(--text-tertiary)] tracking-wider uppercase">{month}</h3>
            <span className="text-[11px] text-[var(--text-tertiary)]">
              {t('profile.itemsCount', { count: groupedMedia[month].length })}
            </span>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {groupedMedia[month].map((item) => {
              const globalIndex = filteredMedia.findIndex((m) => m.id === item.id);
              return (
                <button
                  type="button"
                  key={item.id}
                  onClick={() => {
                    setSelectedMediaIndex(globalIndex);
                    setIsVideoPlaying(true);
                    triggerHaptic('selection');
                  }}
                  aria-label={item.caption || t('profile.sharedMedia')}
                  className="aspect-square rounded-[var(--radius-xl)] overflow-hidden bg-[var(--bg-surface)] border border-[var(--border)] relative group cursor-pointer active:scale-95 transition shadow-sm hover:border-[var(--nova-accent-color)]/30"
                >
                  <LazyMedia
                    src={item.type === 'video' ? item.thumbnail || item.url : item.url}
                    alt={item.caption || ''}
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                  {item.type === 'video' && (
                    <div className="absolute inset-0 flex items-center justify-center bg-black/40">
                      <Play className="w-8 h-8 text-[var(--fixed-white-100)] drop-shadow-lg" />
                    </div>
                  )}
                  {item.type === 'video' && (
                    <span className="absolute bottom-1 right-1 px-1.5 py-0.5 text-[10px] font-mono bg-black/70 text-[var(--fixed-white-100)] rounded">
                      {item.duration}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );

  const renderFilesTab = () => (
    <div className="space-y-4">
      {extractedFiles.length === 0 && (
        <div className="py-12 text-center text-[var(--text-tertiary)] text-sm">{t('profile.noSharedFiles')}</div>
      )}
      {Object.keys(
        extractedFiles.reduce((acc, file) => {
          const date = new Date(file.date);
          const monthKey = date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
          if (!acc[monthKey]) acc[monthKey] = [];
          acc[monthKey].push(file);
          return acc;
        }, {} as Record<string, typeof extractedFiles>)
      ).map((month) => (
        <div key={month} className="space-y-2">
          <div className="flex items-center justify-between px-0.5">
            <h3 className="text-[12px] font-bold text-[var(--text-tertiary)] tracking-wider uppercase">{month}</h3>
          </div>
          <div className="space-y-2">
            {extractedFiles
              .filter(f => new Date(f.date).toLocaleDateString('en-US', { month: 'long', year: 'numeric' }) === month)
              .map((file) => (
                <button
                  key={file.id}
                  type="button"
                  className="w-full flex items-center gap-3 p-3 rounded-[var(--radius-xl)] bg-[var(--bg-surface)] border border-[var(--border)] hover:border-[var(--nova-accent-color)]/30 transition cursor-pointer active:scale-[0.98]"
                >
                  <div className="w-10 h-10 rounded-xl bg-[var(--bg-hover)] flex items-center justify-center shrink-0">
                    <FileText className="w-5 h-5 text-[var(--nova-accent-color)]" />
                  </div>
                  <div className="flex-1 min-w-0 text-left">
                    <p className="text-sm font-medium text-[var(--text-primary)] truncate">{file.name}</p>
                    <p className="text-xs text-[var(--text-tertiary)] mt-0.5">{file.size} • {file.date}</p>
                  </div>
                  <Download className="w-4.5 h-4.5 text-[var(--text-tertiary)]" />
                </button>
              ))}
          </div>
        </div>
      ))}
    </div>
  );

  const renderLinksTab = () => (
    <div className="space-y-4">
      {extractedLinks.length === 0 && (
        <div className="py-12 text-center text-[var(--text-tertiary)] text-sm">{t('profile.noSharedLinks')}</div>
      )}
      {Object.keys(
        extractedLinks.reduce((acc, link) => {
          const date = new Date(link.date);
          const monthKey = date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
          if (!acc[monthKey]) acc[monthKey] = [];
          acc[monthKey].push(link);
          return acc;
        }, {} as Record<string, typeof extractedLinks>)
      ).map((month) => (
        <div key={month} className="space-y-2">
          <div className="flex items-center justify-between px-0.5">
            <h3 className="text-[12px] font-bold text-[var(--text-tertiary)] tracking-wider uppercase">{month}</h3>
          </div>
          <div className="space-y-2">
            {extractedLinks
              .filter(l => new Date(l.date).toLocaleDateString('en-US', { month: 'long', year: 'numeric' }) === month)
              .map((link) => (
                <button
                  key={link.id}
                  type="button"
                  onClick={() => {
                    window.open(link.url, '_blank');
                    triggerHaptic('light');
                  }}
                  className="w-full flex items-center gap-3 p-3 rounded-[var(--radius-xl)] bg-[var(--bg-surface)] border border-[var(--border)] hover:border-[var(--nova-accent-color)]/30 transition cursor-pointer active:scale-[0.98]"
                >
                  <div className="w-10 h-10 rounded-xl bg-[var(--bg-hover)] flex items-center justify-center shrink-0">
                    <Globe className="w-5 h-5 text-[var(--nova-accent-color)]" />
                  </div>
                  <div className="flex-1 min-w-0 text-left">
                    <p className="text-sm font-medium text-[var(--text-primary)] truncate">{link.title}</p>
                    <p className="text-xs text-[var(--text-tertiary)] mt-0.5 truncate">{link.url}</p>
                  </div>
                  <Share2 className="w-4.5 h-4.5 text-[var(--text-tertiary)]" />
                </button>
              ))}
          </div>
        </div>
      ))}
    </div>
  );

  const renderVoiceTab = () => (
    <div className="space-y-4">
      {extractedVoice.length === 0 && (
        <div className="py-12 text-center text-[var(--text-tertiary)] text-sm">{t('profile.noSharedVoice')}</div>
      )}
      {Object.keys(
        extractedVoice.reduce((acc, voice) => {
          const date = new Date(voice.date);
          const monthKey = date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
          if (!acc[monthKey]) acc[monthKey] = [];
          acc[monthKey].push(voice);
          return acc;
        }, {} as Record<string, typeof extractedVoice>)
      ).map((month) => (
        <div key={month} className="space-y-2">
          <div className="flex items-center justify-between px-0.5">
            <h3 className="text-[12px] font-bold text-[var(--text-tertiary)] tracking-wider uppercase">{month}</h3>
          </div>
          <div className="space-y-2">
            {extractedVoice
              .filter(v => new Date(v.date).toLocaleDateString('en-US', { month: 'long', year: 'numeric' }) === month)
              .map((voice) => (
                <button
                  key={voice.id}
                  type="button"
                  className="w-full flex items-center gap-3 p-3 rounded-[var(--radius-xl)] bg-[var(--bg-surface)] border border-[var(--border)] hover:border-[var(--nova-accent-color)]/30 transition cursor-pointer active:scale-[0.98]"
                >
                  <div className="w-12 h-12 rounded-xl bg-[var(--nova-accent-color)]/15 flex items-center justify-center shrink-0">
                    <svg className="w-6 h-6 text-[var(--nova-accent-color)]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" />
                      <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
                      <line x1="12" y1="19" x2="12" y2="22" />
                      <line x1="8" y1="22" x2="16" y2="22" />
                    </svg>
                  </div>
                  <div className="flex-1 min-w-0 text-left">
                    <p className="text-sm font-medium text-[var(--text-primary)]">{t('chat.voiceMessage')}</p>
                    <p className="text-xs text-[var(--text-tertiary)] mt-0.5">{voice.duration} • {voice.date}</p>
                  </div>
                  <Play className="w-4.5 h-4.5 text-[var(--nova-accent-color)]" />
                </button>
              ))}
          </div>
        </div>
      ))}
    </div>
  );

  const renderSettingsTab = () => (
    <div ref={settingsListRef} className="space-y-2">
      {/* Search */}
      <div className="relative px-4 pb-3 sticky top-0 z-10 bg-[var(--bg-app)]/80 backdrop-blur-[10px]">
        <div className="group relative flex items-center gap-2">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[var(--nova-accent-color)]/10 text-[var(--nova-accent-color)] transition-colors group-focus-within:bg-[var(--nova-accent-color)]/15">
            <Search className="h-[18px] w-[18px]" aria-hidden="true" />
          </span>
          <input
            type="search"
            value={settingsSearch}
            onChange={(e) => setSettingsSearch(e.target.value)}
            placeholder={t('settings.searchPlaceholder', 'Search settings...')}
            aria-label={t('settings.searchPlaceholder', 'Search settings...')}
            className="h-10 min-h-10 min-w-0 flex-1 appearance-none border-0 bg-[var(--bg-surface)]/50 px-4 py-1 text-[15px] font-medium leading-5 text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] focus:outline-none focus:ring-2 focus:ring-[var(--nova-accent-color)]/20 rounded-[var(--radius-xl)]"
          />
          {settingsSearch && (
            <button
              type="button"
              onClick={() => setSettingsSearch('')}
              className="absolute right-3 p-1 rounded-lg text-[var(--text-tertiary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition"
              aria-label={t('common.close')}
            >
              <X className="h-[18px] w-[18px]" />
            </button>
          )}
        </div>
      </div>

      {filteredSettings.map((section) => (
        <div key={section.id} className="border-t border-[var(--border)]">
          <button
            type="button"
            onClick={() => setExpandedSettings(prev =>
              prev.includes(section.id) ? prev.filter(s => s !== section.id) : [...prev, section.id]
            )}
            className="w-full flex items-center justify-between p-4 bg-[var(--bg-app)] hover:bg-[var(--bg-hover)] transition cursor-pointer"
            aria-expanded={expandedSettings.includes(section.id)}
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[var(--nova-accent-color)]/15 flex items-center justify-center">
                <section.icon className="w-5 h-5 text-[var(--nova-accent-color)]" />
              </div>
              <div>
                <p className="font-semibold text-[var(--text-primary)]">{t(section.labelKey, { defaultValue: section.label })}</p>
                <p className="text-xs text-[var(--text-tertiary)]">{t(settingsSearch ? 'settings.resultsCount' : 'settings.itemsCount', { count: section.items.length, defaultValue: `${section.items.length} ${settingsSearch ? 'results' : 'items'}` })}</p>
              </div>
            </div>
            <LocalChevronRight
              className={`w-5 h-5 text-[var(--text-tertiary)] transition-transform ${expandedSettings.includes(section.id) ? 'rotate-90' : ''}`}
            />
          </button>
          {expandedSettings.includes(section.id) && (
            <div className="p-4 space-y-2 bg-[var(--bg-surface)]/50 animate-in slide-in-from-top-2 duration-150">
              {section.items.map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => {
                    triggerHaptic('light');
                    if (item.action === 'deviceLinking') {
                      setShowDeviceLinkModal(true);
                      return;
                    }
                    onOpenSettings?.(getProfileSettingsTarget(item.action));
                  }}
                  className={`w-full flex items-center justify-between p-3 rounded-[var(--radius-xl)] bg-[var(--bg-app)]/50 hover:bg-[var(--bg-hover)] transition cursor-pointer ${item.danger ? 'text-[var(--danger)]' : ''}`}
                >
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-lg bg-[var(--bg-surface)] flex items-center justify-center">
                      {item.icon ? <item.icon className="w-4.5 h-4.5 text-[var(--text-secondary)]" /> : <Settings className="w-4.5 h-4.5 text-[var(--text-secondary)]" />}
                    </div>
                    <div className="text-left">
                      <p className="font-medium text-[var(--text-primary)]">{t(item.labelKey ?? `settings.${item.key}`, { defaultValue: item.label })}</p>
                      <p className="text-xs text-[var(--text-tertiary)]">{t(item.descriptionKey ?? `settings.${item.key}Desc`, { defaultValue: item.description })}</p>
                    </div>
                  </div>
                  {item.readonly && (
                    <span className="text-sm text-[var(--text-tertiary)] px-2 py-0.5 rounded-full bg-[var(--bg-surface)]">{item.description}</span>
                  )}
                  {!item.readonly && (
                    <LocalChevronRight className="w-4.5 h-4.5 text-[var(--text-tertiary)]" />
                  )}
                </button>
              ))}
            </div>
          )}
        </div>
      ))}
    </div>
  );

  const renderTabContent = () => {
    switch (activeTab) {
      case 'media':
        return renderMediaTab();
      case 'files':
        return renderFilesTab();
      case 'links':
        return renderLinksTab();
      case 'voice':
        return renderVoiceTab();
      case 'settings':
        return renderSettingsTab();
      default:
        return null;
    }
  };

  if (isOwnProfile && editingOwnProfile) {
    return (
      <ProfileEditScreen
        name={profile.name}
        nickname={profile.nickname || ''}
        status={profile.status || ''}
        bio={account.bio || ''}
        avatar={avatar}
        photos={allMediaItems.filter((item) => item.type === 'image').map((item) => item.url)}
        avatarMessage={avatarMessage}
        onBack={() => setEditingOwnProfile(false)}
        onChangeAvatar={handleAvatarFileChange}
        onRemoveAvatar={handleRemoveAvatar}
        onSave={(patch) => {
          try {
            updateAccount(patch);
            triggerToast(t('profile.profileSaved', { defaultValue: 'Profile updated' }));
          } catch (error) {
            triggerToast(error instanceof Error ? error.message : t('profile.avatarSaveFailed', { defaultValue: 'Could not save the profile.' }));
            return;
          }
          setEditingOwnProfile(false);
        }}
      />
    );
  }

  return (
    <div data-testid="profile-screen" className="flex h-full w-full flex-col bg-[var(--bg-app)]">
      {/* Header */}
      <header data-testid="profile-header" className="flex items-center justify-between px-4 py-3 border-b border-[var(--border)] shrink-0 bg-[var(--bg-app)]/80 backdrop-blur-[10px] sticky top-0 z-20">
        <button
          type="button"
          data-testid="profile-back-button"
          onClick={onBack}
          className="w-10 h-10 min-w-10 min-h-10 rounded-xl bg-[var(--bg-surface)]/90 hover:bg-[var(--bg-hover)] border border-[var(--border)] flex items-center justify-center text-[var(--text-secondary)] transition cursor-pointer active:scale-[0.96] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color)]"
          aria-label={t('common.back')}
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="text-lg font-bold text-[var(--text-primary)] tracking-tight">{isOwnProfile ? t('profile.myProfile') : t('profile.profile')}</h1>
        {isOwnProfile ? (
          <button
            type="button"
            data-testid="profile-edit-open"
            onClick={() => setEditingOwnProfile(true)}
            title={t('profile.editProfile', { defaultValue: 'Edit profile' })}
            aria-label={t('profile.editProfile', { defaultValue: 'Edit profile' })}
            className="flex h-10 w-10 min-h-10 min-w-10 items-center justify-center rounded-full bg-[var(--bg-surface)] hover:bg-[var(--bg-hover)] border border-[var(--border)] text-[var(--text-secondary)] transition cursor-pointer active:scale-[0.96]"
          >
            <Edit2 className="h-5 w-5" />
          </button>
        ) : (
          <div className="w-10" />
        )}
      </header>

      {/* Content */}
      <div data-testid="profile-scroll-content" className="flex-1 overflow-y-auto pb-24 lg:pb-4">
        <div className="px-4 pb-4">
          {renderPremiumCard()}

          {/* Tab Bar */}
          <div className="mt-4 sticky top-[56px] z-10 bg-[var(--bg-app)]/80 backdrop-blur-[10px] border-b border-[var(--border)]">
            <ScrollableRow ref={profileTabsRef} wheelScroll={true} gap="1" className="px-3 py-2" data-testid="profile-tabs">
              <NovaSelectableButton
                className="!min-h-[44px] !min-w-[44px]"
                selected={activeTab === 'media'}
                onClick={() => { setActiveTab('media'); triggerHaptic('selection'); }}
              >
                {t('common.media')}
                {allMediaItems.length > 0 && (
                  <span className={`text-[11px] px-1.5 py-0.2 rounded-full ${activeTab === 'media' ? 'bg-[var(--nova-accent-color)]/20 text-[var(--nova-accent-color)]' : 'text-[var(--text-tertiary)]'}`}>
                    {allMediaItems.length}
                  </span>
                )}
              </NovaSelectableButton>
              <NovaSelectableButton
                className="!min-h-[44px] !min-w-[44px]"
                selected={activeTab === 'files'}
                onClick={() => { setActiveTab('files'); triggerHaptic('selection'); }}
              >
                {t('common.files')}
                {extractedFiles.length > 0 && (
                  <span className={`text-[11px] px-1.5 py-0.2 rounded-full ${activeTab === 'files' ? 'bg-[var(--nova-accent-color)]/20 text-[var(--nova-accent-color)]' : 'text-[var(--text-tertiary)]'}`}>
                    {extractedFiles.length}
                  </span>
                )}
              </NovaSelectableButton>
              <NovaSelectableButton
                className="!min-h-[44px] !min-w-[44px]"
                selected={activeTab === 'links'}
                onClick={() => { setActiveTab('links'); triggerHaptic('selection'); }}
              >
                {t('common.links')}
                {extractedLinks.length > 0 && (
                  <span className={`text-[11px] px-1.5 py-0.2 rounded-full ${activeTab === 'links' ? 'bg-[var(--nova-accent-color)]/20 text-[var(--nova-accent-color)]' : 'text-[var(--text-tertiary)]'}`}>
                    {extractedLinks.length}
                  </span>
                )}
              </NovaSelectableButton>
              <NovaSelectableButton
                className="!min-h-[44px] !min-w-[44px]"
                selected={activeTab === 'voice'}
                onClick={() => { setActiveTab('voice'); triggerHaptic('selection'); }}
              >
                {t('common.voice')}
                {extractedVoice.length > 0 && (
                  <span className={`text-[11px] px-1.5 py-0.2 rounded-full ${activeTab === 'voice' ? 'bg-[var(--nova-accent-color)]/20 text-[var(--nova-accent-color)]' : 'text-[var(--text-tertiary)]'}`}>
                    {extractedVoice.length}
                  </span>
                )}
              </NovaSelectableButton>
              <NovaSelectableButton
                className="!min-h-[44px] !min-w-[44px]"
                selected={activeTab === 'settings'}
                onClick={() => { setActiveTab('settings'); triggerHaptic('selection'); }}
              >
                {t('settings.title')}
                <span className={`text-[11px] px-1.5 py-0.2 rounded-full ${activeTab === 'settings' ? 'bg-[var(--nova-accent-color)]/20 text-[var(--nova-accent-color)]' : 'text-[var(--text-tertiary)]'}`}>
                  {SETTINGS_SECTIONS.reduce((acc, s) => acc + s.items.length, 0)}
                </span>
              </NovaSelectableButton>
            </ScrollableRow>
          </div>

          {/* Tab Content */}
          <div className="pt-4 pb-20">
            {renderTabContent()}
          </div>
        </div>
      </div>

      {/* Toast */}
      {mediaToast && (
        <div
          className="fixed bottom-24 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-xl bg-[var(--bg-surface)]/95 border border-[var(--border)] text-sm font-medium text-[var(--text-primary)] shadow-xl animate-in slide-in-from-bottom-2 duration-200"
          role="status"
          aria-live="polite"
        >
          {mediaToast}
        </div>
      )}

      {/* Modals (existing ones kept for compatibility) */}
      {showQrModal && (
        <NovaModal
          ref={qrDialogRef}
          isOpen={showQrModal}
          onClose={() => setShowQrModal(false)}
          title={t('profile.myQR')}
          className="max-w-sm"
        >
          <div className="flex flex-col items-center gap-4 p-2">
            {qrDataUrl ? (
              <img src={qrDataUrl} alt="QR Code" className="w-64 h-64 rounded-xl" />
            ) : (
              <div className="w-64 h-64 rounded-xl bg-[var(--bg-surface)] flex items-center justify-center animate-pulse">
                <div className="w-8 h-8 border-4 border-[var(--nova-accent-color)] border-t-transparent rounded-full animate-spin" />
              </div>
            )}
            <p className="text-center text-sm text-[var(--text-secondary)]">{t('profile.shareQRCode')}</p>
            <div className="flex gap-2">
              <button
                type="button"
                className="flex-1 px-4 py-2 rounded-xl bg-[var(--nova-accent-color)] text-[var(--text-on-accent)] font-semibold"
                onClick={() => {}}
              >
                {t('common.share')}
              </button>
              <button
                type="button"
                className="flex-1 px-4 py-2 rounded-xl border border-[var(--border)] text-[var(--text-primary)] font-semibold"
                onClick={() => setShowQrModal(false)}
              >
                {t('common.close')}
              </button>
            </div>
          </div>
        </NovaModal>
      )}

      {showSafetyModal && (
        <NovaModal
          ref={safetyDialogRef}
          isOpen={showSafetyModal}
          onClose={() => setShowSafetyModal(false)}
          title={t('profile.safetyNumber')}
          className="max-w-sm"
        >
          <div className="p-2">
            <p className="text-center text-sm text-[var(--text-secondary)] mb-4">{t('profile.safetyNumberDesc')}</p>
            {safetyQrUrl ? (
              <img src={safetyQrUrl} alt="Safety Number QR" className="w-64 h-64 mx-auto rounded-xl" />
            ) : (
              <div className="w-64 h-64 mx-auto rounded-xl bg-[var(--bg-surface)] flex items-center justify-center animate-pulse">
                <div className="w-8 h-8 border-4 border-[var(--nova-accent-color)] border-t-transparent rounded-full animate-spin" />
              </div>
            )}
            <div className="mt-4 font-mono text-center text-lg tracking-wider text-[var(--text-primary)] bg-[var(--bg-surface)] p-4 rounded-xl">
              {safetyEmoji}
            </div>
            <p className="text-center text-xs text-[var(--text-tertiary)] mt-2">{t('profile.safetyNumberVerify')}</p>
          </div>
        </NovaModal>
      )}

      {showDeviceLinkModal && (
        <NovaModal
          ref={deviceLinkDialogRef}
          isOpen={showDeviceLinkModal}
          onClose={() => { stopCameraScan(); setShowDeviceLinkModal(false); }}
          title={t('profile.linkDevice')}
          className="max-w-sm"
        >
          <div className="p-2">
            <div className="space-y-4">
              <div className="flex items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => setDeviceLinkMode('primary')}
                  className={`flex-1 px-3 py-2 rounded-lg text-sm font-medium transition ${deviceLinkMode === 'primary' ? 'bg-[var(--nova-accent-color)] text-[var(--text-on-accent)]' : 'bg-[var(--bg-surface)] text-[var(--text-secondary)]'}`}
                >
                  {t('profile.linkDevice')}
                </button>
                <button
                  type="button"
                  onClick={() => setDeviceLinkMode('join')}
                  className={`flex-1 px-3 py-2 rounded-lg text-sm font-medium transition ${deviceLinkMode === 'join' ? 'bg-[var(--nova-accent-color)] text-[var(--text-on-accent)]' : 'bg-[var(--bg-surface)] text-[var(--text-secondary)]'}`}
                >
                  {t('profile.joinExisting')}
                </button>
              </div>
              {deviceLinkMode === 'primary' && deviceLinkQrUrl && (
                <img src={deviceLinkQrUrl} alt="Device Link QR" className="w-64 h-64 mx-auto rounded-xl" />
              )}
              {deviceLinkMode === 'join' && (
                <div className="space-y-3">
                  <input
                    type="text"
                    value={deviceLinkReplyInput}
                    onChange={(e) => setDeviceLinkReplyInput(e.target.value)}
                    placeholder={t('profile.enterLinkCode')}
                    className="w-full px-4 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border)] text-[var(--text-primary)] placeholder-[var(--text-tertiary)] focus:outline-none focus:ring-2 focus:ring-[var(--nova-accent-color)]/20"
                  />
                  <button
                    type="button"
                    onClick={() => {}}
                    className="w-full px-4 py-2 rounded-xl bg-[var(--nova-accent-color)] text-[var(--text-on-accent)] font-semibold"
                    disabled={!deviceLinkReplyInput}
                  >
                    {t('common.connect')}
                  </button>
                </div>
              )}
            </div>
          </div>
        </NovaModal>
      )}

      {showContactEdit && (
        <NovaModal
          isOpen={showContactEdit}
          onClose={() => setShowContactEdit(false)}
          title={t('profile.editContact')}
          className="max-w-sm"
        >
          <div className="p-2 space-y-4">
            <input
              value={contactDraft.name}
              onChange={(e) => setContactDraft(prev => ({ ...prev, name: e.target.value }))}
              placeholder={t('profile.name')}
              className="w-full px-4 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border)] text-[var(--text-primary)] placeholder-[var(--text-tertiary)] focus:outline-none focus:ring-2 focus:ring-[var(--nova-accent-color)]/20"
            />
            <input
              value={contactDraft.nickname}
              onChange={(e) => setContactDraft(prev => ({ ...prev, nickname: e.target.value }))}
              placeholder={t('profile.nickname')}
              className="w-full px-4 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border)] text-[var(--text-primary)] placeholder-[var(--text-tertiary)] focus:outline-none focus:ring-2 focus:ring-[var(--nova-accent-color)]/20"
            />
            <input
              value={contactDraft.phone}
              onChange={(e) => setContactDraft(prev => ({ ...prev, phone: e.target.value }))}
              placeholder={t('profile.phone')}
              inputMode="tel"
              className="w-full px-4 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border)] text-[var(--text-primary)] placeholder-[var(--text-tertiary)] focus:outline-none focus:ring-2 focus:ring-[var(--nova-accent-color)]/20"
            />
            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowContactEdit(false)}
                className="flex-1 px-4 py-2 rounded-xl border border-[var(--border)] text-[var(--text-primary)] font-semibold"
              >
                {t('common.cancel')}
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!isOwnProfile) {
                    saveContactOverride(profileId, contactDraft);
                    setContactOverride(contactDraft);
                  }
                  setShowContactEdit(false);
                  triggerToast(t('common.saved'));
                }}
                className="flex-1 px-4 py-2 rounded-xl bg-[var(--nova-accent-color)] text-[var(--text-on-accent)] font-semibold"
              >
                {t('common.save')}
              </button>
            </div>
          </div>
        </NovaModal>
      )}

      {shareContactOpen && (
        <ContactShareModal
          isOpen={shareContactOpen}
          onClose={() => setShareContactOpen(false)}
          contactId={profileId}
          contactName={profile.name}
        />
      )}

      {avatarLightboxOpen && avatar && (
        <div
          className="fixed inset-0 z-50 bg-black/95 flex items-center justify-center p-4"
          onClick={() => setAvatarLightboxOpen(false)}
        >
          <img
            src={avatar}
            alt={profile.name}
            className="max-w-full max-h-full rounded-2xl shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}

      {selectedMediaIndex !== null && (
        <MediaGallery
          items={filteredMedia}
          initialIndex={selectedMediaIndex}
          onClose={() => setSelectedMediaIndex(null)}
          onJumpToMessage={(id) => {
            setSelectedMediaIndex(null);
            // Navigate to message
          }}
          showToast={triggerToast}
        />
      )}

      {showVideoCall && (
        <VideoCallOverlay
          isOpen={showVideoCall}
          onEndCall={() => setShowVideoCall(false)}
          contactName={profile.name}
          contactAvatar={profile.avatar}
          mode="video"
        />
      )}

      {showCallModal && (
        <ProfileAudioCallOverlay
          isOpen={showCallModal === 'audio'}
          onEndCall={() => setShowCallModal(null)}
          contactName={profile.name}
          avatar={profile.avatar}
          closeLabel={t('common.endCall')}
        />
      )}
    </div>
  );
}

function Search(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg {...props} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="11" cy="11" r="8" />
      <path d="M21 21l-4.35-4.35" />
    </svg>
  );
}

function LocalChevronRight(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg {...props} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M9 18l6-6-6-6" />
    </svg>
  );
}

const SAFETY_EMOJIS = ['🟥', '🟧', '🟨', '🟩', '🟦', '🟪', '🟫', '⬛', '⬜', '🔴', '🟠', '🟡', '🟢', '🔵', '🟣', '🟤'];