/**
 * Nova Stars — Internal currency for Phase C monetization.
 *
 * - Earned via: rewarded ads, referral commissions, content rewards
 * - Spent on: premium features, stickers, gifting, mini-app purchases
 * - 1 Star ≈ $0.01 (100 Stars = $1), adjustable via config
 * - Local-first, synced to server when authenticated payout account exists
 */

export const STARS_KEY = 'nova_stars_balance';
export const STARS_HISTORY_KEY = 'nova_stars_history';
export const STARS_MAX_HISTORY = 500;
export const STARS_REFERRAL_COMMISSION_RATE = 0.1; // 10% to referrer
export const STARS_MIN_WITHDRAWAL = 5000; // 5000 Stars = $50 minimum for crypto payout

export type StarsTransactionType =
  | 'earn_rewarded_ad'
  | 'earn_referral'
  | 'earn_content_reward'
  | 'earn_promo'
  | 'spend_premium'
  | 'spend_stickers'
  | 'spend_gifting'
  | 'spend_miniapp'
  | 'spend_bot_payment'
  | 'spend_withdrawal'
  | 'adjustment';

export interface StarsTransaction {
  id: string;
  type: StarsTransactionType;
  amount: number; // positive for earn, negative for spend
  balanceAfter: number;
  description: string;
  metadata?: Record<string, unknown>;
  createdAt: number;
}

export interface StarsBalance {
  balance: number;
  lifetimeEarned: number;
  lifetimeSpent: number;
  updatedAt: number;
}

/** Read current balance from localStorage. */
export function getStarsBalance(): StarsBalance {
  try {
    const raw = localStorage.getItem(STARS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as StarsBalance;
      if (typeof parsed.balance === 'number') return parsed;
    }
  } catch {
    // ignore
  }
  return { balance: 0, lifetimeEarned: 0, lifetimeSpent: 0, updatedAt: Date.now() };
}

/** Write balance to localStorage. */
function writeStarsBalance(balance: StarsBalance): void {
  try {
    localStorage.setItem(STARS_KEY, JSON.stringify(balance));
  } catch {
    // ignore quota exceeded
  }
}

/** Read transaction history. */
export function getStarsHistory(limit = 50): StarsTransaction[] {
  try {
    const raw = localStorage.getItem(STARS_HISTORY_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as StarsTransaction[];
      if (Array.isArray(parsed)) return parsed.slice(0, limit);
    }
  } catch {
    // ignore
  }
  return [];
}

/** Add a transaction and update balance. */
function addTransaction(
  type: StarsTransactionType,
  amount: number,
  description: string,
  metadata?: Record<string, unknown>
): StarsTransaction {
  const current = getStarsBalance();
  const newBalance = Math.max(0, current.balance + amount);
  const now = Date.now();

  const transaction: StarsTransaction = {
    id: `stars_${now}_${crypto.getRandomValues(new Uint8Array(4)).reduce((s, b) => s + b.toString(16).padStart(2, '0'), '')}`,
    type,
    amount,
    balanceAfter: newBalance,
    description,
    metadata,
    createdAt: now,
  };

  // Update balance
  const updatedBalance: StarsBalance = {
    balance: newBalance,
    lifetimeEarned: current.lifetimeEarned + (amount > 0 ? amount : 0),
    lifetimeSpent: current.lifetimeSpent + (amount < 0 ? -amount : 0),
    updatedAt: now,
  };
  writeStarsBalance(updatedBalance);

  // Add to history
  try {
    const raw = localStorage.getItem(STARS_HISTORY_KEY);
    const history = raw ? (JSON.parse(raw) as StarsTransaction[]) : [];
    history.unshift(transaction);
    localStorage.setItem(STARS_HISTORY_KEY, JSON.stringify(history.slice(0, STARS_MAX_HISTORY)));
  } catch {
    // ignore
  }

  // Notify listeners
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('nova:stars-changed', { detail: { balance: newBalance, transaction } }));
  }

  return transaction;
}

