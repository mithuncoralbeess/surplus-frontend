"use client";

import { signOut } from 'next-auth/react';

const AUTH_FLOW_ENDPOINT_RE =
  /\/api\/auth\/(login|google|register\/send-otp|register\/verify-otp)/i;

const ACCOUNT_PROFILE_ENDPOINT_RE =
  /\/api\/auth\/register\/complete-profile|\/api\/(user|account|profile|vendor)\b/i;

const EXPLICIT_ACCOUNT_DELETED_RE =
  /(user|account|vendor)\s+(account\s+)?(has been\s+|is\s+)?(deleted|deactivated|disabled|suspended|no longer active|inactive)/i;

const PROFILE_USER_MISSING_RE =
  /(user|account|vendor)\s+(not found|does not exist|deleted|is inactive|deactivated)/i;

/**
 * Returns true ONLY when the backend explicitly confirms in JSON that the
 * currently authenticated user's account was deleted or deactivated.
 * Prevents false-positive logouts from login/register errors, HTML 404 proxy pages,
 * or missing non-user resources (e.g. "Lot does not exist" / "Product does not exist").
 */
export function isConfirmedAccountDeletedResponse(
  res: { status?: number; success?: boolean; message?: string; raw?: any; data?: any } | null | undefined,
  endpoint?: string
): boolean {
  if (!res || res.success) return false;

  // Never treat sign-in / sign-up / OTP / Google auth errors as a deleted active session
  if (endpoint && AUTH_FLOW_ENDPOINT_RE.test(endpoint)) {
    return false;
  }

  const msg = typeof res.message === 'string' ? res.message.trim() : '';

  // Ignore HTML error pages (e.g. Next.js 404 when backend rewrite is unreachable/misconfigured)
  if (!msg || /<!doctype|<html/i.test(msg)) {
    // Still allow explicit structured JSON flags if present
    const rawObj = res.raw && typeof res.raw === 'object' ? res.raw : res.data;
    if (rawObj && typeof rawObj === 'object') {
      if (rawObj.account_deleted === true || rawObj.is_deleted === true || rawObj.is_active === false) {
        return true;
      }
    }
    return false;
  }

  // Must be backed by a real structured JSON object from the API, not a raw text/HTML fallback
  const rawObj = res.raw && typeof res.raw === 'object' ? res.raw : null;
  const hasStructuredJson = Boolean(
    rawObj &&
      !rawObj._isHtmlFallback &&
      (rawObj.detail !== undefined ||
        rawObj.error !== undefined ||
        rawObj.success === false ||
        rawObj.account_deleted !== undefined ||
        rawObj.is_active !== undefined ||
        (typeof rawObj.message === 'string' && !/<!doctype|<html/i.test(rawObj.message)))
  );

  if (!hasStructuredJson) {
    return false;
  }

  if (
    rawObj.account_deleted === true ||
    rawObj.is_deleted === true ||
    rawObj.user_deleted === true ||
    rawObj.is_active === false
  ) {
    return true;
  }

  if (EXPLICIT_ACCOUNT_DELETED_RE.test(msg)) {
    return true;
  }

  // On profile/account verification endpoints, also accept explicit user-not-found JSON
  if ((!endpoint || ACCOUNT_PROFILE_ENDPOINT_RE.test(endpoint)) && PROFILE_USER_MISSING_RE.test(msg)) {
    return true;
  }

  return false;
}

/**
 * Clears all user session data from sessionStorage and localStorage.
 */
export function clearUserSessionData(): void {
  if (typeof window === 'undefined') return;

  try {
    // 1. Clear session storage completely
    sessionStorage.clear();
  } catch (err) {
    console.warn('[authCleanup] Failed to clear sessionStorage:', err);
  }

  try {
    // 2. Clear known user-specific keys from localStorage
    const knownUserKeys = [
      'vendor_id',
      'surplus_account_settings',
      'surplus_product_submissions',
      'surplus_saved_deals',
      'surplus_rfqs_history',
      'surplus_notifications',
      'surplus_user_profile',
      'surplus_user_info',
      'surplus_whatsapp_subscribed',
      'surplus_whatsapp_phone',
      'nextauth.message',
    ];
    knownUserKeys.forEach((key) => localStorage.removeItem(key));

    // 3. Scan and remove any user, vendor, profile, or session notification keys from localStorage
    const dynamicKeysToRemove: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (
        key &&
        (key.startsWith('user_') ||
          key.startsWith('profile_') ||
          key.startsWith('vendor_') ||
          key.startsWith('surplus_market_notifications') ||
          key.includes('user_info') ||
          key.includes('auth_user'))
      ) {
        dynamicKeysToRemove.push(key);
      }
    }
    dynamicKeysToRemove.forEach((key) => localStorage.removeItem(key));
  } catch (err) {
    console.warn('[authCleanup] Failed to clear user localStorage items:', err);
  }
}

let isLoggingOut = false;

/**
 * Perform complete user sign-out:
 * 1. Clears sessionStorage and all user data in localStorage.
 * 2. Dispatches custom events so active components/listeners update immediately.
 * 3. Triggers NextAuth signOut with redirect.
 */
export async function performLogout(options?: {
  redirect?: boolean;
  callbackUrl?: string;
  reason?: 'account_deleted' | 'user_signout' | 'unauthorized';
}): Promise<void> {
  if (isLoggingOut) return;
  isLoggingOut = true;

  clearUserSessionData();

  const callbackUrl =
    options?.callbackUrl ||
    (options?.reason === 'account_deleted' ? '/?account_deleted=true' : '/');

  if (typeof window !== 'undefined') {
    window.dispatchEvent(
      new CustomEvent('surplus:auth-logout', {
        detail: { reason: options?.reason || 'user_signout' },
      })
    );
  }

  try {
    await signOut({
      redirect: options?.redirect ?? true,
      callbackUrl,
    });
  } catch (err) {
    console.warn('[authCleanup] NextAuth signOut error, performing hard redirect:', err);
    if (typeof window !== 'undefined') {
      window.location.href = callbackUrl;
    }
  } finally {
    setTimeout(() => {
      isLoggingOut = false;
    }, 2000);
  }
}
