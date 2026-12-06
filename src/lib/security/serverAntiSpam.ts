import { NextRequest, NextResponse } from "next/server";

const DEFAULT_TEST_SECRET = "6LeIxAcTAAAAAGG-vFI1TnRWxMZNFuojJ4WifJWe";

export interface RateLimiter {
  check: (ip: string) => { limited: boolean; remainingMinutes: number };
  record: (ip: string) => void;
}

/**
 * Creates an in-memory sliding-window IP rate limiter with periodic stale cleanup.
 */
export function createRateLimiter(
  windowMs: number = 10 * 60 * 1000,
  maxRequests: number = 1
): RateLimiter {
  const map = new Map<string, number[]>();

  if (typeof setInterval !== "undefined") {
    const cleanupTimer = setInterval(() => {
      const now = Date.now();
      for (const [ip, timestamps] of map.entries()) {
        const recent = timestamps.filter((t) => now - t < windowMs);
        if (recent.length === 0) {
          map.delete(ip);
        } else {
          map.set(ip, recent);
        }
      }
    }, 15 * 60 * 1000);

    if (cleanupTimer.unref) {
      cleanupTimer.unref();
    }
  }

  return {
    check(ip: string) {
      const now = Date.now();
      const recent = (map.get(ip) || []).filter((t) => now - t < windowMs);
      map.set(ip, recent);

      if (recent.length >= maxRequests) {
        const remainingMs = windowMs - (now - recent[0]);
        const remainingMinutes = Math.max(1, Math.ceil(remainingMs / (60 * 1000)));
        return { limited: true, remainingMinutes };
      }

      return { limited: false, remainingMinutes: 0 };
    },
    record(ip: string) {
      const now = Date.now();
      const recent = (map.get(ip) || []).filter((t) => now - t < windowMs);
      recent.push(now);
      map.set(ip, recent);
    },
  };
}

/**
 * Extracts the client IP address from common proxy headers.
 */
export function getClientIp(req: NextRequest): string {
  return (
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip") ||
    req.headers.get("cf-connecting-ip") ||
    "127.0.0.1"
  );
}

/**
 * Checks common honeypot field names on a JSON payload.
 */
export function extractHoneypotValue(body: Record<string, unknown>): string {
  return String(
    body?.company_website_url ||
      body?.hp_contact_check ||
      body?.website ||
      body?.fax_number ||
      ""
  ).trim();
}

/**
 * Detects automated instant form submissions (< minElapsedMs after mount).
 */
export function isInstantSubmission(
  formTimeRaw: unknown,
  minElapsedMs: number = 2000
): boolean {
  const formTime = Number(formTimeRaw || 0);
  if (!Number.isFinite(formTime) || formTime <= 0) return false;
  const elapsed = Date.now() - formTime;
  return elapsed >= 0 && elapsed < minElapsedMs;
}

/**
 * Verifies a Google reCAPTCHA v2 token against Google's siteverify endpoint.
 */
export async function verifyRecaptchaToken(
  token: string,
  ip: string,
  logTag: string
): Promise<{ ok: boolean; response?: NextResponse }> {
  if (!token) {
    return {
      ok: false,
      response: NextResponse.json(
        { success: false, message: "Please complete the reCAPTCHA verification." },
        { status: 400 }
      ),
    };
  }

  const secret = process.env.RECAPTCHA_SECRET_KEY || DEFAULT_TEST_SECRET;

  try {
    const verifyRes = await fetch("https://www.google.com/recaptcha/api/siteverify", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        secret,
        response: token,
        remoteip: ip,
      }),
    });

    const verifyData = await verifyRes.json();
    if (!verifyData.success) {
      console.warn(
        `[AntiSpam ${logTag}] Google reCAPTCHA verification failed from IP ${ip}:`,
        verifyData["error-codes"]
      );
      return {
        ok: false,
        response: NextResponse.json(
          { success: false, message: "reCAPTCHA verification failed. Please try again." },
          { status: 400 }
        ),
      };
    }

    return { ok: true };
  } catch (err) {
    console.error(`[AntiSpam ${logTag}] Google reCAPTCHA network check failed:`, err);
    return { ok: true };
  }
}

/**
 * Returns a standard HTTP 429 rate-limit response.
 */
export function rateLimitResponse(remainingMinutes: number, windowMinutes: number = 10): NextResponse {
  return NextResponse.json(
    {
      success: false,
      message: `Submission limit reached: Only 1 submission allowed every ${windowMinutes} minute${windowMinutes > 1 ? "s" : ""}. Please wait ${remainingMinutes} minute${remainingMinutes > 1 ? "s" : ""} before trying again.`,
    },
    { status: 429 }
  );
}
