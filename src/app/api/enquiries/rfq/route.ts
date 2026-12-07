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

const RFQ_WINDOW_MINUTES = 2;
const limiter = createRateLimiter(RFQ_WINDOW_MINUTES * 60 * 1000, 1);

export async function OPTIONS() {
  return new NextResponse(null, {
    status: 204,
    headers: {
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization",
    },
  });
}

export async function GET(req: NextRequest) {
  try {
    const search = req.nextUrl.search || "";
    const headers: Record<string, string> = {
      Accept: "application/json",
      "X-Forwarded-For": getClientIp(req),
    };
    const authHeader = req.headers.get("authorization");
    const cookieHeader = req.headers.get("cookie");
    if (authHeader) headers.Authorization = authHeader;
    if (cookieHeader) headers.Cookie = cookieHeader;

    const backendRes = await fetch(`${BACKEND_BASE}/api/enquiries/rfq/${search}`, {
      method: "GET",
      headers,
    });

    const data = await backendRes.json().catch(() => ({}));
    return NextResponse.json(data, { status: backendRes.status });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error("[RFQ API Proxy] GET failed:", msg);
    return NextResponse.json({ success: false, data: [] }, { status: 502 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req);

    // 1. IP Sliding Window Rate Limiting
    const rate = limiter.check(ip);
    if (rate.limited) {
      console.warn(`[AntiSpam RFQ] IP ${ip} exceeded rate limit. Blocking.`);
      return rateLimitResponse(rate.remainingMinutes, RFQ_WINDOW_MINUTES);
    }

    const body = await req.json().catch(() => ({}));

    // 2. Honeypot Check
    if (extractHoneypotValue(body)) {
      console.warn(`[AntiSpam RFQ] Bot honeypot triggered from IP ${ip}. Dropping.`);
      return NextResponse.json({
        success: true,
        message: "RFQ enquiry received.",
      });
    }

    // 3. Fast Submission Timing Check
    if (isInstantSubmission(body?._formTime, 2000)) {
      console.warn(`[AntiSpam RFQ] Instant submission from IP ${ip}. Dropping.`);
      return NextResponse.json({
        success: true,
        message: "RFQ enquiry received.",
      });
    }

    // 4. Google reCAPTCHA Verification
    const recaptchaToken = String(
      body?.recaptchaToken || body?.["g-recaptcha-response"] || ""
    ).trim();
    const captchaResult = await verifyRecaptchaToken(recaptchaToken, ip, "RFQ");
    if (!captchaResult.ok && captchaResult.response) {
      return captchaResult.response;
    }

    // 5. Validation & Content Spam Heuristics
    const email = sanitizeInput(String(body?.email || "")).toLowerCase();
    const emailCheck = await verifyEmailServer(email);
    if (!emailCheck.valid) {
      return NextResponse.json(
        { success: false, message: emailCheck.message || "Please provide a valid email address." },
        { status: 400 }
      );
    }

    const contactPerson = sanitizeInput(String(body?.contact_person || ""));
    const companyName = sanitizeInput(String(body?.company_name || ""));
    const notes = sanitizeInput(String(body?.additional_notes || ""));
    const itemNotes = Array.isArray(body?.items)
      ? body.items.map((it: { notes?: unknown }) => sanitizeInput(String(it?.notes || ""))).join(" ")
      : "";

    const spam = checkSpamContent(`${contactPerson} ${companyName} ${notes} ${itemNotes}`);
    if (spam.isSpam) {
      console.warn(`[AntiSpam RFQ] ${spam.reason} from IP ${ip}. Dropping.`);
      return NextResponse.json({
        success: true,
        message: "RFQ enquiry received.",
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

    const forwardHeaders: Record<string, string> = {
      "Content-Type": "application/json",
      Accept: "application/json",
      "X-Forwarded-For": ip,
    };
    const authHeader = req.headers.get("authorization");
    const cookieHeader = req.headers.get("cookie");
    if (authHeader) forwardHeaders.Authorization = authHeader;
    if (cookieHeader) forwardHeaders.Cookie = cookieHeader;

    try {
      const backendRes = await fetch(`${BACKEND_BASE}/api/enquiries/rfq/`, {
        method: "POST",
        headers: forwardHeaders,
        body: JSON.stringify(cleanPayload),
      });

      const data = await backendRes.json().catch(() => ({}));
      if (backendRes.ok) {
        return NextResponse.json(data, { status: backendRes.status });
      }

      return NextResponse.json(data, { status: backendRes.status });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error("[RFQ API Proxy] Upstream backend failed:", msg);
      return NextResponse.json(
        { success: false, message: "Unable to reach RFQ server right now. Please try again." },
        { status: 502 }
      );
    }
  } catch (error: unknown) {
    console.error("[RFQ API Proxy] Unexpected error:", error);
    return NextResponse.json(
      { success: false, message: "An unexpected error occurred. Please try again later." },
      { status: 500 }
    );
  }
}