/** Earn Stars (positive amount). */
export function earnStars(
  type: Exclude<StarsTransactionType, 'spend_premium' | 'spend_stickers' | 'spend_gifting' | 'spend_miniapp' | 'spend_withdrawal'>,
  amount: number,
  description: string,
  metadata?: Record<string, unknown>
): StarsTransaction {
  if (amount <= 0) throw new Error('Earn amount must be positive');
  return addTransaction(type, amount, description, metadata);
}

/** Spend Stars (positive amount, stored as negative). */
export function spendStars(
  type: 'spend_premium' | 'spend_stickers' | 'spend_gifting' | 'spend_miniapp' | 'spend_bot_payment' | 'spend_withdrawal',
  amount: number,
  description: string,
  metadata?: Record<string, unknown>
): StarsTransaction | null {
  if (amount <= 0) throw new Error('Spend amount must be positive');
  const current = getStarsBalance();
  if (current.balance < amount) return null; // insufficient balance
  return addTransaction(type, -amount, description, metadata);
}

/** Spend Stars, throwing if insufficient. */
export function spendStarsOrThrow(
  type: 'spend_premium' | 'spend_stickers' | 'spend_gifting' | 'spend_miniapp' | 'spend_bot_payment' | 'spend_withdrawal',
  amount: number,
  description: string,
  metadata?: Record<string, unknown>
): StarsTransaction {
  const result = spendStars(type, amount, description, metadata);
  if (!result) throw new Error('Insufficient Stars balance');
  return result;
}

/** Get referral commission for a purchase. */
export function calculateReferralCommission(purchaseAmountStars: number): number {
  return Math.floor(purchaseAmountStars * STARS_REFERRAL_COMMISSION_RATE);
}

/** Award referral commission to referrer. */
export function awardReferralCommission(referrerId: string, purchaseAmountStars: number, purchaseDescription: string): number {
  const commission = calculateReferralCommission(purchaseAmountStars);
  if (commission > 0) {
    earnStars('earn_referral', commission, `Referral commission: ${purchaseDescription}`, {
      referrerId,
      purchaseAmountStars,
    });
  }
  return commission;
}

/** Check if user can withdraw (minimum balance). */
export function canWithdraw(): boolean {
  return getStarsBalance().balance >= STARS_MIN_WITHDRAWAL;
}

/** Check and apply stored referral code for new user.
 * Returns true if referral was applied and cleared. */
export function applyStoredReferralCode(purchaseAmountStars?: number): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const storedCode = localStorage.getItem('nova_referrer_code');
    if (!storedCode) return false;

    // Only apply if user has no balance yet (new user)
    const balance = getStarsBalance();
    if (balance.lifetimeEarned > 0) {
      // Already earned something, don't apply
      localStorage.removeItem('nova_referrer_code');
      return false;
    }

    // Award referral commission (default 1000 stars for new user signup)
    const signupReward = purchaseAmountStars || 1000;
    const commission = calculateReferralCommission(signupReward);
    if (commission > 0) {
      earnStars('earn_referral', commission, `Welcome bonus from referral: ${storedCode}`, {
        referrerCode: storedCode,
        signupReward,
      });
    }

    localStorage.removeItem('nova_referrer_code');
    return true;
  } catch {
    return false;
  }
}

/** Format Stars for display. */
export function formatStars(amount: number): string {
  if (amount >= 1000000) return `${(amount / 1000000).toFixed(1)}M ⭐`;
  if (amount >= 1000) return `${(amount / 1000).toFixed(1)}K ⭐`;
  return `${amount} ⭐`;
}

/** Convert Stars to USD (approximate). */
export function starsToUsd(stars: number): number {
  return stars / 100; // 100 Stars = $1
}

/** Convert USD to Stars. */
export function usdToStars(usd: number): number {
  return Math.round(usd * 100);
}

/** Reset all Stars data (for testing/debug). */
export function resetStars(): void {
  try {
    localStorage.removeItem(STARS_KEY);
    localStorage.removeItem(STARS_HISTORY_KEY);
  } catch {
    // ignore
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('nova:stars-changed', { detail: { balance: 0 } }));
  }
}

/** Hook for React components to subscribe to Stars changes. */
export function useStarsBalance(): StarsBalance {
  // This is a placeholder - actual hook would use useSyncExternalStore
  // For now, components should call getStarsBalance() directly and listen to 'nova:stars-changed'
  return getStarsBalance();
}