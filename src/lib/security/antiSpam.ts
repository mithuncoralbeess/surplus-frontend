/**
 * Shared Anti-Spam Utilities (Client & Server Safe)
 * Provides consistent spam keyword/link detection, format regexes,
 * and client-side rate-limiting helpers across forms.
 */

export const EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
export const PHONE_REGEX = /^\+?[0-9\s\-()]{6,25}$/;

export const SPAM_PATTERNS: RegExp[] = [
  /\bseo ranking\b/i,
  /\bviagra\b/i,
  /\bcialis\b/i,
  /\bcasino online\b/i,
  /\bcrypto investment\b/i,
  /\bbacklinks? for your website\b/i,
  /\bwhatsapp loan\b/i,
  /\bsearch engine ranker\b/i,
  /\bXRumer\b/i,
  /\bbuy followers\b/i,
  /\bforex trading signals\b/i,
];

export interface SpamCheckResult {
  isSpam: boolean;
  reason?: string;
  userMessage?: string;
}

/**
 * Inspects user-submitted text for excessive URLs, BBCode/HTML anchor/script injection,
 * and common spambot keyword patterns.
 */
export function checkSpamContent(content: string): SpamCheckResult {
  if (!content) return { isSpam: false };

  const urlMatches = content.match(/https?:\/\/|www\./gi) || [];
  if (urlMatches.length > 2) {
    return {
      isSpam: true,
      reason: `excessive URLs (${urlMatches.length})`,
      userMessage: 'For security reasons, submissions cannot contain more than 2 external links.',
    };
  }

  if (/\[url=|<a\s+href=|<script\b/i.test(content)) {
    return {
      isSpam: true,
      reason: 'BBCode or HTML link/script tags',
      userMessage: 'HTML links, BBCode, or script tags are not permitted.',
    };
  }

  if (SPAM_PATTERNS.some((pattern) => pattern.test(content))) {
    return {
      isSpam: true,
      reason: 'spambot keyword match',
      userMessage: 'Your submission triggered our spam filter. Please remove promotional keywords and try again.',
    };
  }

  return { isSpam: false };
}

/**
 * Checks client-side localStorage cooldown for a given storage key.
 * Returns a human-readable wait message if rate-limited, otherwise null.
 */
export function checkClientRateLimit(
  storageKey: string,
  cooldownMs: number = 10 * 60 * 1000
): string | null {
  if (typeof window === 'undefined') return null;
  try {
    const lastSubmitTime = localStorage.getItem(storageKey);
    if (!lastSubmitTime) return null;
    const elapsed = Date.now() - parseInt(lastSubmitTime, 10);
    if (elapsed >= 0 && elapsed < cooldownMs) {
      const remainingMinutes = Math.max(1, Math.ceil((cooldownMs - elapsed) / (60 * 1000)));
      const windowMinutes = Math.max(1, Math.round(cooldownMs / (60 * 1000)));
      return `Submission limit reached: Only 1 submission allowed every ${windowMinutes} minute${windowMinutes > 1 ? 's' : ''}. Please wait ${remainingMinutes} minute${remainingMinutes > 1 ? 's' : ''} before trying again.`;
    }
  } catch {
    // Ignore storage access failures (e.g. private browsing)
  }
  return null;
}

/**
 * Persists the latest submission timestamp in localStorage for client-side cooldown enforcement.
 */
export function recordClientRateLimit(storageKey: string): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(storageKey, String(Date.now()));
  } catch {
    // Ignore storage access failures
  }
}
