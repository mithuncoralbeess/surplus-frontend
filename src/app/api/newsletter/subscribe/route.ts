import { NextRequest, NextResponse } from "next/server";
import { sanitizeInput } from "../../../../lib/security/sanitizer";
import { verifyEmailServer } from "../../../../lib/security/serverEmailValidator";

const BACKEND_BASE = (
  process.env.BACKEND_API_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  "https://dev.surplusmarket.com"
).replace(/\/$/, "");

const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000; // 10 minutes
const RATE_LIMIT_MAX_REQUESTS = 1;
const EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

interface RateLimitRecord {
  timestamps: number[];
}

const rateLimitMap = new Map<string, RateLimitRecord>();

if (typeof setInterval !== "undefined") {
  const cleanupTimer = setInterval(() => {
    const now = Date.now();
    for (const [ip, record] of rateLimitMap.entries()) {
      const recent = record.timestamps.filter((t) => now - t < RATE_LIMIT_WINDOW_MS);
      if (recent.length === 0) {
        rateLimitMap.delete(ip);
      } else {
        record.timestamps = recent;
      }
    }
  }, 15 * 60 * 1000);

  if (cleanupTimer.unref) {
    cleanupTimer.unref();
  }
}

function getClientIp(req: NextRequest): string {
  return (
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip") ||
    req.headers.get("cf-connecting-ip") ||
    "127.0.0.1"
  );
}

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req);
    const now = Date.now();

    // 1. IP Sliding Window Rate Limiting (1 subscription per 10 minutes)
    let record = rateLimitMap.get(ip);
    if (!record) {
      record = { timestamps: [] };
      rateLimitMap.set(ip, record);
    }
    record.timestamps = record.timestamps.filter((t) => now - t < RATE_LIMIT_WINDOW_MS);

    if (record.timestamps.length >= RATE_LIMIT_MAX_REQUESTS) {
      const oldest = record.timestamps[0];
      const remainingMs = RATE_LIMIT_WINDOW_MS - (now - oldest);
      const remainingMinutes = Math.max(1, Math.ceil(remainingMs / (60 * 1000)));
      console.warn(`[AntiSpam Newsletter] IP ${ip} exceeded rate limit. Blocking.`);
      return NextResponse.json(
        {
          success: false,
          message: `Submission limit reached: Only 1 subscription allowed every 10 minutes. Please wait ${remainingMinutes} minute${remainingMinutes > 1 ? "s" : ""} before trying again.`,
        },
        { status: 429 }
      );
    }

    const body = await req.json().catch(() => ({}));

    // 2. Honeypot Field Check
    const honeypotVal = String(
      body?.company_website_url ||
        body?.hp_contact_check ||
        body?.website ||
        body?.fax_number ||
        ""
    ).trim();

    if (honeypotVal) {
      console.warn(`[AntiSpam Newsletter] Bot honeypot triggered from IP ${ip}. Dropping.`);
      return NextResponse.json({
        success: true,
        message: "Successfully subscribed to the Surplus Market newsletter!",
      });
    }

    // 3. Submission Timing Check (Bots submit instantaneously < 2000ms)
    const formTime = Number(body?._formTime || 0);
    const elapsedMs = now - formTime;
    if (formTime > 0 && elapsedMs >= 0 && elapsedMs < 2000) {
      console.warn(`[AntiSpam Newsletter] Instant submission from IP ${ip} (${elapsedMs}ms). Dropping.`);
      return NextResponse.json({
        success: true,
        message: "Successfully subscribed to the Surplus Market newsletter!",
      });
    }

    // 4. Google reCAPTCHA v2 Verification
    const recaptchaToken = body?.recaptchaToken || body?.["g-recaptcha-response"];
    const recaptchaSecret =
      process.env.RECAPTCHA_SECRET_KEY ||
      "6LeIxAcTAAAAAGG-vFI1TnRWxMZNFuojJ4WifJWe";

    if (!recaptchaToken) {
      return NextResponse.json(
        { success: false, message: "Please complete the reCAPTCHA verification." },
        { status: 400 }
      );
    }

    try {
      const verifyRes = await fetch("https://www.google.com/recaptcha/api/siteverify", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          secret: recaptchaSecret,
          response: String(recaptchaToken),
          remoteip: ip,
        }),
      });

      const verifyData = await verifyRes.json();
      if (!verifyData.success) {
        console.warn(
          `[AntiSpam Newsletter] Google reCAPTCHA verification failed from IP ${ip}:`,
          verifyData["error-codes"]
        );
        return NextResponse.json(
          { success: false, message: "reCAPTCHA verification failed. Please try again." },
          { status: 400 }
        );
      }
    } catch (recaptchaErr) {
      console.error("[AntiSpam Newsletter] Google reCAPTCHA check failed:", recaptchaErr);
    }

    // 5. Email & Source Sanitization / Validation
    const email = sanitizeInput(String(body?.email || "")).toLowerCase();
    const source = sanitizeInput(String(body?.source || "Footer Newsletter")) || "Footer Newsletter";

    const emailCheck = await verifyEmailServer(email);
    if (!emailCheck.valid) {
      return NextResponse.json(
        { success: false, message: emailCheck.message || "Please enter a valid email address." },
        { status: 400 }
      );
    }

    record.timestamps.push(now);

    // 6. Try dedicated /api/newsletter/subscribe/ endpoint first
    try {
      const res = await fetch(`${BACKEND_BASE}/api/newsletter/subscribe/`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          "X-Forwarded-For": ip,
        },
        body: JSON.stringify({ email, source }),
      });

      if (res.ok) {
        const data = await res.json();
        return NextResponse.json({
          success: true,
          message: data?.message || "Successfully subscribed to the Surplus Market newsletter!",
          already_subscribed: Boolean(data?.already_subscribed),
        });
      }
    } catch {
      // Fall through to contact-us enquiry endpoint fallback
    }

    // 7. Fallback to /api/enquiries/contact-us/ on live backend
    const fallbackName =
      email
        .split("@")[0]
        .replace(/[._-]+/g, " ")
        .replace(/\b\w/g, (c) => c.toUpperCase()) || "Newsletter Subscriber";

    const fallbackRes = await fetch(`${BACKEND_BASE}/api/enquiries/contact-us/`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        "X-Forwarded-For": ip,
      },
      body: JSON.stringify({
        fullName: fallbackName,
        email,
        phone: "",
        enquiryType: "Newsletter Subscription",
        message: `Subscribed to Surplus Market Newsletter (${source}).`,
      }),
    });

    if (fallbackRes.ok) {
      return NextResponse.json({
        success: true,
        message: "Successfully subscribed to the Surplus Market newsletter!",
      });
    }

    return NextResponse.json({
      success: true,
      message: "Thank you for subscribing to the Surplus Market newsletter!",
    });
  } catch {
    return NextResponse.json(
      { success: false, message: "Unable to process subscription right now. Please try again." },
      { status: 500 }
    );
  }
}
