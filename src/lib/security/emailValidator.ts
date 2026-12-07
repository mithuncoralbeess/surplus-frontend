/**
 * Shared Email Validation Utility (Client & Server Safe)
 * Combines strict syntax validation, disposable domain blocking,
 * common domain typo detection, and an optional client -> server MX check.
 */

export const STRICT_EMAIL_REGEX =
  /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/;

export const DISPOSABLE_EMAIL_DOMAINS = new Set<string>([
  '10minutemail.com',
  '10minutemail.net',
  '10minutemail.org',
  '20minutemail.com',
  '33mail.com',
  'anonaddy.me',
  'burnermail.io',
  'discard.email',
  'dispostable.com',
  'dropmail.me',
  'duck.com',
  'emailna.co',
  'emailondeck.com',
  'example.com',
  'example.net',
  'example.org',
  'fakeinbox.com',
  'fakemailgenerator.com',
  'getairmail.com',
  'getnada.com',
  'guerrillamail.biz',
  'guerrillamail.com',
  'guerrillamail.de',
  'guerrillamail.info',
  'guerrillamail.net',
  'guerrillamail.org',
  'guerrillamailblock.com',
  'harakirimail.com',
  'incognitomail.org',
  'inboxbear.com',
  'inboxkitten.com',
  'invalid.com',
  'jetable.org',
  'localhost',
  'mail-temporaire.fr',
  'mailcatch.com',
  'maildrop.cc',
  'mailinator.com',
  'mailinator.net',
  'mailinator.org',
  'mailnesia.com',
  'mailsac.com',
  'mintemail.com',
  'moakt.com',
  'mohmal.com',
  'mytemp.email',
  'nada.email',
  'nomail.xl.cx',
  'sharklasers.com',
  'spam4.me',
  'spambox.us',
  'spamgourmet.com',
  'temp-mail.io',
  'temp-mail.org',
  'tempail.com',
  'tempinbox.com',
  'tempmail.com',
  'tempmail.net',
  'tempmailo.com',
  'temporary-mail.net',
  'test.com',
  'throwawaymail.com',
  'tmpmail.net',
  'tmpmail.org',
  'trashmail.com',
  'trashmail.net',
  'wegwerfmail.de',
  'yopmail.com',
  'yopmail.fr',
  'yopmail.net',
]);

export const COMMON_EMAIL_TYPOS: Record<string, string> = {
  'gmai.com': 'gmail.com',
  'gmail.cm': 'gmail.com',
  'gmail.co': 'gmail.com',
  'gmail.con': 'gmail.com',
  'gmail.om': 'gmail.com',
  'gmaill.com': 'gmail.com',
  'gmal.com': 'gmail.com',
  'gmial.com': 'gmail.com',
  'gnail.com': 'gmail.com',
  'hotmai.com': 'hotmail.com',
  'hotmal.com': 'hotmail.com',
  'hotmial.com': 'hotmail.com',
  'hotmail.con': 'hotmail.com',
  'iclod.com': 'icloud.com',
  'icoud.com': 'icloud.com',
  'icloud.con': 'icloud.com',
  'outllok.com': 'outlook.com',
  'outlok.com': 'outlook.com',
  'outlook.con': 'outlook.com',
  'protonmal.com': 'protonmail.com',
  'proton.con': 'proton.me',
  'yaho.com': 'yahoo.com',
  'yahoo.co': 'yahoo.com',
  'yahoo.con': 'yahoo.com',
  'yahooo.com': 'yahoo.com',
  'yhoo.com': 'yahoo.com',
};

export type EmailValidationReason =
  | 'empty'
  | 'format'
  | 'disposable'
  | 'typo'
  | 'no_mx';

export interface EmailValidationResult {
  valid: boolean;
  normalized: string;
  reason?: EmailValidationReason;
  message?: string;
  suggestedEmail?: string;
  mxChecked?: boolean;
}

