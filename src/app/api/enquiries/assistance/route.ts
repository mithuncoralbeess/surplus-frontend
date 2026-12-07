import { NextRequest, NextResponse } from "next/server";
import { sanitizeInput } from "../../../../lib/security/sanitizer";
import { validateFileUpload } from "../../../../lib/security/fileUploadValidator";
import { verifyEmailServer } from "../../../../lib/security/serverEmailValidator";

const BACKEND_BASE = (
  process.env.BACKEND_API_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  "https://dev.surplusmarket.com"
).replace(/\/$/, "");

const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000; // 10 minutes
const RATE_LIMIT_MAX_REQUESTS = 1;
const MAX_ATTACHMENTS = 5;
const MAX_FILE_BYTES = 10 * 1024 * 1024;
const ALLOWED_REQUEST_TYPES = new Set([
  "request-product",
  "report-issue",
  "suggest-feature",
]);

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_REGEX = /^\+?[0-9\s\-()]{6,25}$/;
const SPAM_PATTERNS = [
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

function getStringField(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

function silentDropResponse() {
  return NextResponse.json({
    success: true,
    ticket_id: "AST-RECEIVED",
    message: "Assistance request submitted successfully.",
  });
}

function hasSpamContent(content: string): { isSpam: boolean; reason?: string } {
  const urlMatches = content.match(/https?:\/\/|www\./gi) || [];
  if (urlMatches.length > 2) {
    return { isSpam: true, reason: `excessive URLs (${urlMatches.length})` };
  }

  if (/\[url=|<a\s+href=|<script\b/i.test(content)) {
    return { isSpam: true, reason: "BBCode or HTML link/script tags" };
  }

  if (SPAM_PATTERNS.some((pattern) => pattern.test(content))) {
    return { isSpam: true, reason: "spambot keyword match" };
  }

  return { isSpam: false };
}

async function verifyRecaptcha(token: string, ip: string): Promise<{ ok: boolean; error?: string }> {
  const recaptchaSecret =
    process.env.RECAPTCHA_SECRET_KEY ||
    "6LeIxAcTAAAAAGG-vFI1TnRWxMZNFuojJ4WifJWe";

  try {
    const verifyRes = await fetch("https://www.google.com/recaptcha/api/siteverify", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        secret: recaptchaSecret,
        response: token,
        remoteip: ip,
      }),
    });

    const verifyData = await verifyRes.json();
    if (!verifyData.success) {
      console.warn(
        `[AntiSpam Assistance] Google reCAPTCHA verification failed from IP ${ip}:`,
        verifyData["error-codes"]
      );
      return { ok: false, error: "reCAPTCHA verification failed. Please try again." };
    }
    return { ok: true };
  } catch (err) {
    console.error("[AntiSpam Assistance] Google reCAPTCHA network check failed:", err);
    return { ok: true };
  }
}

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
    const now = Date.now();

    // 1. IP Sliding Window Rate Limiting (1 submission per 10 minutes)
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
      console.warn(`[AntiSpam Assistance] IP ${ip} exceeded rate limit. Blocking.`);
      return NextResponse.json(
        {
          success: false,
          message: `Submission limit reached: Only 1 submission allowed every 10 minutes. Please wait ${remainingMinutes} minute${remainingMinutes > 1 ? "s" : ""} before trying again.`,
        },
        { status: 429 }
      );
    }

    let incomingFormData: FormData;
    try {
      incomingFormData = await req.formData();
    } catch {
      return NextResponse.json(
        { success: false, message: "Invalid form submission payload." },
        { status: 400 }
      );
    }

    // 2. Honeypot Check (Invisible fields filled by automated bots)
    const honeypotVal =
      getStringField(incomingFormData, "company_website_url") ||
      getStringField(incomingFormData, "hp_contact_check") ||
      getStringField(incomingFormData, "website") ||
      getStringField(incomingFormData, "fax_number");

    if (honeypotVal) {
      console.warn(`[AntiSpam Assistance] Bot honeypot triggered from IP ${ip}. Dropping.`);
      return silentDropResponse();
    }

    // 3. Submission Timing Check (Bots submit instantaneously < 2000ms)
    const formTime = Number(getStringField(incomingFormData, "_formTime") || 0);
    const elapsedMs = now - formTime;
    if (formTime > 0 && elapsedMs >= 0 && elapsedMs < 2000) {
      console.warn(`[AntiSpam Assistance] Instant submission from IP ${ip} (${elapsedMs}ms). Dropping.`);
      return silentDropResponse();
    }

    // 4. Google reCAPTCHA v2 Verification
    const recaptchaToken =
      getStringField(incomingFormData, "recaptchaToken") ||
      getStringField(incomingFormData, "g-recaptcha-response");

    if (!recaptchaToken) {
      return NextResponse.json(
        { success: false, message: "Please complete the reCAPTCHA verification." },
        { status: 400 }
      );
    }

    const captchaCheck = await verifyRecaptcha(recaptchaToken, ip);
    if (!captchaCheck.ok) {
      return NextResponse.json(
        { success: false, message: captchaCheck.error || "reCAPTCHA verification failed." },
        { status: 400 }
      );
    }

    // 5. Extract & Validate Fields
    const requestType = getStringField(incomingFormData, "request_type");
    if (!ALLOWED_REQUEST_TYPES.has(requestType)) {
      return NextResponse.json(
        { success: false, message: "Invalid assistance request type." },
        { status: 400 }
      );
    }

    const email = sanitizeInput(getStringField(incomingFormData, "email")).toLowerCase();
    const emailCheck = await verifyEmailServer(email);
    if (!emailCheck.valid) {
      return NextResponse.json(
        { success: false, message: emailCheck.message || "Please enter a valid email address." },
        { status: 400 }
      );
    }

    const description = sanitizeInput(getStringField(incomingFormData, "description"));
    if (description.length > 5000) {
      return NextResponse.json(
        { success: false, message: "Description cannot exceed 5000 characters." },
        { status: 400 }
      );
    }

    const cleanFormData = new FormData();
    cleanFormData.append("request_type", requestType);
    cleanFormData.append("email", email);

    let combinedContent = description;

    if (requestType === "request-product") {
      const productName = sanitizeInput(getStringField(incomingFormData, "product_name"));
      const quantity = sanitizeInput(getStringField(incomingFormData, "quantity"));
      const location = sanitizeInput(getStringField(incomingFormData, "location"));

      if (!productName || productName.length < 2 || productName.length > 200) {
        return NextResponse.json(
          { success: false, message: "Please provide a valid product name (2-200 characters)." },
          { status: 400 }
        );
      }
      if (!quantity || quantity.length > 100) {
        return NextResponse.json(
          { success: false, message: "Please provide a valid product quantity." },
          { status: 400 }
        );
      }
      if (!location || location.length > 100) {
        return NextResponse.json(
          { success: false, message: "Please select a valid location." },
          { status: 400 }
        );
      }

      cleanFormData.append("product_name", productName);
      cleanFormData.append("quantity", quantity);
      cleanFormData.append("location", location);
      cleanFormData.append("description", description);
      combinedContent = `${productName} ${quantity} ${location} ${description}`;
    } else {
      const fullName = sanitizeInput(getStringField(incomingFormData, "full_name"));
      const phone = sanitizeInput(getStringField(incomingFormData, "phone"));

      if (!fullName || fullName.length < 2 || fullName.length > 100) {
        return NextResponse.json(
          { success: false, message: "Please provide your full name (2-100 characters)." },
          { status: 400 }
        );
      }
      if (!phone || !PHONE_REGEX.test(phone)) {
        return NextResponse.json(
          { success: false, message: "Please provide a valid phone number." },
          { status: 400 }
        );
      }
      if (!description || description.length < 5) {
        return NextResponse.json(
          { success: false, message: "Please provide a description of at least 5 characters." },
          { status: 400 }
        );
      }

      cleanFormData.append("full_name", fullName);
      cleanFormData.append("phone", phone);
      cleanFormData.append("description", description);
      combinedContent = `${fullName} ${description}`;
    }

    // 6. Content Spam Heuristics
    const spamCheck = hasSpamContent(combinedContent);
    if (spamCheck.isSpam) {
      console.warn(`[AntiSpam Assistance] ${spamCheck.reason} detected from IP ${ip}. Dropping.`);
      return silentDropResponse();
    }

    // 7. Attachment Security Validation
    const attachmentEntries = incomingFormData.getAll("attachments");
    const files = attachmentEntries.filter((entry): entry is File => entry instanceof File && entry.size > 0);

    if (files.length > MAX_ATTACHMENTS) {
      return NextResponse.json(
        { success: false, message: `You can upload at most ${MAX_ATTACHMENTS} attachments per request.` },
        { status: 400 }
      );
    }

    for (const file of files) {
      const validation = validateFileUpload(file, {
        maxSizeBytes: MAX_FILE_BYTES,
        preventDoubleExtension: true,
      });
      if (!validation.valid) {
        return NextResponse.json(
          { success: false, message: validation.error || `Invalid attachment "${file.name}".` },
          { status: 400 }
        );
      }
      cleanFormData.append("attachments", file, validation.sanitizedFileName || file.name);
    }

    // Legitimate submission: record timestamp against rate limit window
    record.timestamps.push(now);

    // 8. Forward clean FormData to backend Django Assistance API
    try {
      const backendRes = await fetch(`${BACKEND_BASE}/api/enquiries/assistance/`, {
        method: "POST",
        headers: {
          Accept: "application/json",
          "X-Forwarded-For": ip,
        },
        body: cleanFormData,
      });

      const data = await backendRes.json().catch(() => ({}));
      if (backendRes.ok && data?.success !== false) {
        return NextResponse.json({
          ...data,
          success: true,
          message: data?.message || "Assistance request submitted successfully.",
        });
      }

      const errorMessage =
        data?.message ||
        data?.detail ||
        `Unable to submit your request (HTTP ${backendRes.status}).`;

      return NextResponse.json(
        { ...data, success: false, message: errorMessage },
        { status: backendRes.status >= 400 ? backendRes.status : 502 }
      );
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error("[Assistance API Proxy] Upstream backend failed:", msg);
      return NextResponse.json(
        { success: false, message: "Unable to reach the support server right now. Please try again shortly." },
        { status: 502 }
      );
    }
  } catch (error: unknown) {
    console.error("[Assistance API Proxy] Unexpected error:", error);
    return NextResponse.json(
      { success: false, message: "An unexpected error occurred. Please try again later." },
      { status: 500 }
    );
  }
}
