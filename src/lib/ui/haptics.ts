/**
 * Haptic feedback utilities for mobile devices.
 * Provides consistent tactile feedback across the app.
 */

export interface HapticPattern {
  light: () => void;
  medium: () => void;
  heavy: () => void;
  success: () => void;
  warning: () => void;
  error: () => void;
  selection: () => void;
}

const vibrate = (pattern: number | number[]) => {
  if (typeof navigator !== 'undefined' && navigator.vibrate) {
    navigator.vibrate(pattern);
  }
};

export const haptics: HapticPattern = {
  /** Light tap - for simple button presses, toggles */
  light: () => vibrate(10),

  /** Medium tap - for primary actions, confirmations */
  medium: () => vibrate(20),

  /** Heavy tap - for destructive actions, errors */
  heavy: () => vibrate(50),

  /** Success pattern - for sent, saved, completed */
  success: () => vibrate([10, 50, 10]),

  /** Warning pattern - for warnings, attention needed */
  warning: () => vibrate([30, 30, 30]),

  /** Error pattern - for failures, delete, cancel */
  error: () => vibrate([50, 30, 50]),

  /** Selection change - for pickers, segmented controls */
  selection: () => vibrate(5),
};

/** Individual named exports for backward compatibility */
export const hapticLight = haptics.light;
export const hapticMedium = haptics.medium;
export const hapticHeavy = haptics.heavy;
export const hapticSuccess = haptics.success;
export const hapticWarning = haptics.warning;
export const hapticError = haptics.error;
export const hapticSelection = haptics.selection;
export const triggerHaptic = haptics.light;

/** Hook for using haptics in components */
export function useHaptics() {
  return haptics;
}

export default haptics;