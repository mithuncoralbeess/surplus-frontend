import { resolveMx } from 'dns/promises';
import { EmailValidationResult, validateEmailSyntax } from './emailValidator';

interface MxCacheEntry {
  valid: boolean;
  reason?: 'no_mx';
  message?: string;
  mxChecked: boolean;
  expiresAt: number;
}

const MX_CACHE_TTL_MS = 10 * 60 * 1000;
const MX_CACHE_MAX_SIZE = 2000;
const MX_LOOKUP_TIMEOUT_MS = 3000;

const mxDomainCache = new Map<string, MxCacheEntry>();

const DEFINITIVE_MISSING_DNS_CODES = new Set([
  'ENOTFOUND',
  'ENODATA',
  'NOTFOUND',
  'NODATA',
  'YXDOMAIN',
  'FORMERR',
]);

async function resolveMxWithTimeout(domain: string): Promise<Awaited<ReturnType<typeof resolveMx>>> {
  return await Promise.race([
    resolveMx(domain),
    new Promise<never>((_, reject) => {
      const err = new Error('DNS MX lookup timed out') as NodeJS.ErrnoException;
      err.code = 'ETIMEOUT';
      setTimeout(() => reject(err), MX_LOOKUP_TIMEOUT_MS);
    }),
  ]);
}

function writeMxCache(domain: string, entry: MxCacheEntry): void {
  if (mxDomainCache.size >= MX_CACHE_MAX_SIZE) {
    const oldestKey = mxDomainCache.keys().next().value;
    if (oldestKey) mxDomainCache.delete(oldestKey);
  }
  mxDomainCache.set(domain, entry);
}

/**
 * Server-side email validation:
 * 1. Runs strict syntax, typo, and disposable domain checks.
 * 2. Verifies the email domain has valid DNS MX records capable of receiving mail.
 * Transient DNS timeouts fail open so valid users aren't blocked by network hiccups.
 */
export async function verifyEmailServer(rawEmail: string): Promise<EmailValidationResult> {
  const syntax = validateEmailSyntax(rawEmail);
  if (!syntax.valid) {
    return syntax;
  }

  const domain = syntax.normalized.split('@')[1]?.toLowerCase() || '';
  if (!domain) {
    return {
      valid: false,
      normalized: syntax.normalized,
      reason: 'format',
      message: 'Please enter a valid email address.',
    };
  }

  const cached = mxDomainCache.get(domain);
  if (cached && cached.expiresAt > Date.now()) {
    return {
      valid: cached.valid,
      normalized: syntax.normalized,
      reason: cached.reason,
      message: cached.message,
      mxChecked: cached.mxChecked,
    };
  }

  try {
    const records = await resolveMxWithTimeout(domain);
    const hasAcceptingMx =
      Array.isArray(records) &&
      records.some((rec) => rec && typeof rec.exchange === 'string' && rec.exchange.trim() !== '' && rec.exchange.trim() !== '.');

    if (!hasAcceptingMx) {
      const entry: MxCacheEntry = {
        valid: false,
        reason: 'no_mx',
        message: 'This email domain cannot receive emails. Please check for typos or use another email.',
        mxChecked: true,
        expiresAt: Date.now() + MX_CACHE_TTL_MS,
      };
      writeMxCache(domain, entry);
      return {
        valid: false,
        normalized: syntax.normalized,
        reason: entry.reason,
        message: entry.message,
        mxChecked: true,
      };
    }

    const entry: MxCacheEntry = {
      valid: true,
      mxChecked: true,
      expiresAt: Date.now() + MX_CACHE_TTL_MS,
    };
    writeMxCache(domain, entry);
    return {
      valid: true,
      normalized: syntax.normalized,
      mxChecked: true,
    };
  } catch (err: any) {
    const code = String(err?.code || '').toUpperCase();
    if (DEFINITIVE_MISSING_DNS_CODES.has(code)) {
      const entry: MxCacheEntry = {
        valid: false,
        reason: 'no_mx',
        message: 'This email domain does not exist or cannot receive emails. Please check for typos.',
        mxChecked: true,
        expiresAt: Date.now() + MX_CACHE_TTL_MS,
      };
      writeMxCache(domain, entry);
      return {
        valid: false,
        normalized: syntax.normalized,
        reason: entry.reason,
        message: entry.message,
        mxChecked: true,
      };
    }

    // Transient DNS error / timeout / offline sandbox: fail open after syntax + disposable checks passed
    return {
      valid: true,
      normalized: syntax.normalized,
      mxChecked: false,
    };
  }
}