function isDisposableDomain(domain: string): boolean {
  const parts = domain.toLowerCase().split('.');
  for (let i = 0; i < parts.length - 1; i++) {
    const candidate = parts.slice(i).join('.');
    if (DISPOSABLE_EMAIL_DOMAINS.has(candidate)) {
      return true;
    }
  }
  return DISPOSABLE_EMAIL_DOMAINS.has(domain.toLowerCase());
}

/**
 * Validates email format, length, disposable provider domains, and common provider typos.
 */
export function validateEmailSyntax(rawEmail: string): EmailValidationResult {
  const normalized = String(rawEmail || '').trim().toLowerCase();

  if (!normalized) {
    return {
      valid: false,
      normalized,
      reason: 'empty',
      message: 'Please enter an email address.',
    };
  }

  if (normalized.length > 254) {
    return {
      valid: false,
      normalized,
      reason: 'format',
      message: 'Email address cannot exceed 254 characters.',
    };
  }

  if (!STRICT_EMAIL_REGEX.test(normalized)) {
    return {
      valid: false,
      normalized,
      reason: 'format',
      message: 'Please enter a valid email address (e.g. name@company.com).',
    };
  }

  const atIndex = normalized.lastIndexOf('@');
  const localPart = normalized.slice(0, atIndex);
  const domain = normalized.slice(atIndex + 1);

  if (
    !localPart ||
    localPart.length > 64 ||
    localPart.startsWith('.') ||
    localPart.endsWith('.') ||
    localPart.includes('..') ||
    domain.includes('..')
  ) {
    return {
      valid: false,
      normalized,
      reason: 'format',
      message: 'Please enter a valid email address (e.g. name@company.com).',
    };
  }

  const tld = domain.split('.').pop() || '';
  if (!/^[a-z]{2,}$/i.test(tld)) {
    return {
      valid: false,
      normalized,
      reason: 'format',
      message: 'Email address has an invalid top-level domain.',
    };
  }

  const correctedDomain = COMMON_EMAIL_TYPOS[domain];
  if (correctedDomain) {
    const suggestedEmail = `${localPart}@${correctedDomain}`;
    return {
      valid: false,
      normalized,
      reason: 'typo',
      suggestedEmail,
      message: `Did you mean ${suggestedEmail}? Please check the email domain spelling.`,
    };
  }

  if (isDisposableDomain(domain)) {
    return {
      valid: false,
      normalized,
      reason: 'disposable',
      message: 'Temporary or disposable email addresses are not allowed. Please use a real email address.',
    };
  }

  return {
    valid: true,
    normalized,
  };
}

const CLIENT_VERIFY_CACHE_TTL_MS = 5 * 60 * 1000;
const clientVerifyCache = new Map<string, { result: EmailValidationResult; expiresAt: number }>();

/**
 * Client-side email check: runs instant syntax/disposable/typo validation first,
 * then verifies domain MX records via POST /api/validate-email.
 */
export async function verifyEmailWithServer(rawEmail: string): Promise<EmailValidationResult> {
  const syntax = validateEmailSyntax(rawEmail);
  if (!syntax.valid) {
    return syntax;
  }

  const cached = clientVerifyCache.get(syntax.normalized);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.result;
  }

  if (typeof window === 'undefined') {
    return syntax;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 4500);

  try {
    const res = await fetch('/api/validate-email', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: syntax.normalized }),
      signal: controller.signal,
    });
    const data = await res.json().catch(() => null);
    if (res.ok && data && typeof data.valid === 'boolean') {
      const result: EmailValidationResult = {
        valid: data.valid,
        normalized: data.normalized || syntax.normalized,
        reason: data.reason,
        message: data.message,
        suggestedEmail: data.suggestedEmail,
        mxChecked: Boolean(data.mxChecked),
      };
      clientVerifyCache.set(syntax.normalized, {
        result,
        expiresAt: Date.now() + CLIENT_VERIFY_CACHE_TTL_MS,
      });
      return result;
    }
  } catch {
    // Gracefully fall back to syntax validation if DNS check request times out
  } finally {
    clearTimeout(timer);
  }

  return { ...syntax, mxChecked: false };
}
