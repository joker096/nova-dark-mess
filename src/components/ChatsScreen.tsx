import React, { useState, useMemo, useRef, useEffect, forwardRef, useImperativeHandle, useCallback } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { FOLDERS_STORAGE_KEY, CHAT_SEARCH_CHIPS } from './chats/constants';
import { LazyMedia } from './LazyMedia';
import { getImportedContacts, setImportedContacts } from '../lib/contacts/importedContactsStore';
import {
  loadArchivedChatIds,
  loadPinnedChatIds,
  saveArchivedChatIds,
  savePinnedChatIds,
} from '../lib/chats/chatListState';
import { useWheelScroll } from '../lib/ui/useWheelScroll';
import { useFocusTrap } from '../lib/ui/useFocusTrap';
import { NovaContextMenu } from '../lib/ui/NovaContextMenu';
import { useAccount } from '../hooks/useAccount';
import {
  Search,
  Plus,
  Users,
  MessageSquare,
  Settings,
  Bot,
  Pin,
  X,
  FolderPlus,
  Folder,
  Clock,
  MapPin,
  Megaphone,
  Archive,
  UserPlus,
  Upload,
  Hand,
  Trash2,
  VolumeX,
  Check,
  BellOff,
  Eye,
  EyeOff,
  Lock,
  CircleHelp,
  ChevronRight,
} from 'lucide-react';
import { getAllDrafts, subscribeDraftChanges } from '../lib/messaging/drafts';
import { readFabSide, saveFabSide, FAB_SIDE_EVENT, isFabSide, type FabSide, triggerHaptic } from '../lib/ui/appearance';
import { MOCK_STORIES, registerCreatedGroups, loadCreatedGroups, saveCreatedGroups, loadCreatedGroupHistories, saveCreatedGroupHistories } from '../data/mockMessengerData';
import { chatRepository } from '../lib/chats/chatRepository';
import { getHiddenChatIds, setChatHidden } from '../lib/chats/hiddenChatsStore';
import { ChatItem, Story, MessageSearchResult, ChatFolder, ChannelInfo, StoryDraft } from '../types/messenger';
import { mergeImportedContacts, parseVCF, ParsedContact } from '../lib/contacts/vcfParser';
import { FolderModal } from './FolderModal';
import { GroupModal } from './GroupModal';
import { CommunitiesPanel } from './CommunitiesPanel';
import { StoryComposerModal } from './StoryComposerModal';
import { StoryViewer } from './StoryViewer';
import { getStoryFeed, isStoryScheduled } from '../lib/social/store';
import {
  getGroupMembership,
  getPendingJoinRequests,
  type GroupJoinRequest,
  type GroupMembership,
} from '../lib/social/groupJoinRequests';
import { isGroupAdmin, loadGroupRoles } from '../lib/social/groupRoles';
import { decideJoinRequest } from '../lib/social/joinDecisions';
import { JOIN_REQUESTS_CHANGED_EVENT } from '../lib/social/joinRequestRelay';
import { buildGlobalSearchIndex } from '../lib/search/buildSearchIndex';
import { searchGlobal } from '../lib/search/globalSearch';
import { useLanguage } from '../context/LanguageContext';
import { muteContact, getNotificationPrefs } from '../lib/notifications/notificationPrefs';
import { CHAT_READ_EVENT, loadReadChats, markChatRead } from '../lib/messaging/unread';
import { NovaChannelGlyph, NovaChatGlyph, NovaMoviesGlyph, NovaProfileGlyph } from '../lib/ui/NovaTabIcons';
import { PrimaryNavigation, type PrimaryNavItem } from './ChatsMobileNavigation';
import { NewConversationModal } from './chats/NewConversationModal';
import { CallsList } from './calls/CallsList';
import { GettingStartedModal } from './GettingStartedModal';
import { consumeGettingStartedGuide } from '../lib/gettingStarted';
import { createOrGetDirectChat, deleteDirectChat, normalizeDirectFingerprint } from '../lib/chats/directChatsStore';


function activateButtonLikeRowOnKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
  if (event.target !== event.currentTarget) return;
  if (event.key === 'Enter') {
    event.preventDefault();
    event.currentTarget.click();
  } else if (event.key === ' ') {
    // Match native button behavior: Space activates on keyup, not keydown.
    event.preventDefault();
  }
}

function activateButtonLikeRowOnKeyUp(event: React.KeyboardEvent<HTMLDivElement>) {
  if (event.target !== event.currentTarget || event.key !== ' ') return;
  event.preventDefault();
  event.currentTarget.click();
}

function buildImportedContactChatId(contact: ParsedContact): string {
  const phone = contact.phone?.replace(/[^\d+]/g, '') ?? '';
  const email = contact.email?.trim().toLowerCase() ?? '';
  const identity = phone
    ? `phone:${phone}`
    : email
      ? `email:${email}`
      : `name:${contact.name.trim().toLowerCase()}`;

  // Keep the identifier deterministic without exposing phone numbers or
  // email addresses in DOM IDs, selection state, or test attributes.
  let hash = 2166136261;
  for (let index = 0; index < identity.length; index += 1) {
    hash = Math.imul(hash ^ identity.charCodeAt(index), 16777619);
  }
  return `contact-${(hash >>> 0).toString(36)}`;
}

interface ChatsScreenProps {
  onSelectChat: (chatId: string) => void;
  onOpenChannel: (channelId?: string) => void;
  onOpenMovies?: () => void;
  onOpenProfile?: () => void;
  onOpenSettings?: () => void;
  onOpenAnonymous?: () => void;
  activeChatId?: string;
  activeNavTab?: 'chats' | 'channels' | 'movies' | 'profile';
  stories?: Story[];
  channels?: ChannelInfo[];
  localFingerprint?: string;
  now?: number;
  onCreateStory?: (draft: StoryDraft) => void;
  onDeleteStory?: (storyId: string) => void;
  onViewStory?: (storyId: string) => void;
  onToggleStoryReaction?: (storyId: string, emoji: string) => void;
  getBotSession?: () => { isBot: (id: string) => boolean };
  /** Only the currently visible responsive instance may consume first-run help. */
  showGettingStartedOnMount?: boolean;
  /** Hidden chats need a PIN; both props must be present to enable them. */
  pinEnabled?: boolean;
  onVerifyPin?: (pin: string) => Promise<boolean>;
}



export const DEFAULT_FOLDERS: ChatFolder[] = [
  {
    id: 'all',
    name: 'All',
    filterType: 'all',
    chatIds: [],
    isDefault: true,
  },
  {
    id: 'personal',
    name: 'Personal',
    filterType: 'direct',
    chatIds: ['katie', 'kurt', 'stacy', 'daniel'],
    icon: 'user',
    isDefault: true,
  },
  {
    id: 'work',
    name: 'Work',
    filterType: 'custom',
    chatIds: ['kurt', 'daniel'],
    icon: 'briefcase',
    isDefault: true,
  },
  // Channels are their own section with their own layout, so the chat list
  // keeps them under "All" instead of offering a redundant tab.
  {
    id: 'favorites',
    name: 'Favorites',
    filterType: 'custom',
    chatIds: ['katie', 'thailand'],
    icon: 'star',
    isDefault: true,
  },
  {
    id: 'archive',
    name: 'Archive',
    filterType: 'custom',
    chatIds: [],
    icon: 'archive',
    isDefault: true,
  },
];

registerCreatedGroups();

