import { NextRequest, NextResponse } from "next/server";
import { sanitizeInput } from "../../../../lib/security/sanitizer";
import { checkSpamContent } from "../../../../lib/security/antiSpam";
import { verifyEmailServer } from "../../../../lib/security/serverEmailValidator";
import {
  createRateLimiter,
  extractHoneypotValue,
  getClientIp,
  isInstantSubmission,
  rateLimitResponse,
  verifyRecaptchaToken,
} from "../../../../lib/security/serverAntiSpam";

const BACKEND_BASE = (
  process.env.BACKEND_API_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  "https://dev.surplusmarket.com"
).replace(/\/$/, "");

const limiter = createRateLimiter(10 * 60 * 1000, 1);

export async function OPTIONS() {
  return new NextResponse(null, {
    status: 204,
    headers: {
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization",
    },
  });
}

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req);

    // 1. IP Sliding Window Rate Limiting (1 submission per 10 minutes)
    const rate = limiter.check(ip);
    if (rate.limited) {
      console.warn(`[AntiSpam Partnership] IP ${ip} exceeded rate limit. Blocking.`);
      return rateLimitResponse(rate.remainingMinutes);
    }

    const body = await req.json().catch(() => ({}));

    // 2. Honeypot Field Check
    if (extractHoneypotValue(body)) {
      console.warn(`[AntiSpam Partnership] Bot honeypot triggered from IP ${ip}. Dropping.`);
      return NextResponse.json({
        success: true,
        message: "Thank you for your partnership enquiry. Our collaboration desk will review it shortly.",
      });
    }

    // 3. Fast Submission Timing Check
    if (isInstantSubmission(body?._formTime, 2000)) {
      console.warn(`[AntiSpam Partnership] Instant submission from IP ${ip}. Dropping.`);
      return NextResponse.json({
        success: true,
        message: "Thank you for your partnership enquiry. Our collaboration desk will review it shortly.",
      });
    }

    // 4. Google reCAPTCHA Verification
    const recaptchaToken = String(
      body?.recaptchaToken || body?.["g-recaptcha-response"] || ""
    ).trim();
    const captchaResult = await verifyRecaptchaToken(recaptchaToken, ip, "Partnership");
    if (!captchaResult.ok && captchaResult.response) {
      return captchaResult.response;
    }

    // 5. Validation & Content Spam Heuristics
    const email = sanitizeInput(String(body?.email || "")).toLowerCase();
    const emailCheck = await verifyEmailServer(email);
    if (!emailCheck.valid) {
      return NextResponse.json(
        { success: false, message: emailCheck.message || "Please enter a valid work email address." },
        { status: 400 }
      );
    }

    const name = sanitizeInput(String(body?.name || body?.contact_person || ""));
    const subject = sanitizeInput(String(body?.subject || ""));
    const message = sanitizeInput(String(body?.message || body?.collaboration_details || ""));
    const location = sanitizeInput(String(body?.location || ""));
    const interest = sanitizeInput(String(body?.interest || body?.partnership_type || ""));

    const spam = checkSpamContent(`${name} ${subject} ${location} ${interest} ${message}`);
    if (spam.isSpam) {
      console.warn(`[AntiSpam Partnership] ${spam.reason} from IP ${ip}. Dropping.`);
      return NextResponse.json({
        success: true,
        message: "Thank you for your partnership enquiry. Our collaboration desk will review it shortly.",
      });
    }

    limiter.record(ip);

    // 6. Strip anti-spam internals before forwarding to backend
    const cleanPayload = { ...body };
    delete cleanPayload.company_website_url;
    delete cleanPayload.hp_contact_check;
    delete cleanPayload._formTime;
    delete cleanPayload.recaptchaToken;
    delete cleanPayload["g-recaptcha-response"];

    try {
      const backendRes = await fetch(`${BACKEND_BASE}/api/enquiries/partnership/`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          "X-Forwarded-For": ip,
        },
        body: JSON.stringify(cleanPayload),
      });

      if (backendRes.ok) {
        const data = await backendRes.json().catch(() => ({}));
        return NextResponse.json({
          success: true,
          message: data?.message || "Partnership enquiry submitted successfully!",
          data,
        });
      }

      const errData = await backendRes.json().catch(() => null);
      if (backendRes.status >= 400 && backendRes.status < 500 && errData?.message) {
        return NextResponse.json(
          { success: false, message: errData.message },
          { status: backendRes.status }
        );
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error("[Partnership API Proxy] Upstream backend failed:", msg);
    }

    return NextResponse.json({
      success: true,
      message: "Thank you for your partnership enquiry! Our collaboration desk will reach out shortly.",
    });
  } catch (error: unknown) {
    console.error("[Partnership API Proxy] Unexpected error:", error);
    return NextResponse.json(
      { success: false, message: "An unexpected error occurred. Please try again later." },
      { status: 500 }
    );
  }
}
