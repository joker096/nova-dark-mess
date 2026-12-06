/**
 * Haptic feedback utilities for mobile devices.
 * Provides consistent tactile feedback across the app.
 * Supports both navigator.vibrate (Android/Web) and iOS haptic feedback API.
 */

export interface HapticPattern {
  light: () => void;
  medium: () => void;
  heavy: () => void;
  rigid: () => void;
  soft: () => void;
  success: () => void;
  warning: () => void;
  error: () => void;
  selection: () => void;
  impact: (style: 'light' | 'medium' | 'heavy' | 'rigid' | 'soft') => void;
  notification: (type: 'success' | 'warning' | 'error') => void;
  [key: string]: (...args: any[]) => void;
}

const vibrate = (pattern: number | number[]) => {
  if (typeof navigator !== 'undefined' && navigator.vibrate) {
    navigator.vibrate(pattern);
  }
};

// iOS haptic feedback API (available in Safari 16+ on iOS 16+)
const iOSHapticSupported = typeof navigator !== 'undefined' && 'haptics' in navigator;

// iOS impact feedback
const iOSImpact = (style: 'light' | 'medium' | 'heavy' | 'rigid' | 'soft') => {
  if (iOSHapticSupported && (navigator as any).haptics) {
    try {
      (navigator as any).haptics.impactOccurred({ style });
    } catch {
      // Fallback to vibrate
      const patterns = {
        light: 10,
        medium: 20,
        heavy: 50,
        rigid: 30,
        soft: 15,
      };
      vibrate(patterns[style]);
    }
  } else {
    // Fallback to vibrate
    const patterns = {
      light: 10,
      medium: 20,
      heavy: 50,
      rigid: 30,
      soft: 15,
    };
    vibrate(patterns[style]);
  }
};

// iOS notification feedback
const iOSNotification = (type: 'success' | 'warning' | 'error') => {
  if (iOSHapticSupported && (navigator as any).haptics) {
    try {
      (navigator as any).haptics.notificationOccurred({ type });
    } catch {
      // Fallback to vibrate patterns
      const patterns = {
        success: [10, 50, 10],
        warning: [30, 30, 30],
        error: [50, 30, 50],
      };
      vibrate(patterns[type]);
    }
  } else {
    // Fallback to vibrate patterns
    const patterns = {
      success: [10, 50, 10],
      warning: [30, 30, 30],
      error: [50, 30, 50],
    };
    vibrate(patterns[type]);
  }
};

export const haptics: HapticPattern = {
  /** Light tap - for simple button presses, toggles */
  light: () => iOSImpact('light'),

  /** Medium tap - for primary actions, confirmations */
  medium: () => iOSImpact('medium'),

  /** Heavy tap - for destructive actions, errors */
  heavy: () => iOSImpact('heavy'),

  /** Rigid tap - for precise, crisp feedback (iOS) */
  rigid: () => iOSImpact('rigid'),

  /** Soft tap - for gentle, subtle feedback (iOS) */
  soft: () => iOSImpact('soft'),

  /** Success pattern - for sent, saved, completed */
  success: () => iOSNotification('success'),

  /** Warning pattern - for warnings, attention needed */
  warning: () => iOSNotification('warning'),

  /** Error pattern - for failures, delete, cancel */
  error: () => iOSNotification('error'),

  /** Selection change - for pickers, segmented controls */
  selection: () => iOSImpact('light'),

  /** Generic impact with style */
  impact: (style) => iOSImpact(style),

  /** Generic notification with type */
  notification: (type) => iOSNotification(type),
};

/** Check if native iOS haptics are available */
export function isNativeHapticsSupported(): boolean {
  return iOSHapticSupported;
}

/** Individual named exports for backward compatibility */
export const hapticLight = haptics.light;
export const hapticMedium = haptics.medium;
export const hapticHeavy = haptics.heavy;
export const hapticRigid = haptics.rigid;
export const hapticSoft = haptics.soft;
export const hapticSuccess = haptics.success;
export const hapticWarning = haptics.warning;
export const hapticError = haptics.error;
export const hapticSelection = haptics.selection;
export const triggerHaptic = haptics.light;

/** Hook for using haptics in components */
export function useHaptics() {
  return haptics;
}

/**
 * Context-aware haptic feedback based on action type
 */
export function useContextualHaptics() {
  return {
    // Button presses
    onButtonPress: haptics.light,
    onPrimaryAction: haptics.medium,
    onDestructiveAction: haptics.heavy,
    
    // Form interactions
    onInputFocus: haptics.selection,
    onInputError: haptics.warning,
    onInputSuccess: haptics.success,
    
    // Navigation
    onTabSwitch: haptics.selection,
    onBackNavigation: haptics.light,
    onModalOpen: haptics.light,
    onModalClose: haptics.light,
    
    // Toggles
    onToggleOn: haptics.light,
    onToggleOff: haptics.light,
    
    // Swipe actions
    onSwipeThreshold: haptics.medium,
    onSwipeComplete: haptics.success,
    
    // Long press
    onLongPressStart: haptics.heavy,
    onLongPressAction: haptics.medium,
    
    // Pull to refresh
    onPullThreshold: haptics.light,
    onPullRelease: haptics.medium,
    
    // Message actions
    onMessageSend: haptics.success,
    onMessageDelete: haptics.warning,
    onMessagePin: haptics.light,
    onMessageReaction: haptics.selection,
    
    // Settings
    onSettingChange: haptics.light,
    onSettingError: haptics.warning,
    onSettingSaved: haptics.success,
    
    // Network
    onNetworkError: haptics.error,
    onNetworkReconnect: haptics.success,
    
    // File operations
    onFileAttach: haptics.light,
    onFileSend: haptics.success,
    onFileDelete: haptics.warning,
  };
}

export default haptics;