export const ChatsScreen = forwardRef<{ openFolderModal: () => void }, ChatsScreenProps>((props, ref) => {
  const {
    onSelectChat,
    onOpenChannel,
    onOpenMovies,
    onOpenProfile,
    onOpenSettings,
    onOpenAnonymous,
    activeChatId,
    activeNavTab,
    stories = MOCK_STORIES,
    channels = [],
    localFingerprint,
    now = Date.now(),
    onCreateStory,
    onDeleteStory,
    onViewStory,
    onToggleStoryReaction,
    getBotSession,
    showGettingStartedOnMount = true,
  } = props;
  const { t } = useLanguage();
  const prefersReducedMotion = useReducedMotion();
  const swipeSettleTransition = prefersReducedMotion
    ? { duration: 0 }
    : { type: 'spring' as const, stiffness: 520, damping: 42, mass: 0.52 };
  const swipeRevealTransition = prefersReducedMotion
    ? { duration: 0 }
    : { type: 'spring' as const, stiffness: 560, damping: 40, mass: 0.5 };
  const { account } = useAccount();
  const [, setDirectChatsVersion] = useState(0);
  useEffect(() => {
    const refreshDirectChats = () => setDirectChatsVersion((version) => version + 1);
    window.addEventListener('nova:direct-chats-changed', refreshDirectChats);
    return () => window.removeEventListener('nova:direct-chats-changed', refreshDirectChats);
  }, []);
  const isBotChat = (id: string) => getBotSession?.().isBot(id);
  const [readChats, setReadChats] = useState(loadReadChats);
  const [groupModalOpen, setGroupModalOpen] = useState(false);
  const [groupModalExisting, setGroupModalExisting] = useState<{
    id: string;
    name: string;
    session: any;
    members: any[];
    relayUrl: string;
  } | null>(null);
  const [groupVersion, setGroupVersion] = useState(0);

  // Message drafts auto-synced across views for one-handed convenience
  const [drafts, setDrafts] = useState<Record<string, string>>(() => getAllDrafts());
  const [isFabMenuOpen, setIsFabMenuOpen] = useState(false);
  const fabMenuDialogRef = useFocusTrap<HTMLDivElement>(isFabMenuOpen, () => setIsFabMenuOpen(false));
  // One-handed use: left-handed users reach the thumb zone on the left edge.
  const [fabSide, setFabSide] = useState<FabSide>(() => readFabSide());
  const toggleFabSide = () => {
    const next: FabSide = fabSide === 'right' ? 'left' : 'right';
    setFabSide(next);
    saveFabSide(next);
  };
  // Settings → Appearance can change the side too; mirror it live.
  useEffect(() => {
    const sync = (event: Event) => {
      const detail = (event as CustomEvent<unknown>).detail;
      setFabSide(isFabSide(detail) ? detail : readFabSide());
    };
    const syncStorage = () => setFabSide(readFabSide());
    window.addEventListener(FAB_SIDE_EVENT, sync);
    window.addEventListener('storage', syncStorage);
    return () => {
      window.removeEventListener(FAB_SIDE_EVENT, sync);
      window.removeEventListener('storage', syncStorage);
    };
  }, []);

  useEffect(() => {
    return subscribeDraftChanges(() => {
      setDrafts(getAllDrafts());
    });
  }, []);


  // Folders State with localStorage persistence
  const [folders, setFolders] = useState<ChatFolder[]>(() => {
    try {
      const saved = localStorage.getItem(FOLDERS_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      }
    } catch {
      void 0;
    }
    return DEFAULT_FOLDERS;
  });

  const [activeFolderId, setActiveFolderId] = useState<string>('all');
  const [listTab, setListTab] = useState<'chats' | 'calls'>('chats');
  const [archivedChatIds, setArchivedChatIds] = useState<Set<string>>(() => loadArchivedChatIds());
  const [pinnedChatIds, setPinnedChatIds] = useState<Set<string>>(() =>
    loadPinnedChatIds(chatRepository.listChats().filter((c) => c.isPinned).map((c) => c.id)),
  );
  // Hidden chats (behind the PIN): filtered out everywhere until revealed.
  const hiddenEnabled = !!props.pinEnabled && !!props.onVerifyPin;
  const [hiddenIds, setHiddenIds] = useState<Set<string>>(() => getHiddenChatIds());
  const [hiddenRevealed, setHiddenRevealed] = useState(false);
  const [pinPromptOpen, setPinPromptOpen] = useState(false);
  const [pinValue, setPinValue] = useState('');
  const [pinError, setPinError] = useState(false);
  const [pinChecking, setPinChecking] = useState(false);
  const listChats = (): ChatItem[] =>
    chatRepository
      .listChats()
      .filter((c) => !hiddenEnabled || hiddenRevealed || !hiddenIds.has(c.id));

  const totalUnreadChats = chatRepository.listChats().reduce((acc, chat) => acc + (readChats.has(chat.id) ? 0 : chat.unreadCount || 0), 0);
  const totalUnreadChannels = channels.reduce((acc, channel) => acc + (channel.unreadCount || 0), 0);

  const handleHideToggle = (chatId: string) => {
    const hide = !hiddenIds.has(chatId);
    if (!setChatHidden(chatId, hide)) return;
    setHiddenIds(getHiddenChatIds());
  };
  const submitHiddenPin = async () => {
    if (!props.onVerifyPin || pinChecking || !pinValue) return;
    setPinChecking(true);
    const ok = await props.onVerifyPin(pinValue).catch(() => false);
    setPinChecking(false);
    setPinValue('');
    if (ok) {
      setPinError(false);
      setPinPromptOpen(false);
      setHiddenRevealed(true);
    } else {
      setPinError(true);
    }
  };
  useEffect(() => {
    saveArchivedChatIds(archivedChatIds);
  }, [archivedChatIds]);
  useEffect(() => {
    savePinnedChatIds(pinnedChatIds);
  }, [pinnedChatIds]);

  // User-imported contacts (VCF import)
  const [userContacts, setUserContacts] = useState<ParsedContact[]>(() => getImportedContacts());
  useEffect(() => {
    setImportedContacts(userContacts);
  }, [userContacts]);
  const [isFolderModalOpen, setIsFolderModalOpen] = useState(false);
  const [editingFolder, setEditingFolder] = useState<ChatFolder | null>(null);

  useImperativeHandle(ref, () => ({
    openFolderModal: () => {
      setEditingFolder(null);
      setIsFolderModalOpen(true);
    },
  }));
  const [folderToast, setFolderToast] = useState<string | null>(null);
  const folderToastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => {
    if (folderToastTimerRef.current !== null) {
      clearTimeout(folderToastTimerRef.current);
      folderToastTimerRef.current = null;
    }
  }, []);
  const [swipeHintDismissed, setSwipeHintDismissed] = useState(() => {
    try {
      return localStorage.getItem('nova_chats_swipe_hint_dismissed') === 'true';
    } catch {
      return false;
    }
  });

  // Swipe actions on chat rows (right: read/unread, left: archive)
  const [swipingChatId, setSwipingChatId] = useState<string | null>(null);
  const [swipeOffset, setSwipeOffset] = useState(0);
  const swipeStartXRef = useRef(0);
  const swipeStartYRef = useRef(0);
  const isSwipingRef = useRef(false);
  const swipeThreshold = 80;
  const hapticTriggeredRef = useRef(false);

  const resetSwipe = useCallback(() => {
    setSwipingChatId(null);
    setSwipeOffset(0);
    isSwipingRef.current = false;
    hapticTriggeredRef.current = false;
  }, []);

  const handleTouchStart = (e: React.TouchEvent, chatId: string) => {
    if (e.touches.length !== 1) return;
    swipeStartXRef.current = e.touches[0].clientX;
    swipeStartYRef.current = e.touches[0].clientY;
    setSwipingChatId(chatId);
    isSwipingRef.current = true;
    hapticTriggeredRef.current = false;
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!isSwipingRef.current || e.touches.length !== 1) return;

    const dx = swipeStartXRef.current - e.touches[0].clientX;
    const dy = Math.abs(swipeStartYRef.current - e.touches[0].clientY);

    // Cancel horizontal swipe if vertical scroll starts (system gesture conflict prevention)
    if (dy > Math.abs(dx) && dy > 10) {
      resetSwipe();
      return;
    }

    if (dx > 0) {
      // Swipe left -> archive
      setSwipeOffset(Math.min(dx, 320));
    } else if (dx < 0) {
      // Swipe right -> read/unread
      setSwipeOffset(Math.max(dx, -120));
    }

    // Haptic feedback at threshold
    if (!hapticTriggeredRef.current && Math.abs(swipeOffset) > swipeThreshold) {
      hapticTriggeredRef.current = true;
      triggerHaptic('light');
    }
  };

  const handleTouchEnd = (chatId: string, isChannel?: boolean) => {
    if (!isSwipingRef.current) return;

    if (swipeOffset > swipeThreshold) {
      // Swipe left -> archive
      handleArchiveToggle(chatId);
      triggerHaptic('medium');
    } else if (swipeOffset < -swipeThreshold) {
      // Swipe right -> read/unread
      const readChats = loadReadChats();
      const isRead = readChats.has(chatId);
      markChatRead(chatId);
      if (!isRead) {
        // Mark as unread - add back to unread
        const newReadChats = new Set(readChats);
        newReadChats.delete(chatId);
        // This would need a proper unread toggle function
        triggerHaptic('medium');
      }
    }
    resetSwipe();
  };

  // Long-press context menu
  const [contextMenuChatId, setContextMenuChatId] = useState<string | null>(null);
  const [contextMenuPosition, setContextMenuPosition] = useState<{ x: number; y: number } | null>(null);
  const [selectMode, setSelectMode] = useState(false);
  const [selectedChatIds, setSelectedChatIds] = useState<Set<string>>(new Set());
  const longPressTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const startLongPress = (e: React.TouchEvent, chatId: string) => {
    const touch = e.touches[0];
    longPressTimerRef.current = setTimeout(() => {
      setContextMenuChatId(chatId);
      setContextMenuPosition({ x: touch.clientX, y: touch.clientY });
      // Haptic feedback
      if ('vibrate' in navigator) navigator.vibrate(10);
    }, 500);
  };

  const cancelLongPress = () => {
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  };

  const closeContextMenu = () => {
    setContextMenuChatId(null);
    setContextMenuPosition(null);
    cancelLongPress();
  };

  const [searchQuery, setSearchQuery] = useState('');
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [searchFilter, setSearchFilter] = useState<'all' | 'chats' | 'messages'>('all');
  const [storyViewerIndex, setStoryViewerIndex] = useState<number | null>(null);
  const [isStoryComposerOpen, setIsStoryComposerOpen] = useState(false);
  const storyFeed = useMemo(() => getStoryFeed(stories, now), [stories, now]);
  const [newChatModalOpen, setNewChatModalOpen] = useState(false);
  const [gettingStartedOpen, setGettingStartedOpen] = useState(false);
  useEffect(() => {
    if (showGettingStartedOnMount && consumeGettingStartedGuide()) {
      setGettingStartedOpen(true);
    }
  }, [showGettingStartedOnMount]);
  const closeNewChatModal = useCallback(() => setNewChatModalOpen(false), []);
  const newChatDialogRef = useFocusTrap<HTMLDivElement>(newChatModalOpen, closeNewChatModal);
  const closeHiddenPinPrompt = useCallback(() => {
    setPinPromptOpen(false);
    setPinValue('');
  }, []);
  const hiddenPinDialogRef = useFocusTrap<HTMLDivElement>(pinPromptOpen, closeHiddenPinPrompt);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const folderTabsRef = useWheelScroll();
  const quickSearchChipsRef = useWheelScroll();
  const storiesRef = useWheelScroll();

  // Global shortcut: Cmd+K / Ctrl+K jumps to search
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        requestAnimationFrame(() => {
          searchInputRef.current?.focus();
          searchInputRef.current?.select();
        });
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const triggerFolderToast = (msg: string) => {
    if (folderToastTimerRef.current !== null) {
      clearTimeout(folderToastTimerRef.current);
    }
    setFolderToast(msg);
    folderToastTimerRef.current = setTimeout(() => {
      folderToastTimerRef.current = null;
      setFolderToast(null);
    }, 2000);
  };

  const handleSaveFolder = (folderToSave: ChatFolder) => {
    setFolders((prev) => {
      const exists = prev.some((f) => f.id === folderToSave.id);
      const updated = exists
        ? prev.map((f) => (f.id === folderToSave.id ? folderToSave : f))
        : [...prev, folderToSave];
      try {
        localStorage.setItem(FOLDERS_STORAGE_KEY, JSON.stringify(updated));
      } catch {
      void 0;
    }
      return updated;
    });
    setActiveFolderId(folderToSave.id);
    triggerFolderToast(`Folder "${folderToSave.name}" saved`);
  };

  const handleDeleteFolder = (folderId: string) => {
    setFolders((prev) => {
      const updated = prev.filter((f) => f.id !== folderId);
      try {
        localStorage.setItem(FOLDERS_STORAGE_KEY, JSON.stringify(updated));
      } catch {
      void 0;
    }
      return updated;
    });
    if (activeFolderId === folderId) {
      setActiveFolderId('all');
    }
    triggerFolderToast('Folder deleted');
  };

  // Join requests show up in the list, so an admin sees a pending request
  // without opening every group. Relayed requests arrive while no chat is open.
  const [joinVersion, setJoinVersion] = useState(0);
  useEffect(() => {
    const onChange = () => setJoinVersion((version) => version + 1);
    window.addEventListener(JOIN_REQUESTS_CHANGED_EVENT, onChange);
    return () => window.removeEventListener(JOIN_REQUESTS_CHANGED_EVENT, onChange);
  }, []);

  const joinIndicators = useMemo(() => {
    const map: Record<
      string,
      { pending: number; requests: GroupJoinRequest[]; membership: GroupMembership | null }
    > = {};
    for (const chat of listChats()) {
      if (chat.type !== 'group') continue;
      const membership = getGroupMembership(chat.id);
      const isAdmin =
        !!localFingerprint && isGroupAdmin(loadGroupRoles(chat.id), localFingerprint);
      const requests = isAdmin
        ? getPendingJoinRequests(chat.id).filter(
            (request) => request.fingerprint !== localFingerprint,
          )
        : [];
      map[chat.id] = { pending: requests.length, requests, membership };
    }
    return map;
    // joinVersion refreshes the badges when the relay delivers a request.
  }, [joinVersion, groupVersion, activeChatId, localFingerprint]);

  useEffect(() => {
    const onReadChange = () => setReadChats(loadReadChats());
    window.addEventListener(CHAT_READ_EVENT, onReadChange);
    return () => window.removeEventListener(CHAT_READ_EVENT, onReadChange);
  }, []);

  const handleJoinDecision = (chatId: string, fingerprint: string, approved: boolean) => {
    const roles = decideJoinRequest({
      groupId: chatId,
      fingerprint,
      localFingerprint: localFingerprint ?? '',
      approved,
    });
    if (!roles) return;
    setGroupVersion((version) => version + 1);
    triggerFolderToast(
      approved ? t('chat.joinRequestApproved') : t('chat.joinRequestDeclined'),
    );
  };

  // Active folder object
  const currentFolder = useMemo(() => {
    return folders.find((f) => f.id === activeFolderId) || folders[0];
  }, [folders, activeFolderId]);

  // Filter chats by active folder when not searching
  const categoryChats = useMemo(() => {
    if (!currentFolder) return listChats();
    let result: ChatItem[];
    if (currentFolder.id === 'all' || currentFolder.filterType === 'all') {
      result = listChats().filter((c) => !archivedChatIds.has(c.id));
    } else if (currentFolder.id === 'archive') {
      result = listChats().filter((c) => archivedChatIds.has(c.id));
    } else if (currentFolder.filterType === 'direct') {
      result = listChats().filter((c) => c.type === 'direct');
    } else if (currentFolder.filterType === 'channels') {
      result = listChats().filter((c) => c.isChannel || c.type === 'channel');
    } else if (currentFolder.filterType === 'groups') {
      result = listChats().filter((c) => c.type === 'group');
    } else {
      result = listChats().filter((c) => currentFolder.chatIds.includes(c.id));
    }

    // Append user-imported contacts as direct chats (only in 'all' folder)
    if (currentFolder.id === 'all' || currentFolder.filterType === 'all') {
      const contactChats: ChatItem[] = userContacts.map((c) => ({
        id: buildImportedContactChatId(c),
        name: c.name,
        avatar: c.avatar ?? '',
        snippet: c.phone ?? c.email ?? 'Imported contact',
        time: '',
        unreadCount: 0,
        isPinned: false,
        type: 'direct',
        category: 'Imported',
      }));
      result = [...result, ...contactChats];
    }

    // Sort pinned chats to the top
    return result.sort((a, b) => {
      const aPinned = pinnedChatIds.has(a.id);
      const bPinned = pinnedChatIds.has(b.id);
      if (aPinned && !bPinned) return -1;
      if (!aPinned && bPinned) return 1;
      return 0;
    });
  }, [currentFolder, groupVersion, archivedChatIds, pinnedChatIds, userContacts, hiddenIds, hiddenRevealed, hiddenEnabled]);

  // Calculate badge (unread or count) for each folder tab
  const getFolderBadge = (folder: ChatFolder) => {
    if (folder.id === 'all') return null;
    let matchedList: ChatItem[];
    if (folder.filterType === 'direct') {
      matchedList = listChats().filter((c) => c.type === 'direct');
    } else if (folder.filterType === 'channels') {
      matchedList = listChats().filter((c) => c.isChannel || c.type === 'channel');
    } else if (folder.filterType === 'groups') {
      matchedList = listChats().filter((c) => c.type === 'group');
    } else {
      matchedList = listChats().filter((c) => folder.chatIds.includes(c.id));
    }
    const totalUnread = matchedList.reduce(
      (acc, c) => acc + (readChats.has(c.id) ? 0 : c.unreadCount || 0),
      0,
    );
    if (totalUnread > 0) return `${totalUnread}`;
    if (matchedList.length > 0 && folder.filterType === 'custom') return `${matchedList.length}`;
    return null;
  };

  // Default folder names come from the active locale; user-created names remain user-authored.
  const getFolderLabel = (folder: ChatFolder) => {
    if (!folder.isDefault) return folder.name;
    const translationKey: Record<string, string> = {
      all: 'chats.folders.all',
      personal: 'chats.folders.personal',
      work: 'chats.folders.work',
      favorites: 'stickers.favorites',
      archive: 'common.archived',
    };
    const key = translationKey[folder.id];
    return key ? t(key, { defaultValue: folder.name }) : folder.name;
  };

  // Search through chats (by contact name OR message preview / conversation history)
  const matchedChats = useMemo(() => {
    if (!searchQuery.trim()) return [];
    const query = searchQuery.toLowerCase().trim();
    return listChats().filter((chat) => {
      // 1. Matches contact / channel / group name
      const nameMatch = chat.name.toLowerCase().includes(query);
      // 2. Matches message preview snippet
      const snippetMatch = chat.snippet.toLowerCase().includes(query);
      // 3. Matches any message in conversation history
      const historyMessages = chatRepository.getMessages(chat.id);
      const historyMatch = historyMessages.some((m) =>
        m.text?.toLowerCase().includes(query)
      );
      return nameMatch || snippetMatch || historyMatch;
    });
  }, [searchQuery, groupVersion, hiddenIds, hiddenRevealed, hiddenEnabled]);

  const isSearching = searchQuery.trim().length > 0;

  // Local search index across all conversation history (text, documents,
  // polls, locations, media captions). Build it only after the user starts
  // searching so opening Chats does not scan the full history on low-end phones.
  const searchIndex = useMemo(
    () => isSearching
      ? buildGlobalSearchIndex({ chats: listChats(), histories: chatRepository.getHistories(), kinds: ['message'] })
      : [],
    [isSearching, groupVersion, hiddenIds, hiddenRevealed, hiddenEnabled],
  );

  // Search through deep conversation history across all chats
  const matchedMessages = useMemo<MessageSearchResult[]>(() => {
    if (!searchQuery.trim()) return [];

    return searchGlobal(searchIndex, searchQuery, { kinds: ['message'], limit: 150 }).map((result) => {
      const chat = listChats().find((c) => c.id === result.chatId);
      const messagePrefix = `chat:${result.chatId}:`;
      const messageId = result.id.startsWith(messagePrefix)
        ? result.id.slice(messagePrefix.length)
        : result.id;
      const msg = chatRepository.getMessages(result.chatId).find((m) => m.id === messageId);

      return {
        chatId: result.chatId,
        chatName: result.chatName,
        chatAvatar: result.chatAvatar ?? chat?.avatar ?? '',
        isChannel: chat?.isChannel,
        messageId,
        text: msg?.text ?? result.text,
        time: result.time ?? msg?.time ?? '',
        senderName: result.senderName ?? result.chatName,
      };
    });
  }, [searchQuery, searchIndex]);

  const totalResults = matchedChats.length + matchedMessages.length;

  const primaryNavItems: PrimaryNavItem[] = [
    {
      key: 'chats',
      label: t('chats.title'),
      icon: NovaChatGlyph,
      active: activeNavTab === 'chats',
      onClick: () => setActiveFolderId('all'),
      badge: totalUnreadChats,
      badgeLabel: totalUnreadChats > 0 ? t('chats.unreadBadge', { count: totalUnreadChats }) : undefined,
    },
    {
      key: 'channels',
      label: t('channels'),
      icon: NovaChannelGlyph,
      active: activeNavTab === 'channels',
      onClick: () => onOpenChannel?.(),
      badge: totalUnreadChannels,
      badgeLabel: totalUnreadChannels > 0 ? t('chats.unreadBadge', { count: totalUnreadChannels }) : undefined,
    },
    {
      key: 'movies',
      label: t('movies.title'),
      icon: NovaMoviesGlyph,
      active: activeNavTab === 'movies',
      onClick: () => onOpenMovies?.(),
    },
    {
      key: 'profile',
      label: t('profile.title'),
      icon: NovaProfileGlyph,
      active: activeNavTab === 'profile',
      onClick: () => onOpenProfile?.(),
    },
  ];

  const handleChatClick = (chatId: string, isChannel?: boolean) => {
    markChatRead(chatId);
    if (isChannel || chatId === 'kyiv-channel') {
      onOpenChannel();
    } else {
      onSelectChat(chatId);
    }
  };

  const handleArchiveToggle = (chatId: string) => {
    setArchivedChatIds((prev) => {
      const next = new Set(prev);
      if (next.has(chatId)) {
        next.delete(chatId);
        // If viewing archive folder, switch back to 'all'
        if (activeFolderId === 'archive') setActiveFolderId('all');
      } else {
        next.add(chatId);
      }
      return next;
    });
  };

  const handlePinToggle = (chatId: string) => {
    setPinnedChatIds((prev) => {
      const next = new Set(prev);
      if (next.has(chatId)) next.delete(chatId);
      else next.add(chatId);
      return next;
    });
  };

  const handleReadUnreadToggle = (chatId: string) => {
    const readChats = loadReadChats();
    const isRead = readChats.has(chatId);
    if (isRead) {
      // Mark as unread
      const newReadChats = new Set(readChats);
      newReadChats.delete(chatId);
      // Note: This would need a proper save function for read chats
      // For now, we'll use the existing markChatRead but in reverse
      // The actual implementation would need a markChatUnread function
      localStorage.setItem('nova_read_chats_v1', JSON.stringify([...newReadChats]));
    } else {
      // Mark as read
      markChatRead(chatId);
    }
    setReadChats(loadReadChats());
  };

  const handleMuteToggle = (chatId: string) => {
    // Check if currently muted
    const prefs = getNotificationPrefs();
    const isMuted = prefs.muteUntil[chatId] && prefs.muteUntil[chatId] > Date.now();

    if (isMuted) {
      // Unmute
      muteContact(chatId, 0);
      triggerFolderToast('Chat unmuted');
    } else {
      // Mute for 1 hour (default), could show a modal for duration selection
      muteContact(chatId, 60 * 60 * 1000);
      triggerFolderToast('Chat muted for 1 hour');
    }
  };

  const handleDeleteChat = async (chatId: string) => {
    try {
      if (normalizeDirectFingerprint(chatId)) {
        await deleteDirectChat(chatId, localFingerprint ?? '');
      }
      chatRepository.deleteHistory(chatId);
      setArchivedChatIds((prev) => {
        const next = new Set(prev);
        next.add(chatId);
        return next;
      });
      triggerFolderToast('Chat deleted and archived');
    } catch {
      triggerFolderToast('Could not delete chat. Unlock the encrypted vault and try again.');
    }
  };

  // Select Mode (Bulk Actions)
  const toggleSelectMode = () => {
    setSelectMode((prev) => {
      const next = !prev;
      if (!next) {
        setSelectedChatIds(new Set());
      }
      return next;
    });
  };

  const toggleChatSelection = (chatId: string) => {
    setSelectedChatIds((prev) => {
      const next = new Set(prev);
      if (next.has(chatId)) {
        next.delete(chatId);
      } else {
        next.add(chatId);
      }
      return next;
    });
  };

  const selectAllChats = () => {
    const chatIds = categoryChats.map((chat) => chat.id);
    setSelectedChatIds(new Set(chatIds));
  };

  const clearSelection = () => {
    setSelectedChatIds(new Set());
  };

  const bulkArchive = () => {
    selectedChatIds.forEach((chatId) => {
      setArchivedChatIds((prev) => {
        const next = new Set(prev);
        next.add(chatId);
        return next;
      });
    });
    setSelectMode(false);
    setSelectedChatIds(new Set());
    triggerFolderToast(`${selectedChatIds.size} chats archived`);
  };

  const bulkDelete = async () => {
    const chatIds = [...selectedChatIds];
    try {
      await Promise.all(chatIds.map(async (chatId) => {
        if (normalizeDirectFingerprint(chatId)) {
          await deleteDirectChat(chatId, localFingerprint ?? '');
        }
        chatRepository.deleteHistory(chatId);
      }));
      setArchivedChatIds((prev) => {
        const next = new Set(prev);
        chatIds.forEach((chatId) => next.add(chatId));
        return next;
      });
      setSelectMode(false);
      setSelectedChatIds(new Set());
      triggerFolderToast(`${chatIds.length} chats deleted and archived`);
    } catch {
      triggerFolderToast('Could not delete all chats. Unlock the encrypted vault and try again.');
    }
  };

  const bulkMute = () => {
    selectedChatIds.forEach((chatId) => {
      muteContact(chatId, 60 * 60 * 1000);
    });
    setSelectMode(false);
    setSelectedChatIds(new Set());
    triggerFolderToast(`${selectedChatIds.size} chats muted for 1 hour`);
  };

  const bulkPin = () => {
    selectedChatIds.forEach((chatId) => {
      setPinnedChatIds((prev) => {
        const next = new Set(prev);
        next.add(chatId);
        return next;
      });
    });
    setSelectMode(false);
    setSelectedChatIds(new Set());
    triggerFolderToast(`${selectedChatIds.size} chats pinned`);
  };

  const handleImportVCF = (file: File) => {
    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      const { contacts, errors } = parseVCF(text);
      if (contacts.length > 0) {
        const mergedContacts = mergeImportedContacts(userContacts, contacts);
        const addedCount = mergedContacts.length - userContacts.length;
        if (addedCount > 0) setUserContacts(mergedContacts);
        if (addedCount > 0) {
          triggerFolderToast(`Imported ${addedCount} new contact(s)`);
        } else {
          triggerFolderToast('No new contacts to import');
        }
      }
      if (errors.length > 0) {
        triggerFolderToast(`VCF: ${errors.length} error(s) skipped`);
      }
    };
    reader.readAsText(file);
  };

  const highlightMatch = (text: string, query: string) => {
    if (!query.trim()) return text;
    const regex = new RegExp(`(${query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
    const parts = text.split(regex);
    return (
      <>
        {parts.map((part, i) =>
          part.toLowerCase() === query.toLowerCase() ? (
            <span
              key={i}
              className="text-[var(--nova-accent-color)] font-semibold bg-[var(--nova-accent-color)]/20 px-1 py-0.2 rounded"
            >
              {part}
            </span>
          ) : (
            <span key={i}>{part}</span>
          )
        )}
      </>
    );
  };

  return (
    <div data-testid="chats-screen" className="nova-chat-list-screen flex flex-col h-full bg-[var(--bg-app)] text-[var(--text-primary)] relative select-none">
      <h1 className="sr-only">{t('chats.title')}</h1>
      {/* Toast Notification */}
      {folderToast && (
        <div className="fixed top-14 left-1/2 -translate-x-1/2 z-50 bg-[var(--bg-surface)]/[0.95] border border-[var(--nova-accent-color)]/50 text-[var(--text-primary)] text-xs px-3.5 py-1.5 rounded-[10px] shadow-[var(--shadow-2)] backdrop-blur-[2px] flex items-center gap-2 animate-in fade-in slide-in-from-top-2">
          <FolderPlus className="w-3.5 h-3.5 text-[var(--nova-accent-color)]" />
          <span>{folderToast}</span>
        </div>
      )}

      {/* Velvet Monolith Header: Compact brand, search, add contact */}
      <header className="nova-chats-header shrink-0 sticky top-0 z-20 bg-[var(--bg-app)]/95 backdrop-blur-[2px] border-b border-[var(--nova-border-subtle)] px-4 py-2 sm:px-5 motion-reduce:transition-none">
        <div className="flex items-center justify-between gap-3 min-h-12">
          {/* Brand */}
          <div className="flex items-center gap-2 shrink-0">
            <span className="w-8 h-8 rounded-lg bg-gradient-to-br from-[var(--chat-theme-default-from)] to-[var(--chat-theme-default-to)] flex items-center justify-center text-[var(--text-on-accent)] font-bold text-[16px] select-none">
              ◈
            </span>
            <span className="text-[18px] font-bold text-[var(--text-primary)] tracking-tight hidden sm:inline">Mess&Anger</span>
          </div>

          {/* Connection status (only when problematic) */}
          <div className="flex items-center gap-2 shrink-0">
            {false && (
              <span className="flex items-center gap-1.5 px-2 py-1 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-400 text-[11px] font-medium">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
                Reconnecting…
              </span>
            )}

            {/* Reopen the getting-started guide from any Chats state. */}
            <button
              type="button"
              onClick={() => setGettingStartedOpen(true)}
              className="h-10 w-10 min-h-10 min-w-10 rounded-xl bg-[var(--bg-surface-2)] hover:bg-[var(--nova-accent-color)] hover:text-[var(--text-on-accent)] border border-[var(--border-strong)] flex items-center justify-center text-[var(--text-secondary)] transition cursor-pointer active:scale-[0.96] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color)]"
              aria-label={t('gettingStarted.openGuide')}
              title={t('gettingStarted.openGuide')}
              data-testid="chats-help-button"
            >
              <CircleHelp className="w-[18px] h-[18px]" aria-hidden="true" />
            </button>

            {/* Add contact */}
            <button
              type="button"
              onClick={() => setNewChatModalOpen(true)}
              className="h-10 w-10 min-h-10 min-w-10 rounded-xl bg-[var(--bg-surface-2)] hover:bg-[var(--nova-accent-color)] hover:text-[var(--text-on-accent)] border border-[var(--border-strong)] flex items-center justify-center text-[var(--text-secondary)] transition cursor-pointer active:scale-[0.96] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color)]"
              aria-label={t('chats.newChat')}
              data-testid="chats-new-chat-button"
            >
              <Plus className="w-[18px] h-[18px]" />
            </button>
          </div>
        </div>

        {/* Search bar - always accessible */}
        <div
          className="mt-3"
          data-testid="chats-search-bar-container"
          onFocusCapture={() => setIsSearchFocused(true)}
          onBlurCapture={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
              setIsSearchFocused(false);
            }
          }}
        >
          <div className="group relative flex min-h-11 items-center gap-2 rounded-[10px] border border-[var(--nova-border-subtle)] bg-[var(--nova-surface-raised)] px-2.5 transition-colors duration-150 focus-within:border-[var(--nova-accent-color)] motion-reduce:transition-none">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[var(--nova-accent-color)]/10 text-[var(--nova-accent-color)] transition-colors group-focus-within:bg-[var(--nova-accent-color)]/15">
              <Search className="h-[18px] w-[18px]" aria-hidden="true" />
            </span>
            <input
              ref={searchInputRef}
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Escape') setSearchQuery(''); }}
              placeholder={t('chats.searchPlaceholder')}
              aria-label={t('chats.searchPlaceholder')}
              aria-keyshortcuts="Control+K Meta+K"
              autoComplete="off"
              autoCorrect="off"
              spellCheck={false}
              enterKeyHint="search"
              className="h-10 min-h-10 min-w-0 flex-1 appearance-none border-0 bg-transparent px-0 py-1 text-[15px] font-medium leading-5 tracking-[0.005em] text-[var(--text-primary)] shadow-none outline-none placeholder:font-normal placeholder:text-[var(--text-tertiary)] focus:border-0 focus:outline-none focus:ring-0 [&::-webkit-search-cancel-button]:hidden"
            />
            {searchQuery.trim() && (
              <span
                role="status"
                aria-live="polite"
                aria-label={`${totalResults} ${t('common.results')}`}
                className="hidden shrink-0 items-center rounded-lg border border-[var(--nova-accent-color)]/25 bg-[var(--nova-accent-color)]/10 px-2.5 py-1.5 text-xs font-semibold tabular-nums text-[var(--nova-accent-color)] sm:inline-flex"
              >
                {totalResults}
              </span>
            )}
            {searchQuery ? (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="flex h-10 w-10 min-h-10 min-w-10 shrink-0 items-center justify-center rounded-lg text-[var(--text-secondary)] transition-colors hover:bg-[var(--nova-overlay-medium)] hover:text-[var(--text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color)] active:scale-95"
                aria-label={t('common.close')}
              >
                <X className="h-[18px] w-[18px]" />
              </button>
            ) : (
              <span className="hidden shrink-0 rounded-lg border border-[var(--border)] bg-[var(--nova-overlay-weak)] px-2 py-1 text-[11px] font-medium text-[var(--text-tertiary)] pointer-events-none md:inline-flex">
                Ctrl+K
              </span>
            )}
          </div>
        </div>
      </header>

      {/* Search presets - revealed during search */}
      {(isSearchFocused || isSearching) && (
        <div className="mt-2 px-4 flex min-w-0 items-center gap-2 overflow-x-auto overscroll-x-contain no-scrollbar" ref={quickSearchChipsRef} data-testid="quick-search-chips">
        <span className="sr-only">{t('common.search')}</span>
        {CHAT_SEARCH_CHIPS.map((chip) => (
          <button
            key={chip}
            type="button"
            onClick={() => setSearchQuery(chip)}
            aria-pressed={searchQuery.toLowerCase() === chip.toLowerCase()}
            className={`min-h-11 shrink-0 rounded-xl border px-3 py-2 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color)] active:scale-[0.98] ${
              searchQuery.toLowerCase() === chip.toLowerCase()
                ? 'border-[var(--nova-accent-color)]/40 bg-[var(--nova-accent-color)] text-[var(--text-on-accent)] shadow-sm'
                : 'border-[var(--border)] bg-[var(--bg-surface-2)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
            }`}
            aria-label={chip}
          >
            {chip}
          </button>
        ))}
        </div>
      )}

      {/* Chat / Call segmented switch from the UI Kit. */}
      {!isSearching && (
        <div className="nova-list-switch" role="tablist" aria-label={t('chats.title')}>
          <button
            type="button"
            role="tab"
            data-testid="chats-tab-chats"
            aria-selected={listTab === 'chats'}
            onClick={() => setListTab('chats')}
          >
            {t('chats.chatsTab', { defaultValue: 'Chats' })}
          </button>
          <button
            type="button"
            role="tab"
            data-testid="chats-tab-calls"
            aria-selected={listTab === 'calls'}
            onClick={() => setListTab('calls')}
          >
            {t('chats.callsTab', { defaultValue: 'Calls' })}
          </button>
        </div>
      )}

      {/* CONDITIONAL BODY: SEARCH RESULTS OR NORMAL FOLDER/STORIES VIEW */}
      {listTab === 'calls' && !isSearching ? (
        <CallsList />
      ) : isSearching ? (
        /* SEARCH RESULTS VIEW */
        <div className="flex-1 overflow-y-auto px-5 pb-24 lg:pb-6 space-y-3">
          {/* Search Scope Filter Pills */}
          <div className="flex items-center justify-between pt-1 pb-0.5">
            <div className="flex items-center gap-1.5 bg-[var(--bg-surface-2)] p-1 rounded-xl border border-[var(--border-strong)]">
              <button
                onClick={() => setSearchFilter('all')}
                className={`min-h-11 px-3 py-2 rounded-lg text-xs font-medium transition cursor-pointer ${
                  searchFilter === 'all'
                    ? 'bg-[var(--bg-surface-2)] text-[var(--text-primary)] shadow-sm'
                    : 'text-[var(--text-tertiary)] hover:text-[var(--text-primary)]'
                }`}
                aria-label={`All filter, ${totalResults} results`}
              >
                All ({totalResults})
              </button>
              <button
                onClick={() => setSearchFilter('chats')}
                className={`inline-flex min-h-11 items-center px-3 py-2 rounded-lg text-xs font-medium transition cursor-pointer ${
                  searchFilter === 'chats'
                    ? 'bg-[var(--bg-surface-2)] text-[var(--text-primary)] shadow-sm'
                    : 'text-[var(--text-tertiary)] hover:text-[var(--text-primary)]'
                }`}
                aria-label={`Chats filter, ${matchedChats.length} results`}
              >
                Chats ({matchedChats.length})
              </button>
              <button
                onClick={() => setSearchFilter('messages')}
                className={`inline-flex min-h-11 items-center px-3 py-2 rounded-lg text-xs font-medium transition cursor-pointer ${
                  searchFilter === 'messages'
                    ? 'bg-[var(--nova-surface-high)] text-[var(--nova-text-primary)] shadow-sm'
                    : 'text-[var(--nova-text-muted)] hover:text-[var(--nova-text-primary)]'
                }`}
                aria-label={`Messages filter, ${matchedMessages.length} results`}
              >
                Messages ({matchedMessages.length})
              </button>
            </div>
            <span className="text-xs text-[#636875]">{totalResults} matches</span>
          </div>

          {/* Results Lists */}
          <div className="space-y-4">
            {totalResults === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-center">
                <div className="w-12 h-12 rounded-full bg-[var(--bg-surface-2)] border border-[var(--border-strong)] flex items-center justify-center text-[var(--text-tertiary)] mb-3">
                  <Search className="w-5 h-5" />
                </div>
                <p className="text-sm font-semibold text-[var(--text-primary)]">{t('common.noResults')}</p>
              </div>
            ) : (
              <>
                {/* 1. Matching Chats filtered by contact name or message preview in real time */}
                {(searchFilter === 'all' || searchFilter === 'chats') && matchedChats.length > 0 && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between px-1">
                      <span className="text-[12px] font-bold text-[var(--text-tertiary)] uppercase tracking-wider">
                        {t('chats.title')} ({matchedChats.length})
                      </span>
                    </div>
                    {matchedChats.map((chat) => {
                      const isSelected = activeChatId === chat.id;
                      const unreadCount = readChats.has(chat.id) ? 0 : chat.unreadCount || 0;
                      const query = searchQuery.toLowerCase().trim();
                      const nameMatches = chat.name.toLowerCase().includes(query);
                      const snippetMatches = chat.snippet.toLowerCase().includes(query);
                      const historyMessages = chatRepository.getMessages(chat.id);
                      const matchingHistMsg = historyMessages.find((m) =>
                        m.text?.toLowerCase().includes(query)
                      );
                      const isSwipingThis = swipingChatId === chat.id;
                      const previewText = snippetMatches
                        ? chat.snippet
                        : matchingHistMsg?.text || chat.snippet;
                      return (
                        <motion.div
                          key={chat.id}
                          onTouchStart={(e) => { handleTouchStart(e, chat.id); startLongPress(e, chat.id); }}
                          onTouchMove={(e) => { handleTouchMove(e); cancelLongPress(); }}
                          onTouchEnd={() => { handleTouchEnd(chat.id, chat.isChannel); cancelLongPress(); }}
                          onTouchCancel={() => { resetSwipe(); cancelLongPress(); }}
                          className="relative overflow-hidden"
                          data-swipe-motion={prefersReducedMotion ? 'reduced' : 'spring'}
                          data-swipe-phase={isSwipingThis ? (Math.abs(swipeOffset) > 0 ? 'dragging' : 'tracking') : 'idle'}
                          animate={{ x: isSwipingThis ? -swipeOffset : 0 }}
                          transition={isSwipingThis && isSwipingRef.current ? { duration: 0 } : swipeSettleTransition}
                          >
                          {/* Swipe Action Buttons */}
                          <motion.div className={`absolute inset-y-0 right-0 z-0 flex items-center gap-1 pr-2 ${isSwipingThis && swipeOffset > 0 ? 'pointer-events-auto' : 'pointer-events-none'}`} data-testid={`chat-row-actions-${chat.id}`} aria-hidden={!isSwipingThis || swipeOffset === 0} data-swipe-interactive={isSwipingThis && swipeOffset > 0 ? 'true' : 'false'}
                    animate={{ opacity: isSwipingThis && swipeOffset > 0 ? 1 : 0 }}
                    transition={swipeRevealTransition}
                    data-swipe-motion={prefersReducedMotion ? 'reduced' : 'spring'} style={{
                            width: '320px',
                            visibility: isSwipingThis && swipeOffset > 0 ? 'visible' : 'hidden',
                          }}>
                            <button
                              type="button"
                              onClick={(e) => { e.stopPropagation(); handlePinToggle(chat.id); resetSwipe(); }}
                              className="group relative flex h-11 w-11 min-h-11 min-w-11 items-center justify-center rounded-[10px] bg-transparent transition-colors duration-150 motion-reduce:transition-none active:scale-[0.98] cursor-pointer"
                              aria-label={pinnedChatIds.has(chat.id) ? t('common.unpin') : t('common.pin')}
                              title={pinnedChatIds.has(chat.id) ? 'Unpin' : 'Pin'}
                            >
                              <span className="flex h-10 w-10 items-center justify-center rounded-[8px] bg-[var(--nova-accent-color)]/20 text-[var(--nova-accent-text)] transition-colors duration-150 motion-reduce:transition-none group-hover:bg-[var(--nova-accent-color)]/30"><Pin className={`w-4 h-4 ${pinnedChatIds.has(chat.id) ? 'fill-current' : ''}`} /></span>
                            </button>
                            <button
                              type="button"
                              onClick={(e) => { e.stopPropagation(); handleArchiveToggle(chat.id); resetSwipe(); }}
                              className="group relative flex h-11 w-11 min-h-11 min-w-11 items-center justify-center rounded-[10px] bg-transparent transition-colors duration-150 motion-reduce:transition-none active:scale-[0.98] cursor-pointer"
                              aria-label={archivedChatIds.has(chat.id) ? t('actions.unarchive') : t('actions.archive')}
                              title={archivedChatIds.has(chat.id) ? 'Unarchive' : 'Archive'}
                            >
                              <span className="flex h-10 w-10 items-center justify-center rounded-[8px] bg-[var(--bg-surface-2)] text-[var(--text-secondary)] transition-colors duration-150 motion-reduce:transition-none group-hover:bg-[var(--bg-hover)] group-hover:text-[var(--text-primary)]"><Archive className={`w-4 h-4 ${archivedChatIds.has(chat.id) ? 'rotate-180' : ''}`} /></span>
                            </button>
                            <button
                              type="button"
                              onClick={(e) => { e.stopPropagation(); handleDeleteChat(chat.id); resetSwipe(); }}
                              className="group relative flex h-11 w-11 min-h-11 min-w-11 items-center justify-center rounded-[10px] bg-transparent transition-colors duration-150 motion-reduce:transition-none active:scale-[0.98] cursor-pointer"
                              aria-label={t('common.delete', { defaultValue: 'Delete' })}
                              title={t('chats.actions.delete')}
                            >
                              <span className="flex h-10 w-10 items-center justify-center rounded-[8px] bg-red-500/20 text-red-400 transition-colors duration-150 motion-reduce:transition-none group-hover:bg-red-500/30"><Trash2 className="w-4 h-4" /></span>
                            </button>
                            <button
                              type="button"
                              onClick={(e) => { e.stopPropagation(); handleMuteToggle(chat.id); resetSwipe(); }}
                              className="group relative flex h-11 w-11 min-h-11 min-w-11 items-center justify-center rounded-[10px] bg-transparent transition-colors duration-150 motion-reduce:transition-none active:scale-[0.98] cursor-pointer"
                              aria-label={t('common.mute', { defaultValue: 'Mute' })}
                              title={t('chats.actions.mute')}
                            >
                              <span className="flex h-10 w-10 items-center justify-center rounded-[8px] bg-gray-500/20 text-gray-400 transition-colors duration-150 motion-reduce:transition-none group-hover:bg-gray-500/30"><VolumeX className="w-4 h-4" /></span>
                            </button>
                          </motion.div>

                          <div
                            onClick={() => handleChatClick(chat.id, chat.isChannel)}
                            role="button"
                            onKeyDown={activateButtonLikeRowOnKeyDown}
                            onKeyUp={activateButtonLikeRowOnKeyUp}
                            tabIndex={0}
                            className={`nova-chat-list-row group relative z-10 overflow-hidden border rounded-[10px] p-3 transition-colors duration-150 cursor-pointer flex items-center gap-3 shadow-[0_3px_12px_rgba(0,0,0,0.10)] hover:-translate-y-px ${
                              isSelected
                                ? 'bg-[var(--bg-surface-2)] border-[var(--nova-accent-color)]/60 shadow-lg shadow-[var(--nova-accent-color)]/15 ring-1 ring-[var(--nova-accent-color)]/30'
                                : 'bg-[var(--bg-app)] hover:bg-[var(--bg-surface-2)] active:bg-[var(--bg-hover)] border border-[var(--border)]'
                            }`}
                          >
                          {/* Avatar Slot */}
                          <div className="relative shrink-0">
                            {chat.isChannel ? (
                              <div className="nova-avatar-ring w-12 h-12 rounded-full bg-gradient-to-tr from-[var(--nova-danger-gradient-from)] to-[var(--nova-accent-color)] flex items-center justify-center text-[var(--text-on-accent)] shadow-inner font-bold">
                                <svg className="w-6 h-6 fill-[var(--text-on-accent)]" viewBox="0 0 24 24">
                                  <path d="M12 2L10 7H14L12 2ZM7 6L9 9H5L7 6ZM17 6L15 9H19L17 6ZM11 11H13V19H15V22H9V19H11V11ZM4 11H7V15C7 16.5 8 17.5 9.5 17.8V15.5C8.8 15.2 8.5 14.5 8.5 13.8V11H4ZM20 11H17V15C17 16.5 16 17.5 14.5 17.8V15.5C15.2 15.2 15.5 14.5 15.5 13.8V11H20Z" />
                                </svg>
                              </div>
                            ) : chat.groupAvatars ? (
<div className="nova-avatar-ring w-12 h-12 rounded-full bg-[var(--bg-surface-2)] relative overflow-hidden border border-[var(--border-strong)] flex items-center justify-center">
                                <div className="absolute top-0.5 left-1 w-6 h-6 rounded-full overflow-hidden border border-[var(--border-strong)]">
                                  <LazyMedia src={chat.groupAvatars[0]} alt="" className="w-full h-full object-cover" />
                                </div>
<div className="absolute top-0.5 right-1 w-6 h-6 rounded-full overflow-hidden border border-[var(--border-strong)]">
                                  <LazyMedia src={chat.groupAvatars[1]} alt="" className="w-full h-full object-cover" />
                                </div>
<div className="absolute bottom-0.5 left-3 w-6 h-6 rounded-full overflow-hidden border border-[var(--border-strong)]">
                                  <LazyMedia src={chat.groupAvatars[2]} alt="" className="w-full h-full object-cover" />
                                </div>
                              </div>
                            ) : (
<div className="nova-avatar-ring w-12 h-12 rounded-full overflow-hidden border border-[var(--border-strong)] bg-[var(--bg-surface-2)] relative">
                                {chat.avatar ? (
                                  <LazyMedia
                                    src={chat.avatar}
                                    alt=""
                                    className="w-full h-full object-cover"
                                    placeholder={<span className="flex h-full w-full items-center justify-center bg-[var(--bg-surface-2)] text-xs font-bold text-[var(--text-tertiary)]">{chat.name.slice(0, 2).toUpperCase()}</span>}
                                  />
                                ) : (
<div className="w-full h-full bg-[var(--bg-surface-2)] flex items-center justify-center text-xs font-bold text-[var(--text-tertiary)]">
                                    {chat.name.slice(0, 2).toUpperCase()}
                                  </div>
                                )}
                              </div>
                            )}
                          </div>

                          {/* Middle Content */}
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between mb-0.5">
                              <div className="flex items-center gap-1.5 truncate">
<h2 className="font-semibold text-[var(--text-primary)] text-[15px] truncate tracking-tight group-hover:text-[var(--nova-accent-color)] transition-colors">
                                  {highlightMatch(chat.name, searchQuery)}
                                </h2>
                                {nameMatches && (
                                  <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-[var(--nova-accent-color)]/15 text-[var(--nova-accent-color)] font-semibold border border-[var(--nova-accent-color)]/30 shrink-0">
                                    Contact
                                  </span>
                                )}
                                {isBotChat(chat.id) && (
                                  <span className="flex h-5 items-center rounded-full bg-[var(--color-info)]/10 px-1.5 text-[11px] text-[var(--color-info)] font-semibold border border-[var(--color-info)]/20 shrink-0 ml-1">
                                    BOT
                                  </span>
                                )}
                              </div>
                              <span className="text-[12px] text-[var(--nova-text-muted)] font-normal shrink-0 ml-2">
                                {chat.time}
                              </span>
                            </div>

                            <div className="flex items-center justify-between">
                              <p className="text-[13px] text-[var(--nova-text-muted)] truncate font-normal leading-snug pr-2">
                                {snippetMatches ? (
                                  highlightMatch(chat.snippet, searchQuery)
                                ) : matchingHistMsg ? (
                                  <span>
                                    {highlightMatch(matchingHistMsg.text || '', searchQuery)}
                                  </span>
                                ) : (
                                  highlightMatch(chat.snippet, searchQuery)
                                )}
                              </p>

                              <div className="flex items-center gap-1.5 shrink-0">
                                {pinnedChatIds.has(chat.id) && (
                                  <div className="text-[var(--nova-text-muted)]">
                                    <Pin className="w-3.5 h-3.5 fill-current rotate-45" />
                                  </div>
                                )}
                                {unreadCount > 0 && (
                                  <div data-testid={`unread-${chat.id}`} className="min-w-[20px] h-5 px-1.5 rounded-full bg-[var(--nova-accent-color)] text-[var(--nova-on-accent)] text-[12px] font-bold flex items-center justify-center shadow-md shadow-[var(--nova-accent-color)]/30">
                                    {unreadCount}
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      </motion.div>
                      );
                    })}
                  </div>
                )}

                {/* 2. Matching Messages in Conversation History */}
                {(searchFilter === 'all' || searchFilter === 'messages') && matchedMessages.length > 0 && (
                  <div className="space-y-2 pt-1">
                    <div className="text-[12px] font-bold text-[var(--nova-text-muted)] uppercase tracking-wider px-1">
                      Found in Messages ({matchedMessages.length})
                    </div>
                    {matchedMessages.map((match) => (
                      <div
                        key={match.messageId}
                        data-testid="message-search-result"
                        onClick={() => handleChatClick(match.chatId, match.isChannel)}
                        role="button"
                        onKeyDown={activateButtonLikeRowOnKeyDown}
                        onKeyUp={activateButtonLikeRowOnKeyUp}
                        tabIndex={0}
                        className="group bg-[var(--nova-surface-raised)]/90 hover:bg-[var(--nova-surface-raised)] active:bg-[var(--nova-surface-high)] border border-[var(--nova-border-color)] rounded-[10px] p-3 transition-colors duration-150 cursor-pointer flex items-start gap-3 shadow-sm"
                      >
                        <div className="w-9 h-9 rounded-full overflow-hidden border border-[var(--nova-border-subtle)] bg-[var(--nova-surface-high)] shrink-0 mt-0.5">
                          {match.isChannel ? (
                            <div className="w-full h-full bg-[var(--nova-accent-color)] flex items-center justify-center text-[var(--nova-on-accent)] text-xs font-bold">
                              CH
                            </div>
                          ) : (
                            <LazyMedia
                              src={match.chatAvatar}
                              alt=""
                              className="w-full h-full object-cover"
                            />
                          )}
                        </div>

                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between mb-1">
                            <span className="font-semibold text-[var(--nova-text-primary)] text-xs truncate">
                              {match.chatName}
                              <span className="text-[11px] text-[var(--nova-text-muted)] font-normal ml-2">
                                · {match.senderName}
                              </span>
                            </span>
                            <span className="text-[11px] text-[var(--nova-text-muted)] shrink-0">
                              {match.time}
                            </span>
                          </div>
                          <p className="text-xs text-[var(--nova-text-secondary)] leading-snug line-clamp-2">
                            {highlightMatch(match.text, searchQuery)}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      ) : (
        /* NORMAL VIEW: STORIES, CUSTOM FOLDER TABS, AND CHATS LIST */
        <>
          {/* Stories Row */}
          <div className="pt-1 pb-3 px-5 shrink-0">
            <div ref={storiesRef} className="flex gap-2.5 overflow-x-auto no-scrollbar scroll-smooth" data-testid="stories-row">
              <button
                data-testid="add-story-button"
                onClick={() => setIsStoryComposerOpen(true)}
                className="w-[76px] h-[96px] shrink-0 flex flex-col items-center gap-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)] active:scale-95 transition cursor-pointer"
                aria-label={t('stories.addStory')}
              >
                <span className="w-[68px] h-[68px] rounded-full border-2 border-dashed border-[var(--nova-accent-color)]/70 bg-[var(--nova-accent-color)]/10 flex items-center justify-center shadow-[0_0_0_3px_color-mix(in_srgb,var(--nova-accent-color)_12%,transparent)]">
                  <span className="w-9 h-9 rounded-full bg-[var(--nova-accent-color)]/20 border border-[var(--nova-accent-color)]/50 flex items-center justify-center">
                    <Plus className="w-4 h-4" />
                  </span>
                </span>
                <span className="text-[11px] font-medium text-center leading-tight max-w-[76px] truncate">
                  {t('stories.addStory')}
                </span>
              </button>
              {storyFeed.map((story, index) => (
                <button
                  key={story.id}
                  data-testid={`story-item-${story.id}`}
                  onClick={() => setStoryViewerIndex(index)}
                  className="w-[76px] h-[96px] shrink-0 flex flex-col items-center gap-1.5 group focus:outline-none active:scale-95 transition cursor-pointer"
                  aria-label={`${story.name}${isStoryScheduled(story, now) ? `, ${t('stories.scheduled')}` : story.unreadCount > 0 ? `, ${t('chats.unreadBadge', { count: story.unreadCount })}` : ''}`}
                >
                  <span className="relative block w-[68px] h-[68px] rounded-full p-[2px] bg-[var(--nova-accent-color)] shadow-[0_3px_14px_color-mix(in_srgb,var(--nova-accent-color)_14%,transparent)]">
                    <span className="relative block w-full h-full rounded-full overflow-hidden border-2 border-[var(--nova-canvas)] bg-[var(--nova-surface-high)]">
                      <LazyMedia
                        src={story.coverImage}
                        alt={story.name}
                        className="w-full h-full rounded-full object-cover group-hover:scale-105 transition duration-300"
                      />
                      <span className="absolute inset-0 rounded-full bg-gradient-to-t from-black/35 via-transparent to-black/10" />
                    </span>
                    <span className="absolute -top-0.5 -right-0.5 min-w-5 h-5 px-1 rounded-full bg-[var(--nova-surface)] border border-[var(--nova-border-subtle)] text-[10px] font-semibold text-[var(--nova-text-primary)] flex items-center justify-center">
                      {isStoryScheduled(story, now) ? <Clock className="w-3 h-3" /> : story.unreadCount}
                    </span>
                  </span>
                  <span className="text-[11px] font-medium text-[var(--text-secondary)] text-center truncate max-w-[76px] leading-tight">
                    {story.name}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* DYNAMIC FOLDER TABS SYSTEM WITH CREATE/MANAGE MODAL BUTTON */}
          <div ref={folderTabsRef} className="px-5 py-2 flex items-center gap-2 overflow-x-auto no-scrollbar shrink-0 max-w-full" data-testid="folder-tabs">
            {folders.map((folder) => {
              const isActive = activeFolderId === folder.id;
              const badge = getFolderBadge(folder);

              return (
                <div key={folder.id} className="relative group shrink-0">
                  <button
                    onClick={() => setActiveFolderId(folder.id)}
                    className={`min-h-11 px-3.5 py-2 rounded-[8px] text-xs font-semibold whitespace-nowrap transition-colors duration-150 motion-reduce:transition-none cursor-pointer flex items-center gap-1.5 active:scale-[0.98] ${
                      isActive
                        ? 'bg-[var(--nova-accent-color)] text-[var(--text-on-accent)] shadow-md shadow-[var(--nova-accent-color)]/25'
                        : 'bg-[var(--bg-surface-2)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] border border-[var(--border-strong)]'
                    }`}
                    aria-current={isActive ? 'page' : undefined}
                  >
                    <span>{getFolderLabel(folder)}</span>
                    {badge && (
                      <span
                        className={`text-[11px] px-1.5 py-0.2 rounded-full ${
                          isActive ? 'bg-[var(--nova-accent-color)]/[0.15] text-[var(--text-on-accent)]' : 'text-[var(--text-tertiary)]'
                        }`}
                      >
                        {badge}
                      </span>
                    )}
                  </button>

                  {/* Edit icon for custom folders */}
                  {!folder.isDefault && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setEditingFolder(folder);
                        setIsFolderModalOpen(true);
                      }}
                      className="absolute -top-3 -right-3 z-10 group flex h-11 w-11 min-h-11 min-w-11 items-center justify-center rounded-[10px] bg-transparent border-0 shadow-none opacity-100 transition-colors duration-150 motion-reduce:transition-none cursor-pointer sm:-top-1 sm:-right-1 sm:h-8 sm:w-8 sm:min-h-0 sm:min-w-0 sm:opacity-0 sm:group-hover:opacity-100"
                      aria-label={t('common.editFolder') ?? `Edit folder ${folder.name}`}
                      title={t('common.edit')}
                    >
                      <span className="flex h-4 w-4 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--bg-surface-2)] text-[var(--text-secondary)] transition group-hover:bg-[var(--nova-accent-color)] group-hover:text-[var(--text-on-accent)]"><Settings className="w-2.5 h-2.5" /></span>
                    </button>
                  )}
                </div>
              );
            })}

            <button
              onClick={toggleSelectMode}
              className={`h-11 w-11 min-h-11 min-w-11 rounded-[10px] border flex items-center justify-center transition-colors duration-150 motion-reduce:transition-none active:scale-[0.98] shrink-0 ${selectMode ? 'border-[var(--nova-accent-color)] bg-[var(--nova-accent-color)]/15 text-[var(--nova-accent-color)]' : 'border-[var(--border-strong)] bg-[var(--bg-surface-2)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'}`}
              aria-label={selectMode ? t('common.cancel') : `${t('common.select')} ${t('common.chats')}`}
              title={selectMode ? t('common.cancel') : `${t('common.select')} ${t('common.chats')}`}
              data-testid="chats-select-mode"
            >
              {selectMode ? <X className="w-4 h-4" /> : <Check className="w-4 h-4" />}
            </button>

            {/* Plus button to create new folder */}
            <button
              onClick={() => {
                setEditingFolder(null);
                setIsFolderModalOpen(true);
              }}
              className="w-8 h-8 min-w-[44px] min-h-[44px] rounded-[10px] bg-[var(--bg-surface-2)] hover:bg-[var(--nova-accent-color)] text-[var(--text-secondary)] hover:text-[var(--text-on-accent)] hover:shadow-md hover:shadow-[var(--nova-accent-color)]/25 border border-[var(--border-strong)] flex items-center justify-center transition active:scale-95 cursor-pointer shrink-0"
              aria-label={t('foldersObj.addAnother') ?? 'Create new folder'}
              title={t('foldersObj.title') ?? 'Folders'}
              data-testid="chats-create-folder"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>

          {/* One-time hint teaching the swipe gesture for archive/pin/mute/delete */}
          {!swipeHintDismissed && !isSearching && currentFolder?.filterType !== 'channels' && (
            <div className="mx-4 mb-2 px-3 py-2 rounded-[10px] bg-[var(--nova-surface-raised)] border border-[var(--nova-border-subtle)] flex items-center gap-2 animate-in slide-in-from-bottom-2 duration-150 motion-reduce:animate-none">
              <Clock className="w-4 h-4 text-[var(--nova-accent-color)] shrink-0" />
              <span className="text-[12px] text-[var(--nova-text-secondary)]">
                {t('chats.swipeHint')}
              </span>
              <button
                onClick={() => {
                  setSwipeHintDismissed(true);
                  try {
                    localStorage.setItem('nova_chats_swipe_hint_dismissed', 'true');
                  } catch { void 0; }
                }}
                className="ml-auto p-1 text-[var(--nova-text-muted)] hover:text-[var(--nova-text-primary)] transition cursor-pointer"
                aria-label={t('chats.swipeHintDismiss')}
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          )}

          {/* Chats List Filtered by Active Folder */}
          <div className="flex-1 overflow-y-auto px-5 pt-2 pb-24 lg:pb-6 space-y-2.5">
            {currentFolder?.filterType === 'channels' && !isSearching && (
              <CommunitiesPanel
                channels={channels}
                localFingerprint={localFingerprint}
                onOpenChannel={onOpenChannel}
                onOpenChat={onSelectChat}
              />
            )}
            {hiddenEnabled && hiddenIds.size > 0 && (
              hiddenRevealed ? (
                <button
                  type="button"
                  data-testid="hidden-chats-lock"
                  onClick={() => setHiddenRevealed(false)}
                  className="mb-2 flex w-full items-center gap-2 rounded-[10px] border border-[var(--border)] bg-[var(--bg-surface-2)] px-4 py-2 text-sm text-[var(--text-secondary)]"
                >
                  <Lock className="h-4 w-4" /> {t('chats.hidden_hiddenLock', { defaultValue: 'Hide hidden chats' })}
                </button>
              ) : (
                <button
                  type="button"
                  data-testid="hidden-chats-open"
                  onClick={() => { setPinValue(''); setPinError(false); setPinPromptOpen(true); }}
                  className="mb-2 flex w-full items-center gap-2 rounded-[10px] border border-[var(--border)] bg-[var(--bg-surface-2)] px-4 py-2 text-sm text-[var(--text-secondary)]"
                >
                  <EyeOff className="h-4 w-4" /> {t('chats.hidden_hiddenOpen', { defaultValue: 'Hidden chats' })}
                </button>
              )
            )}
            {categoryChats.length === 0 ? (
              /* Empty Folder State */
              <div data-testid="chats-empty-state" className="flex min-h-[200px] flex-col items-center justify-center py-8 px-4 text-center animate-in fade-in">
                <div className="w-14 h-14 rounded-[10px] bg-[var(--nova-surface-raised)] border border-[var(--nova-border-subtle)] flex items-center justify-center text-[var(--nova-text-muted)] mb-4 shadow-inner">
                  {activeFolderId === 'all' ? (
                    <MessageSquare className="w-6 h-6 text-[var(--nova-accent-color)]" />
                  ) : (
                    <FolderPlus className="w-6 h-6 text-[var(--nova-accent-color)]" />
                  )}
                </div>
                <p className="text-sm font-semibold text-[var(--nova-text-primary)]">
                  {activeFolderId === 'all' ? t('chats.emptyState') : t('chats.folderEmpty')}
                </p>
                <p className="text-xs leading-relaxed text-[var(--nova-text-muted)] mt-1 max-w-[240px]">
                  {activeFolderId === 'all' ? t('chats.emptyStateSubtitle') : t('chats.folderEmptySubtitle')}
                </p>
                <button
                  type="button"
                  data-testid="chats-empty-new-chat"
                  onClick={() => setNewChatModalOpen(true)}
                  className="nova-action-cta mt-4 min-h-11 px-4 rounded-[10px] bg-[var(--nova-accent-color)] text-[var(--nova-on-accent)] text-sm font-semibold hover:brightness-110 active:scale-[0.98] transition cursor-pointer"
                >
                  {t('chats.newChat')}
                </button>
                {activeFolderId === 'all' && (
                  <button
                    type="button"
                    onClick={() => setGettingStartedOpen(true)}
                    className="mt-2 min-h-10 px-3 rounded-[8px] text-xs font-medium text-[var(--nova-accent-color)] transition-colors duration-150 motion-reduce:transition-none hover:bg-[var(--nova-overlay-weak)]"
                    data-testid="chats-empty-help"
                  >
                    {t('gettingStarted.howToAddContact')}
                  </button>
                )}
                {activeFolderId !== 'all' && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingFolder(currentFolder);
                      setIsFolderModalOpen(true);
                    }}
                    className="mt-2 min-h-10 px-3 rounded-[8px] text-xs font-medium text-[var(--nova-text-secondary)] hover:bg-[var(--nova-overlay-weak)] transition-colors duration-150 motion-reduce:transition-none cursor-pointer"
                    aria-label={t('chats.manageFolderChats', { defaultValue: 'Manage folder chats' })}
                  >
                    {t('chats.manageFolderChats', { defaultValue: 'Manage folder chats' })}
                  </button>
                )}
              </div>
            ) : (
              categoryChats.map((chat) => {
                const isSelected = activeChatId === chat.id;
                const unreadCount = readChats.has(chat.id) ? 0 : chat.unreadCount || 0;
                const isSwipingThis = swipingChatId === chat.id;
                const previewText = drafts[chat.id]
                  ? `${t('chat.draft')}: ${drafts[chat.id]}`
                  : chat.isTyping
                    ? `${chat.name} ${t('chat.typing')}`
                    : chat.lastMessageType === 'voice'
                      ? t('chat.voiceMessage')
                      : chat.lastMessageType === 'image'
                        ? t('chat.photo')
                        : chat.lastMessageType === 'file'
                          ? t('chat.file')
                          : chat.snippet;
                return (
                <motion.div
                  key={chat.id}
                  onTouchStart={(e) => { handleTouchStart(e, chat.id); startLongPress(e, chat.id); }}
                  onTouchMove={(e) => { handleTouchMove(e); cancelLongPress(); }}
                  onTouchEnd={() => { handleTouchEnd(chat.id, chat.isChannel); cancelLongPress(); }}
                  onTouchCancel={() => { resetSwipe(); cancelLongPress(); }}
                  className="relative overflow-hidden"
                          data-swipe-motion={prefersReducedMotion ? 'reduced' : 'spring'}
                          data-swipe-phase={isSwipingThis ? (Math.abs(swipeOffset) > 0 ? 'dragging' : 'tracking') : 'idle'}
                          animate={{ x: isSwipingThis ? -swipeOffset : 0 }}
                          transition={isSwipingThis && isSwipingRef.current ? { duration: 0 } : swipeSettleTransition}
                  >
                  {/* Swipe Action Buttons - Left swipe (archive) and Right swipe (read/unread) */}
                  {/* Left swipe actions (revealed from right) */}
                  <motion.div className={`absolute inset-y-0 right-0 z-0 flex items-center gap-1 pr-2 ${isSwipingThis && swipeOffset > 0 ? 'pointer-events-auto' : 'pointer-events-none'}`} data-testid={`chat-row-actions-left-${chat.id}`} aria-hidden={!isSwipingThis || swipeOffset <= 0} data-swipe-interactive={isSwipingThis && swipeOffset > 0 ? 'true' : 'false'}
                    animate={{ opacity: isSwipingThis && swipeOffset > 0 ? 1 : 0 }}
                    transition={swipeRevealTransition}
                    data-swipe-motion={prefersReducedMotion ? 'reduced' : 'spring'} style={{
                            width: '320px',
                            pointerEvents: isSwipingThis && swipeOffset > 0 ? 'auto' : 'none',
                            visibility: isSwipingThis && swipeOffset > 0 ? 'visible' : 'hidden',
                          }}>
                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); handlePinToggle(chat.id); resetSwipe(); }}
                      className="group relative flex h-11 w-11 min-h-11 min-w-11 items-center justify-center rounded-[10px] bg-transparent transition-colors duration-150 motion-reduce:transition-none active:scale-[0.98] cursor-pointer"
                      aria-label={pinnedChatIds.has(chat.id) ? t('common.unpin') : t('common.pin')}
                      title={pinnedChatIds.has(chat.id) ? 'Unpin' : 'Pin'}
                    >
                      <span className="flex h-10 w-10 items-center justify-center rounded-[8px] bg-[var(--nova-accent-color)]/20 text-[var(--nova-accent-text)] transition-colors duration-150 motion-reduce:transition-none group-hover:bg-[var(--nova-accent-color)]/30"><Pin className={`w-4 h-4 ${pinnedChatIds.has(chat.id) ? 'fill-current' : ''}`} /></span>
                    </button>
                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); handleArchiveToggle(chat.id); resetSwipe(); }}
                      className="group relative flex h-11 w-11 min-h-11 min-w-11 items-center justify-center rounded-[10px] bg-transparent transition-colors duration-150 motion-reduce:transition-none active:scale-[0.98] cursor-pointer"
                      aria-label={archivedChatIds.has(chat.id) ? t('actions.unarchive') : t('actions.archive')}
                      title={archivedChatIds.has(chat.id) ? 'Unarchive' : 'Archive'}
                    >
                      <span className="flex h-10 w-10 items-center justify-center rounded-[8px] bg-[var(--bg-surface-2)] text-[var(--text-secondary)] transition-colors duration-150 motion-reduce:transition-none group-hover:bg-[var(--bg-hover)] group-hover:text-[var(--text-primary)]"><Archive className={`w-4 h-4 ${archivedChatIds.has(chat.id) ? 'rotate-180' : ''}`} /></span>
                    </button>
                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); handleDeleteChat(chat.id); resetSwipe(); }}
                      className="group relative flex h-11 w-11 min-h-11 min-w-11 items-center justify-center rounded-[10px] bg-transparent transition-colors duration-150 motion-reduce:transition-none active:scale-[0.98] cursor-pointer"
                      aria-label={t('common.delete', { defaultValue: 'Delete' })}
                      title={t('chats.actions.delete')}
                    >
                      <span className="flex h-10 w-10 items-center justify-center rounded-[8px] bg-red-500/20 text-red-400 transition-colors duration-150 motion-reduce:transition-none group-hover:bg-red-500/30"><Trash2 className="w-4 h-4" /></span>
                    </button>
                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); handleMuteToggle(chat.id); resetSwipe(); }}
                      className="group relative flex h-11 w-11 min-h-11 min-w-11 items-center justify-center rounded-[10px] bg-transparent transition-colors duration-150 motion-reduce:transition-none active:scale-[0.98] cursor-pointer"
                      aria-label={t('common.mute', { defaultValue: 'Mute' })}
                      title={t('chats.actions.mute')}
                    >
                      <span className="flex h-10 w-10 items-center justify-center rounded-[8px] bg-gray-500/20 text-gray-400 transition-colors duration-150 motion-reduce:transition-none group-hover:bg-gray-500/30"><VolumeX className="w-4 h-4" /></span>
                    </button>
                  </motion.div>

                  {/* Right swipe actions (revealed from left) - Read/Unread */}
                  <motion.div className={`absolute inset-y-0 left-0 z-0 flex items-center gap-1 pl-2 justify-end ${isSwipingThis && swipeOffset < 0 ? 'pointer-events-auto' : 'pointer-events-none'}`} data-testid={`chat-row-actions-right-${chat.id}`} aria-hidden={!isSwipingThis || swipeOffset >= 0} data-swipe-interactive={isSwipingThis && swipeOffset < 0 ? 'true' : 'false'}
                    animate={{ opacity: isSwipingThis && swipeOffset < 0 ? 1 : 0 }}
                    transition={swipeRevealTransition}
                    data-swipe-motion={prefersReducedMotion ? 'reduced' : 'spring'} style={{
                            width: '120px',
                            visibility: isSwipingThis && swipeOffset < 0 ? 'visible' : 'hidden',
                          }}>
                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); handleReadUnreadToggle(chat.id); resetSwipe(); }}
                      className="group relative flex h-11 w-11 min-h-11 min-w-11 items-center justify-center rounded-[10px] bg-transparent transition-colors duration-150 motion-reduce:transition-none active:scale-[0.98] cursor-pointer"
                      aria-label={readChats.has(chat.id) ? t('chat.markUnread') : t('chat.markRead')}
                      title={readChats.has(chat.id) ? 'Mark unread' : 'Mark read'}
                    >
                      <span className="flex h-10 w-10 items-center justify-center rounded-[8px] bg-green-500/20 text-green-400 transition-colors duration-150 motion-reduce:transition-none group-hover:bg-green-500/30">
                        <Check className="w-4 h-4" />
                      </span>
                    </button>
                  </motion.div>

                  {/* Selection Checkbox (Select Mode) */}
                  {selectMode && (
                    <div className="flex items-center justify-center mr-2 shrink-0">
                      <input
                        type="checkbox"
                        checked={selectedChatIds.has(chat.id)}
                        onChange={(e) => { e.stopPropagation(); toggleChatSelection(chat.id); }}
                        onClick={(e) => e.stopPropagation()}
                        className="w-5 h-5 rounded border-2 border-[var(--nova-accent-color)] bg-transparent appearance-none cursor-pointer checked:bg-[var(--nova-accent-color)] checked:border-[var(--nova-accent-color)] checked:after:content-['✓'] checked:after:text-[var(--fixed-white-100)] checked:after:flex checked:after:items-center checked:after:justify-center transition-all duration-150"
                        aria-label={t('chat.messageActions.select')}
                      />
                    </div>
                  )}

                  {/* Chat Row Content - Velvet Monolith */}
                  <div
                    data-testid={`chat-row-${chat.id}`}
                    onClick={() => selectMode ? toggleChatSelection(chat.id) : handleChatClick(chat.id, chat.isChannel)}
                    role="button"
                    onKeyDown={activateButtonLikeRowOnKeyDown}
                    onKeyUp={activateButtonLikeRowOnKeyUp}
                    tabIndex={0}
                    className={`nova-chat-list-row group relative z-10 min-h-[72px] overflow-hidden border rounded-[10px] p-2.5 transition-colors duration-150 cursor-pointer flex items-center gap-2.5 hover:bg-[var(--bg-surface)] active:bg-[var(--bg-hover)] border-[var(--border)] hover:border-[var(--nova-accent-color)]/30 motion-reduce:transition-none ${
                      isSelected
                        ? 'bg-[var(--accent-soft)] border-[var(--nova-accent-color)]/40 ring-1 ring-[var(--nova-accent-color)]/20'
                        : ''
                    }`}
                  >
                  {/* Avatar Slot - 48-52dp, soft rounding */}
                  <div className="relative shrink-0">
                    {chat.isChannel ? (
                      <div className="w-12 h-12 rounded-[var(--radius-lg)] bg-gradient-to-br from-[var(--relay-accent)] to-[var(--relay-border)] flex items-center justify-center text-[var(--text-on-accent)] font-bold">
                        <svg className="w-6 h-6 fill-current" viewBox="0 0 24 24">
                          <path d="M12 2L10 7H14L12 2ZM7 6L9 9H5L7 6ZM17 6L15 9H19L17 6ZM11 11H13V19H15V22H9V19H11V11ZM4 11H7V15C7 16.5 8 17.5 9.5 17.8V15.5C8.8 15.2 8.5 14.5 8.5 13.8V11H4ZM20 11H17V15C17 16.5 16 17.5 14.5 17.8V15.5C15.2 15.2 15.5 14.5 15.5 13.8V11H20Z" />
                        </svg>
                      </div>
                    ) : chat.groupAvatars ? (
                      <div className="w-12 h-12 rounded-[var(--radius-lg)] bg-[var(--bg-surface-2)] relative overflow-hidden border border-[var(--border-strong)] flex items-center justify-center">
                        <div className="absolute top-0.5 left-1 w-6 h-6 rounded-full overflow-hidden border border-[var(--border-strong)]">
                          <LazyMedia src={chat.groupAvatars[0]} alt="" className="w-full h-full object-cover" />
                        </div>
                        <div className="absolute top-0.5 right-1 w-6 h-6 rounded-full overflow-hidden border border-[var(--border-strong)]">
                          <LazyMedia src={chat.groupAvatars[1]} alt="" className="w-full h-full object-cover" />
                        </div>
                        <div className="absolute bottom-0.5 left-3 w-6 h-6 rounded-full overflow-hidden border border-[var(--border-strong)]">
                          <LazyMedia src={chat.groupAvatars[2]} alt="" className="w-full h-full object-cover" />
                        </div>
                      </div>
                    ) : chat.isRelay ? (
                      <div className="w-12 h-12 rounded-[var(--radius-lg)] overflow-hidden border-2 border-[var(--relay-border)] bg-[var(--relay-bg)] relative shadow-[0_2px_8px_rgba(0,0,0,0.3)] ring-2 ring-[var(--relay-accent)]/30">
                        <div className="w-full h-full flex items-center justify-center">
                          <span className="w-6 h-6 rounded-full border-2 border-[var(--relay-border)] bg-[var(--relay-accent)]/20 flex items-center justify-center">
                            <svg className="w-3.5 h-3.5 fill-[var(--relay-accent)]" viewBox="0 0 24 24"><path d="M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10zm0-2c-4.411 0-8-3.589-8-8s3.589-8 8-8 8 3.589 8 8-3.589 8-8 8zm-1-13h2v6h-2zm0 8h2v2h-2z"/></svg>
                          </span>
                        </div>
                        <span className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-[var(--relay-accent)] text-[var(--text-on-accent)] text-[9px] font-bold flex items-center justify-center">R</span>
                      </div>
                    ) : (
                      <div className="w-12 h-12 rounded-[var(--radius-lg)] overflow-hidden border border-[var(--border-strong)] bg-[var(--bg-surface-2)] relative shadow-[0_2px_8px_rgba(0,0,0,0.2)] ring-2 ring-[var(--fixed-white-3)]">
                        <LazyMedia
                          src={chat.avatar}
                          alt=""
                          className="w-full h-full object-cover"
                          placeholder={<span className="flex h-full w-full items-center justify-center bg-[var(--bg-surface-2)] text-xs font-bold text-[var(--text-tertiary)]">{chat.name.slice(0, 2).toUpperCase()}</span>}
                        />
                      </div>
                    )}
                  </div>

                  {/* Middle Content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2 mb-1">
                      <div className="flex min-w-0 flex-1 items-center gap-1.5 overflow-hidden">
                        <h2 className="font-semibold text-[var(--text-primary)] text-[15px] truncate tracking-tight">
                          {chat.name}
                        </h2>
                        {isBotChat(chat.id) && (
                          <span className="flex h-5 items-center rounded-full bg-[var(--color-info)]/10 px-1.5 text-[10px] text-[var(--color-info)] font-semibold border border-[var(--color-info)]/20 shrink-0">
                            BOT
                          </span>
                        )}
                        {chat.isRelay && (
                          <span className="flex h-5 items-center rounded-full bg-[var(--relay-accent)]/10 px-1.5 text-[10px] text-[var(--relay-accent)] font-semibold border border-[var(--relay-accent)]/20 shrink-0">
                            Relay
                          </span>
                        )}
                      </div>
                      <span className="ml-2 shrink-0 text-right text-[12px] font-normal tabular-nums text-[var(--text-tertiary)] whitespace-nowrap">
                        {chat.time}
                      </span>
                    </div>

                    <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
                      <p className="min-w-0 flex-1 truncate pr-1 text-[13px] font-normal leading-snug text-[var(--text-secondary)] max-h-[36px] line-clamp-2">
                        {drafts[chat.id] ? (
                          <>
                            <span className="text-[var(--nova-accent-color)] font-medium">{t('chat.draft', { defaultValue: 'Draft' })}: </span>
                            <span className="text-[var(--text-primary)]">{drafts[chat.id]}</span>
                          </>
                        ) : chat.isTyping ? (
                          <>
                            <span className="text-[var(--text-tertiary)] italic">{chat.name} </span>
                            <span className="text-[var(--text-tertiary)]">{t('chat.typing', { defaultValue: 'is typing...' })}</span>
                          </>
                        ) : chat.lastMessageType === 'voice' ? (
                          <>
                            <span className="flex items-center gap-1">
                              <svg className="w-3.5 h-3.5 text-[var(--text-tertiary)]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="22"/><line x1="8" y1="22" x2="16" y2="22"/></svg>
                            </span>
                            <span className="text-[var(--text-tertiary)]">{t('chat.voiceMessage', { defaultValue: 'Voice message' })}</span>
                          </>
                        ) : chat.lastMessageType === 'image' ? (
                          <>
                            <span className="flex items-center gap-1">
                              <svg className="w-3.5 h-3.5 text-[var(--text-tertiary)]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="M21 15l-5-5L5 21"/></svg>
                            </span>
                            <span className="text-[var(--text-tertiary)]">{t('chat.photo', { defaultValue: 'Photo' })}</span>
                          </>
                        ) : chat.lastMessageType === 'file' ? (
                          <>
                            <span className="flex items-center gap-1">
                              <svg className="w-3.5 h-3.5 text-[var(--text-tertiary)]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
                            </span>
                            <span className="text-[var(--text-tertiary)]">{t('chat.file', { defaultValue: 'File' })}</span>
                          </>
                        ) : (
                          chat.snippet
                        )}
                      </p>

                      <div className="ml-auto flex max-w-full shrink-0 flex-wrap items-center justify-end gap-1.5">
                        {pinnedChatIds.has(chat.id) && (
                          <span className="text-[var(--nova-accent-color)]" title={t('common.pinned')}>
                            <Pin className="w-3.5 h-3.5 fill-current" />
                          </span>
                        )}
                        {chat.isMuted && (
                          <span className="text-[var(--text-tertiary)]" title={t('common.muted')}>
                            <VolumeX className="w-3.5 h-3.5" />
                          </span>
                        )}
                        {joinIndicators[chat.id]?.pending > 0 && (
                          <span
                            data-testid={`join-pending-${chat.id}`}
                            title={t('chats.joinRequestsBadge', { count: joinIndicators[chat.id].pending })}
                            className="min-w-[20px] h-5 px-1.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-400/40 text-[11px] font-bold flex items-center justify-center gap-1"
                          >
                            <Users className="w-3 h-3" />
                            {joinIndicators[chat.id].pending}
                          </span>
                        )}
                        {joinIndicators[chat.id]?.membership === 'pending' && (
                          <span
                            data-testid={`join-waiting-${chat.id}`}
                            title={t('chats.joinWaiting')}
                            className="text-[11px] px-1.5 py-0.5 rounded-full bg-[var(--bg-surface-2)] text-[var(--text-secondary)] border border-[var(--border-strong)] flex items-center gap-1"
                          >
                            <Clock className="w-3 h-3" />
                            {t('chats.joinWaiting')}
                          </span>
                        )}
                        {unreadCount > 0 && (
                          <div data-testid={`unread-${chat.id}`} className="min-w-[20px] h-5 px-1.5 rounded-full bg-[var(--unread-badge-bg)] text-[var(--unread-badge-text)] text-[12px] font-bold flex items-center justify-center shadow-[0_2px_6px_rgba(0,0,0,0.3)]">
                            {unreadCount > 99 ? '99+' : unreadCount}
                          </div>
                        )}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleArchiveToggle(chat.id);
                          }}
                          className="nova-row-quick-action group flex h-11 w-11 min-h-11 min-w-11 shrink-0 items-center justify-center rounded-[10px] bg-transparent transition-colors duration-150 motion-reduce:transition-none cursor-pointer sm:h-8 sm:w-8 sm:min-h-0 sm:min-w-0"
                          aria-label={
                            archivedChatIds.has(chat.id)
                              ? t('actions.unarchive', { defaultValue: 'Unarchive chat' })
                              : t('actions.archive', { defaultValue: 'Archive chat' })
                          }
                          title={
                            archivedChatIds.has(chat.id)
                              ? t('actions.unarchive', { defaultValue: 'Unarchive chat' })
                              : t('actions.archive', { defaultValue: 'Archive chat' })
                          }
                        >
                          <span className="flex h-8 w-8 items-center justify-center rounded-[8px] bg-[var(--nova-overlay-weak)] text-[var(--nova-text-secondary)] transition-colors duration-150 motion-reduce:transition-none group-hover:bg-[var(--nova-overlay-medium)] group-hover:text-[var(--nova-text-primary)]">
                            {archivedChatIds.has(chat.id) ? (
                              <Archive className="w-3 h-3" />
                            ) : (
                              <Archive className="w-3 h-3 rotate-180" />
                            )}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handlePinToggle(chat.id);
                          }}
                          className="nova-row-quick-action group flex h-11 w-11 min-h-11 min-w-11 shrink-0 items-center justify-center rounded-[10px] bg-transparent transition-colors duration-150 motion-reduce:transition-none cursor-pointer sm:h-7 sm:w-7 sm:min-h-0 sm:min-w-0"
                          aria-label={
                            pinnedChatIds.has(chat.id)
                              ? t('common.unpin', { defaultValue: 'Unpin' })
                              : t('common.pin', { defaultValue: 'Pin' })
                          }
                          title={
                            pinnedChatIds.has(chat.id)
                              ? t('actions.unpin', { defaultValue: 'Unpin chat' })
                              : t('actions.pin', { defaultValue: 'Pin chat' })
                          }
                        >
                          <span className="flex h-7 w-7 items-center justify-center rounded-[8px] bg-[var(--nova-overlay-weak)] text-[var(--nova-text-secondary)] transition-colors duration-150 motion-reduce:transition-none group-hover:bg-[var(--nova-overlay-medium)] group-hover:text-[var(--nova-text-primary)]"><Pin className={`w-3 h-3 ${pinnedChatIds.has(chat.id) ? 'fill-[var(--nova-accent-color,#318bb9)]' : ''}`} /></span>
                        </button>
                      </div>
                      <ChevronRight className="nova-row-chevron h-5 w-5 shrink-0 text-[var(--text-tertiary)]" aria-hidden="true" />
                    </div>

                    {/* Pending join requests: an admin can decide without
                        opening the group; the card click stays untouched. */}
                    {joinIndicators[chat.id]?.pending > 0 && (
                      <div
                        data-testid={`join-actions-${chat.id}`}
                        className="mt-2 space-y-1"
                        onClick={(event) => event.stopPropagation()}
                      >
                        {joinIndicators[chat.id].requests.slice(0, 3).map((request) => (
                          <div key={request.fingerprint} className="flex items-center gap-1.5">
                            <span className="flex-1 min-w-0 truncate text-[11px] font-mono text-amber-200/80">
                              {request.name || request.fingerprint}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleJoinDecision(chat.id, request.fingerprint, true)}
                              aria-label={`${t('chat.approveJoinRequest')}: ${request.fingerprint}`}
                              className="px-2 py-0.5 rounded-md bg-[var(--nova-accent-color)]/20 border border-[var(--nova-accent-color)]/40 text-[10px] font-semibold text-[var(--nova-accent-color)] hover:bg-[var(--nova-accent-color)]/30 transition cursor-pointer shrink-0"
                            >
                              {t('chat.approveJoinRequest')}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleJoinDecision(chat.id, request.fingerprint, false)}
                              aria-label={`${t('chat.rejectJoinRequest')}: ${request.fingerprint}`}
                              className="px-2 py-0.5 rounded-md bg-[var(--nova-overlay-weak)] border border-[var(--nova-border-subtle)] text-[10px] font-semibold text-[var(--nova-text-secondary)] hover:bg-[var(--nova-overlay-medium)] hover:text-[var(--nova-text-primary)] transition cursor-pointer shrink-0"
                            >
                              {t('chat.rejectJoinRequest')}
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
                  </motion.div>
              );
            })
          )}
        </div>
      </>
    )}

{/* Floating Action Button (FAB) in the thumb zone for One-Handed Operation.
          The side follows the user's choice so a left-handed thumb reaches it. */}
        {listTab !== 'calls' && categoryChats.length > 0 && (
          <div
            className={`fixed safe-bottom-fab z-35 lg:hidden flex flex-col pointer-events-auto ${
              fabSide === 'right' ? 'right-4 items-end' : 'left-4 items-start'
            }`}
            data-fab-side={fabSide}
          >
        {/* FAB Quick Action Bottom Sheet / Menu */}
        {isFabMenuOpen && (
          <>
            <div
              className="fixed inset-0 z-40 bg-black/60 backdrop-blur-[2px] animate-in fade-in duration-200"
              onClick={() => setIsFabMenuOpen(false)}
            />
            <div
              ref={fabMenuDialogRef}
              role="dialog"
              aria-modal="true"
              aria-label={t('accessibility.menuButton')}
              className="relative z-50 mb-3 w-56 rounded-[14px] border border-[var(--nova-border-color)] bg-[var(--nova-surface-raised)]/98 p-2 shadow-2xl backdrop-blur-[2px] animate-in slide-in-from-bottom-5 zoom-in-95 duration-150 motion-reduce:animate-none space-y-1"
            >
              <button
                type="button"
onClick={() => {
                  setIsFabMenuOpen(false);
                  setNewChatModalOpen(true);
                }}
                className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-[8px] text-left text-xs font-semibold text-[var(--nova-text-primary)] hover:text-[var(--nova-text-primary)] hover:bg-[var(--nova-overlay-medium)] active:scale-[0.98] transition-colors duration-150 motion-reduce:transition-none cursor-pointer"
              >
                <div className="w-8 h-8 rounded-lg bg-[var(--nova-accent-color,#318bb9)]/20 text-[var(--nova-accent-color,#318bb9)] flex items-center justify-center">
                  <UserPlus className="w-4 h-4" />
                </div>
                <span>{t('chats.newChat', { defaultValue: 'New Chat' })}</span>
              </button>

              <button
                type="button"
                data-testid="chats-fab-new-group"
                onClick={() => {
                  setIsFabMenuOpen(false);
                  setGroupModalExisting(null);
                  setGroupModalOpen(true);
                }}
                className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-[8px] text-left text-xs font-semibold text-[var(--nova-text-primary)] hover:text-[var(--nova-text-primary)] hover:bg-[var(--nova-overlay-medium)] active:scale-[0.98] transition-colors duration-150 motion-reduce:transition-none cursor-pointer"
              >
                <div className="w-8 h-8 rounded-lg bg-purple-500/20 text-purple-400 flex items-center justify-center">
                  <Users className="w-4 h-4" />
                </div>
                <span>{t('chats.newGroup', { defaultValue: 'New Group' })}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setIsFabMenuOpen(false);
                  document.getElementById('vcf-file-input')?.click();
                }}
                className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-[8px] text-left text-xs font-semibold text-[var(--nova-text-primary)] hover:text-[var(--nova-text-primary)] hover:bg-[var(--nova-overlay-medium)] active:scale-[0.98] transition-colors duration-150 motion-reduce:transition-none cursor-pointer"
              >
                <div className="w-8 h-8 rounded-lg bg-[var(--nova-accent-color)]/15 text-[var(--nova-accent-text)] flex items-center justify-center">
                  <Upload className="w-4 h-4" />
                </div>
                <span>{t('contacts.import', { defaultValue: 'Import VCF' })}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  toggleFabSide();
                  setIsFabMenuOpen(false);
                }}
                className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-[8px] text-left text-xs font-semibold text-[var(--nova-text-primary)] hover:text-[var(--nova-text-primary)] hover:bg-[var(--nova-overlay-medium)] active:scale-[0.98] transition-colors duration-150 motion-reduce:transition-none cursor-pointer"
                aria-label={t('chats.fabOtherSide', { defaultValue: 'Move button to the other side' })}
              >
                <div className="w-8 h-8 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
                  <Hand className="w-4 h-4" />
                </div>
                <span>
                  {fabSide === 'right'
                    ? t('chats.fabMoveLeft', { defaultValue: 'Move button left (left hand)' })
                    : t('chats.fabMoveRight', { defaultValue: 'Move button right (right hand)' })}
                </span>
              </button>
            </div>
          </>
        )}

        <button
          type="button"
          data-testid="chats-mobile-fab"
          onClick={() => setIsFabMenuOpen((prev) => !prev)}
          className={`w-14 h-14 rounded-full flex items-center justify-center shadow-2xl transition-all duration-200 active:scale-90 cursor-pointer ${
            isFabMenuOpen
              ? 'bg-[var(--nova-overlay-medium)] text-[var(--nova-text-primary)] rotate-45'
              : 'nova-action-cta hover:scale-105'
          }`}
          aria-label={t('chats.newAction', { defaultValue: 'New Action' })}
          aria-haspopup="dialog"
          aria-expanded={isFabMenuOpen}
          title={t('chats.newAction', { defaultValue: 'New Action' })}
        >
          <Plus className="w-6 h-6 stroke-[2.5]" />
        </button>
          </div>
        )}

      <PrimaryNavigation items={primaryNavItems} />

      {/* Story Viewer Modal */}
      {storyViewerIndex !== null && storyFeed.length > 0 && (
        <StoryViewer
          stories={storyFeed}
          initialIndex={storyViewerIndex}
          now={now}
          onClose={() => setStoryViewerIndex(null)}
          onViewed={onViewStory}
          onDelete={onDeleteStory}
          onToggleReaction={onToggleStoryReaction}
        />
      )}

      <StoryComposerModal
        isOpen={isStoryComposerOpen}
        onClose={() => setIsStoryComposerOpen(false)}
        onPublish={(draft) => {
          onCreateStory?.(draft);
          setIsStoryComposerOpen(false);
        }}
      />

      <GettingStartedModal
        isOpen={gettingStartedOpen}
        onClose={() => setGettingStartedOpen(false)}
        onAddContact={() => {
          setGettingStartedOpen(false);
          setNewChatModalOpen(true);
        }}
      />

      <NewConversationModal
        isOpen={newChatModalOpen}
        dialogRef={newChatDialogRef}
        title={t('chat.newConversation')}
        anonymousLabel={t('gettingStarted.anonymousChat')}
        anonymousDescription={t('gettingStarted.anonymousChatDescription')}
        newGroupLabel={t('chats.newGroup')}
        newGroupDescription={t('gettingStarted.newGroupDescription')}
        contactsImportLabel={t('gettingStarted.importAddressBook')}
        contactsImportDescription={t('gettingStarted.importAddressBookDescription')}
        cancelLabel={t('common.cancel')}
        directChatLabel={t('gettingStarted.addContact')}
        directChatDescription={t('gettingStarted.addContactDescription')}
        directChatPlaceholder={t('gettingStarted.idOrInvitePlaceholder')}
        directChatSubmitLabel={t('gettingStarted.openPersonalChat')}
        directChatErrorFallback={t('errors.unknownError')}
        directChatInvalidError={t('gettingStarted.invalidInviteInput')}
        directChatHintTitle={t('gettingStarted.idHintTitle')}
        directChatHintBody={t('gettingStarted.idHintBody')}
        directChatExample={t('gettingStarted.idExample')}
        onClose={closeNewChatModal}
        onOpenAnonymous={onOpenAnonymous}
        onCreateGroup={() => {
          setGroupModalExisting(null);
          setGroupModalOpen(true);
        }}
        onImportVCF={handleImportVCF}
        onAddDirectChat={async (input) => {
          const chat = await createOrGetDirectChat(input);
          setGroupVersion((version) => version + 1);
          onSelectChat(chat.id);
        }}
      />

      {/* Group Modal (Create/Manage) */}
      <GroupModal
        isOpen={groupModalOpen}
        onClose={() => setGroupModalOpen(false)}
        existingGroup={groupModalExisting}
        onGroupCreated={(groupId) => {
          setGroupVersion((value) => value + 1);
        }}
      />

      {pinPromptOpen && (
        <div ref={hiddenPinDialogRef} role="dialog" aria-modal="true" aria-label={t('chats.hidden_hiddenOpen', { defaultValue: 'Hidden chats' })} aria-describedby="hidden-chats-pin-prompt" className="fixed inset-0 z-[80] flex items-center justify-center bg-black/60 p-4">
          <form
            onSubmit={(e) => { e.preventDefault(); void submitHiddenPin(); }}
            className="w-full max-w-xs rounded-[14px] border border-[var(--border)] bg-[var(--bg-app)] p-5"
          >
            <p id="hidden-chats-pin-prompt" className="mb-3 text-sm text-[var(--text-primary)]">{t('chats.hidden_pinPrompt', { defaultValue: 'Enter your PIN to show hidden chats' })}</p>
            <input
              type="password"
              inputMode="numeric"
              autoComplete="off"
              aria-label={t('chats.hidden_pinLabel', { defaultValue: 'PIN' })}
              value={pinValue}
              onChange={(e) => { setPinValue(e.target.value); setPinError(false); }}
              className="w-full rounded-[10px] border border-[var(--border)] bg-[var(--bg-surface-2)] px-3 py-2 text-[var(--text-primary)]"
            />
            {pinError && <p role="alert" className="mt-2 text-xs text-red-400">{t('chats.hidden_pinWrong', { defaultValue: 'Wrong PIN' })}</p>}
            <div className="mt-4 flex justify-end gap-2">
              <button type="button" onClick={closeHiddenPinPrompt} className="px-3 py-2 text-sm text-[var(--text-secondary)]">{t('chats.hidden_cancel', { defaultValue: 'Cancel' })}</button>
              <button type="submit" disabled={pinChecking || !pinValue} className="min-h-11 rounded-xl bg-[var(--nova-accent-color)] px-4 py-2 text-sm text-white disabled:opacity-50">{t('chats.hidden_show', { defaultValue: 'Show' })}</button>
            </div>
          </form>
        </div>
      )}

      {/* FOLDERS MANAGEMENT / CREATION MODAL */}
      <FolderModal
        isOpen={isFolderModalOpen}
        folders={folders}
        chats={listChats()}
        editingFolder={editingFolder}
        onSave={handleSaveFolder}
        onDelete={handleDeleteFolder}
        onClose={() => {
          setIsFolderModalOpen(false);
          setEditingFolder(null);
        }}
      />

      {/* Chat Row Context Menu (Long Press) */}
      {contextMenuChatId && contextMenuPosition && (() => {
        const chat = listChats().find(c => c.id === contextMenuChatId);
        if (!chat) return null;
        const isPinned = pinnedChatIds.has(chat.id);
        const isArchived = archivedChatIds.has(chat.id);
        const items = [
          {
            key: 'pin',
            label: isPinned ? t('common.unpin') : t('common.pin'),
            icon: <Pin className="w-5 h-5" />,
            onClick: () => { handlePinToggle(chat.id); closeContextMenu(); },
          },
          {
            key: 'archive',
            label: isArchived ? t('actions.unarchive') : t('actions.archive'),
            icon: <Archive className="w-5 h-5" />,
            onClick: () => { handleArchiveToggle(chat.id); closeContextMenu(); },
          },
          ...(hiddenEnabled
            ? [{
                key: 'hide',
                label: hiddenIds.has(chat.id) ? t('chats.hidden_unhide', { defaultValue: 'Unhide' }) : t('chats.hidden_hide', { defaultValue: 'Hide behind PIN' }),
                icon: hiddenIds.has(chat.id) ? <Eye className="w-5 h-5" /> : <EyeOff className="w-5 h-5" />,
                onClick: () => { handleHideToggle(chat.id); closeContextMenu(); },
              }]
            : []),
          {
            key: 'mute',
            label: t('common.mute'),
            icon: <VolumeX className="w-5 h-5" />,
            onClick: () => { handleMuteToggle(chat.id); closeContextMenu(); },
          },
          {
            key: 'delete',
            label: t('common.delete'),
            icon: <Trash2 className="w-5 h-5" />,
            onClick: () => { handleDeleteChat(chat.id); closeContextMenu(); },
            destructive: true,
          },
        ];
        return (
          <NovaContextMenu
            isOpen={true}
            onClose={closeContextMenu}
            items={items}
            position={contextMenuPosition}
          />
        );
      })()}
    </div>
  );
});
