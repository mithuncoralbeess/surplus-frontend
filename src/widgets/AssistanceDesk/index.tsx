"use client";

import React, { useState, useRef, useEffect, useCallback } from 'react';
import Link from 'next/link';
import {
  Package,
  TriangleAlert,
  Lightbulb,
  MessageSquare,
  MessageCircle,
  CheckCircle2,
  X,
  FileText,
  PhoneCall,
  Clock,
  ShieldCheck,
  Headphones,
  ChevronRight,
  Loader2,
  Sparkles,
  ArrowRight,
  AlertCircle,
} from 'lucide-react';
import { inquiryService } from '../../services/inquiryService';
import GoogleReCaptcha, { GoogleReCaptchaRef } from '../../components/GoogleReCaptcha';
import { sanitizeInput } from '../../lib/security/sanitizer';
import { validateFileUpload } from '../../lib/security/fileUploadValidator';
import { verifyEmailWithServer } from '../../lib/security/emailValidator';

type TabKey = 'request-product' | 'report-issue' | 'suggest-feature' | 'order-help';

interface FileItem {
  file: File;
  name: string;
  size: string;
}

const RATE_LIMIT_STORAGE_KEY = 'sm_rate_limit_assistance';
const RATE_LIMIT_COOLDOWN_MS = 10 * 60 * 1000;
const MAX_ATTACHMENTS = 5;
const MAX_ATTACHMENT_BYTES = 10 * 1024 * 1024;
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

function checkSpamContent(content: string): string | null {
  const urlMatches = content.match(/https?:\/\/|www\./gi) || [];
  if (urlMatches.length > 2) {
    return 'For security reasons, submissions cannot contain more than 2 external links.';
  }
  if (/\[url=|<a\s+href=|<script\b/i.test(content)) {
    return 'HTML links, BBCode, or script tags are not permitted.';
  }
  if (SPAM_PATTERNS.some((pattern) => pattern.test(content))) {
    return 'Your submission triggered our spam filter. Please remove promotional keywords and try again.';
  }
  return null;
}

function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
}

interface AttachmentPickerProps {
  inputId: string;
  label: string;
  files: FileItem[];
  inputRef: React.RefObject<HTMLInputElement | null>;
  onUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onRemove: (index: number) => void;
}

function AttachmentPicker({
  inputId,
  label,
  files,
  inputRef,
  onUpload,
  onRemove,
}: AttachmentPickerProps) {
  return (
    <div>
      <label className="block text-xs sm:text-sm font-semibold text-gray-800 mb-2">
        {label}
      </label>
      <input
        type="file"
        ref={inputRef}
        multiple
        onChange={onUpload}
        className="hidden"
        id={inputId}
      />
      <div className="w-full rounded-xl border border-gray-200 px-4 py-3 flex items-center justify-between bg-white">
        <div className="flex items-center gap-3">
          <label
            htmlFor={inputId}
            className="bg-[#e6f7ef] hover:bg-[#d5f3e4] text-[#0f7a61] text-xs font-semibold px-3.5 py-1.5 rounded-lg border border-[#0f7a61]/20 cursor-pointer transition-colors"
          >
            Choose Files
          </label>
          <span className="text-xs text-gray-500">
            {files.length === 0 ? 'No file chosen' : `${files.length} file(s) selected`}
          </span>
        </div>
      </div>
      <p className="text-xs text-gray-400 mt-1.5">
        Up to {MAX_ATTACHMENTS} files, max 10 MB per file.
      </p>

      {files.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-2">
          {files.map((f, idx) => (
            <div
              key={`${f.name}-${idx}`}
              className="inline-flex items-center gap-2 bg-gray-50 border border-gray-200 px-3 py-1.5 rounded-lg text-xs text-gray-700"
            >
              <FileText className="w-3.5 h-3.5 text-[#0f7a61]" />
              <span className="max-w-[200px] truncate font-medium">{f.name}</span>
              <span className="text-gray-400">({f.size})</span>
              <button
                type="button"
                onClick={() => onRemove(idx)}
                className="text-gray-400 hover:text-red-500 transition-colors ml-1 cursor-pointer"
                aria-label={`Remove ${f.name}`}
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

const TAB_META: Record<
  Exclude<TabKey, 'order-help'>,
  {
    title: string;
    subtitle: string;
    submitLabel: string;
    attachmentLabel: string;
    inputId: string;
  }
> = {
  'request-product': {
    title: 'Request a Product',
    subtitle: "Can't find what you need? Tell us and we'll source it for you.",
    submitLabel: 'Send Request',
    attachmentLabel: 'Attachments (optional)',
    inputId: 'product-file-input',
  },
  'report-issue': {
    title: 'Report an Issue',
    subtitle: 'Encountered a problem or technical glitch? Tell us so our team can resolve it.',
    submitLabel: 'Submit Issue',
    attachmentLabel: 'Screenshots / Error Logs (optional)',
    inputId: 'issue-file-input',
  },
  'suggest-feature': {
    title: 'Suggest a Feature',
    subtitle: 'Have an idea to make Surplus Market better? Help shape our product roadmap.',
    submitLabel: 'Submit Suggestion',
    attachmentLabel: 'Mockups or Reference Files (optional)',
    inputId: 'feature-file-input',
  },
};

export default function AssistanceDesk() {
  const [activeTab, setActiveTab] = useState<TabKey>('request-product');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submittedTicket, setSubmittedTicket] = useState<{
    tab: TabKey;
    ticketId: string;
    email: string;
  } | null>(null);

  // Anti-spam layer 1 & 2: invisible honeypot & submission timing check
  const [honeypot, setHoneypot] = useState('');
  const [formMountedAt, setFormMountedAt] = useState(() => Date.now());

  // Anti-spam layer 3: Google reCAPTCHA v2 with progressive reveal
  const recaptchaRef = useRef<GoogleReCaptchaRef>(null);
  const [recaptchaToken, setRecaptchaToken] = useState('');
  const [captchaError, setCaptchaError] = useState('');
  const [hasAttemptedSubmit, setHasAttemptedSubmit] = useState(false);
  const [hasRevealedCaptcha, setHasRevealedCaptcha] = useState(false);

  // Form states - Request a Product
  const [productName, setProductName] = useState('');
  const [productQuantity, setProductQuantity] = useState('');
  const [productEmail, setProductEmail] = useState('');
  const [productLocation, setProductLocation] = useState('');
  const [productComment, setProductComment] = useState('');
  const [productFiles, setProductFiles] = useState<FileItem[]>([]);
  const productFileInputRef = useRef<HTMLInputElement>(null);

  // Form states - Report an Issue
  const [issueName, setIssueName] = useState('');
  const [issueEmail, setIssueEmail] = useState('');
  const [issuePhone, setIssuePhone] = useState('');
  const [issueDescription, setIssueDescription] = useState('');
  const [issueFiles, setIssueFiles] = useState<FileItem[]>([]);
  const issueFileInputRef = useRef<HTMLInputElement>(null);

  // Form states - Suggest a Feature
  const [featureName, setFeatureName] = useState('');
  const [featureEmail, setFeatureEmail] = useState('');
  const [featurePhone, setFeaturePhone] = useState('');
  const [featureDescription, setFeatureDescription] = useState('');
  const [featureFiles, setFeatureFiles] = useState<FileItem[]>([]);
  const featureFileInputRef = useRef<HTMLInputElement>(null);

  const areRequiredFieldsCompleted = Boolean(
    (activeTab === 'request-product' &&
      productName.trim() &&
      productQuantity.trim() &&
      productEmail.trim() &&
      productLocation.trim()) ||
      (activeTab === 'report-issue' &&
        issueName.trim() &&
        issueEmail.trim() &&
        issuePhone.trim() &&
        issueDescription.trim()) ||
      (activeTab === 'suggest-feature' &&
        featureName.trim() &&
        featureEmail.trim() &&
        featurePhone.trim() &&
        featureDescription.trim())
  );

  useEffect(() => {
    if (areRequiredFieldsCompleted && !hasRevealedCaptcha) {
      setHasRevealedCaptcha(true);
    }
  }, [areRequiredFieldsCompleted, hasRevealedCaptcha]);

  const showCaptcha = hasRevealedCaptcha || hasAttemptedSubmit;

  const handleRecaptchaVerify = useCallback((token: string) => {
    setRecaptchaToken(token);
    setCaptchaError('');
  }, []);

  const handleRecaptchaExpire = useCallback(() => {
    setRecaptchaToken('');
    setCaptchaError('Verification expired. Please check the box again.');
  }, []);

  const handleRecaptchaError = useCallback(() => {
    setRecaptchaToken('');
  }, []);

  const resetCaptchaState = useCallback(() => {
    setRecaptchaToken('');
    setCaptchaError('');
    setHasAttemptedSubmit(false);
    setHasRevealedCaptcha(false);
    recaptchaRef.current?.reset();
  }, []);

  const handleTabSwitch = (tab: TabKey) => {
    setActiveTab(tab);
    setSubmittedTicket(null);
    setSubmitError(null);
    setFormMountedAt(Date.now());
    resetCaptchaState();
  };

  const activeFileState = (() => {
    if (activeTab === 'request-product') {
      return { files: productFiles, setFiles: setProductFiles, ref: productFileInputRef };
    }
    if (activeTab === 'report-issue') {
      return { files: issueFiles, setFiles: setIssueFiles, ref: issueFileInputRef };
    }
    return { files: featureFiles, setFiles: setFeatureFiles, ref: featureFileInputRef };
  })();

  const handleFileUpload = (
    e: React.ChangeEvent<HTMLInputElement>,
    currentFiles: FileItem[],
    setFiles: React.Dispatch<React.SetStateAction<FileItem[]>>
  ) => {
    if (!e.target.files) return;
    const incoming = Array.from(e.target.files);
    const validFiles: FileItem[] = [];
    let errorMsg: string | null = null;

    if (currentFiles.length + incoming.length > MAX_ATTACHMENTS) {
      setSubmitError(`You can upload at most ${MAX_ATTACHMENTS} attachments per request.`);
      e.target.value = '';
      return;
    }

    for (const file of incoming) {
      const check = validateFileUpload(file, {
        maxSizeBytes: MAX_ATTACHMENT_BYTES,
        preventDoubleExtension: true,
      });
      if (!check.valid) {
        errorMsg = check.error || `File "${file.name}" is not allowed.`;
        continue;
      }
      validFiles.push({
        file,
        name: check.sanitizedFileName || file.name,
        size: formatFileSize(file.size),
      });
    }

    if (errorMsg) {
      setSubmitError(errorMsg);
    } else {
      setSubmitError(null);
    }

    if (validFiles.length > 0) {
      setFiles((prev) => [...prev, ...validFiles]);
    }
    e.target.value = '';
  };

  const removeFile = (
    index: number,
    setFiles: React.Dispatch<React.SetStateAction<FileItem[]>>
  ) => {
    setFiles((prev) => prev.filter((_, idx) => idx !== index));
  };

  const clearTabFields = () => {
    if (activeTab === 'request-product') {
      setProductName('');
      setProductQuantity('');
      setProductEmail('');
      setProductLocation('');
      setProductComment('');
      setProductFiles([]);
    } else if (activeTab === 'report-issue') {
      setIssueName('');
      setIssueEmail('');
      setIssuePhone('');
      setIssueDescription('');
      setIssueFiles([]);
    } else if (activeTab === 'suggest-feature') {
      setFeatureName('');
      setFeatureEmail('');
      setFeaturePhone('');
      setFeatureDescription('');
      setFeatureFiles([]);
    }
  };

  const handleClear = () => {
    clearTabFields();
    setSubmitError(null);
    resetCaptchaState();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting || activeTab === 'order-help') return;

    setHasAttemptedSubmit(true);
    setSubmitError(null);
    setCaptchaError('');

    // 1. Client-side rate limit check (1 submission per 10 minutes)
    try {
      const lastSubmitTime = localStorage.getItem(RATE_LIMIT_STORAGE_KEY);
      if (lastSubmitTime) {
        const elapsed = Date.now() - parseInt(lastSubmitTime, 10);
        if (elapsed >= 0 && elapsed < RATE_LIMIT_COOLDOWN_MS) {
          const remainingMinutes = Math.max(
            1,
            Math.ceil((RATE_LIMIT_COOLDOWN_MS - elapsed) / (60 * 1000))
          );
          setSubmitError(
            `Submission limit reached: Only 1 submission allowed every 10 minutes. Please wait ${remainingMinutes} minute${remainingMinutes > 1 ? 's' : ''} before trying again.`
          );
          return;
        }
      }
    } catch {}

    // 2. Honeypot & instant bot submission trap (silent drop)
    if (honeypot.trim().length > 0 || Date.now() - formMountedAt < 2500) {
      setIsSubmitting(true);
      setTimeout(() => {
        setIsSubmitting(false);
        setSubmittedTicket({
          tab: activeTab,
          ticketId: 'AST-RECEIVED',
          email: 'your email',
        });
        setHoneypot('');
        clearTabFields();
        resetCaptchaState();
      }, 500);
      return;
    }

    // 3. Field validation, sanitization & spam content filtering
    const formData = new FormData();
    formData.append('request_type', activeTab);
    formData.append('company_website_url', honeypot);
    formData.append('_formTime', String(formMountedAt));

    let submittedEmail = '';
    let filesToUpload: FileItem[] = [];
    let combinedContent = '';

    if (activeTab === 'request-product') {
      const cleanName = sanitizeInput(productName);
      const cleanQty = sanitizeInput(productQuantity);
      const cleanEmail = sanitizeInput(productEmail).toLowerCase();
      const cleanLocation = sanitizeInput(productLocation);
      const cleanComment = sanitizeInput(productComment);

      if (cleanName.length < 2) {
        setSubmitError('Please enter a valid product name (at least 2 characters).');
        return;
      }
      if (!cleanQty) {
        setSubmitError('Please specify the required product quantity.');
        return;
      }
      const productEmailCheck = await verifyEmailWithServer(cleanEmail);
      if (!productEmailCheck.valid) {
        setSubmitError(productEmailCheck.message || 'Please enter a valid company email address.');
        return;
      }
      if (!cleanLocation) {
        setSubmitError('Please select a location.');
        return;
      }

      submittedEmail = cleanEmail;
      combinedContent = `${cleanName} ${cleanQty} ${cleanLocation} ${cleanComment}`;
      formData.append('product_name', cleanName);
      formData.append('quantity', cleanQty);
      formData.append('email', cleanEmail);
      formData.append('location', cleanLocation);
      formData.append('description', cleanComment);
      filesToUpload = productFiles;
    } else {
      const rawName = activeTab === 'report-issue' ? issueName : featureName;
      const rawEmail = activeTab === 'report-issue' ? issueEmail : featureEmail;
      const rawPhone = activeTab === 'report-issue' ? issuePhone : featurePhone;
      const rawDescription =
        activeTab === 'report-issue' ? issueDescription : featureDescription;

      const cleanFullName = sanitizeInput(rawName);
      const cleanEmail = sanitizeInput(rawEmail).toLowerCase();
      const cleanPhone = sanitizeInput(rawPhone);
      const cleanDescription = sanitizeInput(rawDescription);

      if (cleanFullName.length < 2) {
        setSubmitError('Please enter your full name (at least 2 characters).');
        return;
      }
      const ticketEmailCheck = await verifyEmailWithServer(cleanEmail);
      if (!ticketEmailCheck.valid) {
        setSubmitError(ticketEmailCheck.message || 'Please enter a valid email address.');
        return;
      }
      if (!PHONE_REGEX.test(cleanPhone)) {
        setSubmitError('Please enter a valid phone number.');
        return;
      }
      if (cleanDescription.length < 5) {
        setSubmitError('Please provide a description of at least 5 characters.');
        return;
      }

      submittedEmail = cleanEmail;
      combinedContent = `${cleanFullName} ${cleanDescription}`;
      formData.append('full_name', cleanFullName);
      formData.append('email', cleanEmail);
      formData.append('phone', cleanPhone);
      formData.append('description', cleanDescription);
      filesToUpload = activeTab === 'report-issue' ? issueFiles : featureFiles;
    }

    const spamError = checkSpamContent(combinedContent);
    if (spamError) {
      setSubmitError(spamError);
      return;
    }

    // 4. Google reCAPTCHA verification check
    if (!recaptchaToken) {
      setCaptchaError('Please check the "I\'m not a robot" box');
      return;
    }

    formData.append('recaptchaToken', recaptchaToken);
    filesToUpload.forEach((f) => {
      formData.append('attachments', f.file);
    });

    setIsSubmitting(true);

    try {
      const res = await inquiryService.submitAssistanceEnquiry(formData);
      if (!res.success) {
        setSubmitError(res.message || 'An error occurred while submitting. Please try again.');
        setRecaptchaToken('');
        recaptchaRef.current?.reset();
        return;
      }

      try {
        localStorage.setItem(RATE_LIMIT_STORAGE_KEY, String(Date.now()));
      } catch {}

      setSubmittedTicket({
        tab: activeTab,
        ticketId: res.data?.ticket_id || String(res.data?.enquiry_id || ''),
        email: submittedEmail || 'your email',
      });
      clearTabFields();
      resetCaptchaState();
    } catch {
      setSubmitError('An error occurred while submitting. Please try again.');
      setRecaptchaToken('');
      recaptchaRef.current?.reset();
    } finally {
      setIsSubmitting(false);
    }
  };

  const formMeta = activeTab !== 'order-help' ? TAB_META[activeTab] : null;

  return (
    <div className="w-full bg-[#fbfcfc] py-10 sm:py-16">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-6xl">
        {/* Breadcrumb Navigation */}
        <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-gray-500 mb-8 font-medium">
          <Link href="/" className="hover:text-gray-900 transition-colors">
            Home
          </Link>
          <ChevronRight className="w-3.5 h-3.5 text-gray-400" />
          <span className="text-[#0f7a61] font-semibold">
            Assistance Desk
          </span>
        </nav>

        {/* Page Title & Subtitle */}
        <div className="text-center max-w-2xl mx-auto mb-10 space-y-2">
          <div className="inline-flex items-center gap-2 rounded-full bg-[#e6f7ef] px-3.5 py-1 text-xs font-semibold text-[#0f7a61] border border-[#0f7a61]/20">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Dedicated Customer &amp; Enterprise Support</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-black !text-black text-black">
            How can we assist you?
          </h1>
          <p className="text-sm sm:text-base text-gray-500 leading-relaxed">
            Source specific surplus inventory, report bugs, share product suggestions, or receive immediate order assistance from our operations team.
          </p>
        </div>

        {/* Segmented Top Tab Bar */}
        <div className="flex justify-start sm:justify-center mb-8 w-full overflow-x-auto scrollbar-hide py-1">
          <div className="inline-flex items-center gap-1 sm:gap-2 p-1.5 rounded-full border border-gray-200/90 bg-white shadow-xs whitespace-nowrap">
            <button
              type="button"
              onClick={() => handleTabSwitch('request-product')}
              className={`flex items-center gap-2 px-5 py-2.5 rounded-full text-xs sm:text-sm font-semibold transition-all cursor-pointer whitespace-nowrap ${
                activeTab === 'request-product'
                  ? 'bg-[#0f7a61] text-white shadow-xs'
                  : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
              }`}
            >
              <Package className="w-4 h-4 shrink-0" />
              <span>Request a Product</span>
            </button>

            <button
              type="button"
              onClick={() => handleTabSwitch('report-issue')}
              className={`flex items-center gap-2 px-5 py-2.5 rounded-full text-xs sm:text-sm font-semibold transition-all cursor-pointer whitespace-nowrap ${
                activeTab === 'report-issue'
                  ? 'bg-[#0f7a61] text-white shadow-xs'
                  : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
              }`}
            >
              <TriangleAlert className="w-4 h-4 shrink-0" />
              <span>Report an Issue</span>
            </button>

            <button
              type="button"
              onClick={() => handleTabSwitch('suggest-feature')}
              className={`flex items-center gap-2 px-5 py-2.5 rounded-full text-xs sm:text-sm font-semibold transition-all cursor-pointer whitespace-nowrap ${
                activeTab === 'suggest-feature'
                  ? 'bg-[#0f7a61] text-white shadow-xs'
                  : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
              }`}
            >
              <Lightbulb className="w-4 h-4 shrink-0" />
              <span>Suggest a Feature</span>
            </button>

            <button
              type="button"
              onClick={() => handleTabSwitch('order-help')}
              className={`flex items-center gap-2 px-5 py-2.5 rounded-full text-xs sm:text-sm font-semibold transition-all cursor-pointer whitespace-nowrap ${
                activeTab === 'order-help'
                  ? 'bg-[#0f7a61] text-white shadow-xs'
                  : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
              }`}
            >
              <MessageSquare className="w-4 h-4 shrink-0" />
              <span>Order Help</span>
            </button>
          </div>
        </div>

        {/* Main Content Card Container */}
        <div className="bg-white rounded-2xl sm:rounded-3xl border border-gray-200/90 shadow-sm p-5 sm:p-8 lg:p-12 mb-12">
          {submittedTicket ? (
            /* Success confirmation screen */
            <div className="py-12 px-4 text-center max-w-lg mx-auto space-y-5 animate-in fade-in duration-300">
              <div className="w-16 h-16 rounded-full bg-emerald-50 text-[#0f7a61] mx-auto flex items-center justify-center ring-8 ring-emerald-50/50">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <div className="space-y-2">
                {submittedTicket.ticketId && (
                  <span className="text-xs font-mono font-bold uppercase tracking-wider text-[#0f7a61] bg-[#e6f7ef] px-3 py-1 rounded-full border border-[#0f7a61]/20">
                    Ticket #{submittedTicket.ticketId}
                  </span>
                )}
                <h3 className="text-2xl font-bold !text-black text-black">
                  Request Successfully Dispatched
                </h3>
                <p className="text-sm text-gray-600 leading-relaxed">
                  Thank you! Our operations specialists have received your submission. A confirmation email with reference tracking has been sent to{' '}
                  <span className="font-semibold text-gray-800">{submittedTicket.email}</span>.
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-gray-50 border border-gray-200/80 text-xs text-gray-600 text-left space-y-1.5">
                <div className="flex items-center gap-2 font-semibold text-gray-800">
                  <Clock className="w-3.5 h-3.5 text-[#0f7a61]" />
                  <span>Expected Response Time:</span>
                </div>
                <p>Enterprise sourcing requests and critical order inquiries are typically addressed within 2 business hours (Sun – Thu, 8:00 AM – 6:00 PM AST).</p>
              </div>

              <div className="pt-2 flex flex-wrap gap-3 justify-center">
                <button
                  type="button"
                  onClick={() => {
                    setSubmittedTicket(null);
                    setFormMountedAt(Date.now());
                  }}
                  className="px-6 py-2.5 rounded-full bg-[#0f7a61] hover:bg-[#0c6651] text-white text-xs sm:text-sm font-bold transition-colors cursor-pointer"
                >
                  Submit Another Request
                </button>
                <Link
                  href="/browse"
                  className="px-6 py-2.5 rounded-full border border-gray-300 hover:border-gray-400 text-gray-700 text-xs sm:text-sm font-semibold transition-colors"
                >
                  Browse Marketplace
                </Link>
              </div>
            </div>
          ) : (
            <div>
              {submitError && (
                <div className="mb-6 p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs sm:text-sm font-medium flex items-center gap-2.5">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{submitError}</span>
                </div>
              )}

              {activeTab !== 'order-help' && formMeta ? (
                <form onSubmit={handleSubmit} className="space-y-6">
                  {/* Invisible Honeypot field (Anti-Bot Trap) */}
                  <div
                    className="opacity-0 absolute -z-50 pointer-events-none h-0 w-0 overflow-hidden"
                    tabIndex={-1}
                    aria-hidden="true"
                    style={{ position: 'absolute', left: '-9999px', top: '-9999px' }}
                  >
                    <label htmlFor="assistance_company_website_url">Leave this field blank</label>
                    <input
                      type="text"
                      id="assistance_company_website_url"
                      name="company_website_url"
                      value={honeypot}
                      onChange={(e) => setHoneypot(e.target.value)}
                      tabIndex={-1}
                      autoComplete="off"
                    />
                  </div>

                  <div>
                    <h3 className="text-xl sm:text-2xl font-bold !text-black text-black">
                      {formMeta.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-gray-500 mt-1">
                      {formMeta.subtitle}
                    </p>
                  </div>

                  {activeTab === 'request-product' ? (
                    <>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6">
                        <div>
                          <label className="block text-xs sm:text-sm font-semibold text-gray-800 mb-2">
                            Product Name <span className="text-red-500">*</span>
                          </label>
                          <input
                            type="text"
                            required
                            maxLength={200}
                            value={productName}
                            onChange={(e) => setProductName(e.target.value)}
                            placeholder="e.g. Copper Cathodes, Industrial Valves, Solar Panels"
                            className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm text-gray-900 placeholder-gray-400 focus:border-[#0f7a61] focus:ring-1 focus:ring-[#0f7a61] outline-none transition-all"
                          />
                        </div>

                        <div>
                          <label className="block text-xs sm:text-sm font-semibold text-gray-800 mb-2">
                            Product Quantity <span className="text-red-500">*</span>
                          </label>
                          <input
                            type="text"
                            required
                            maxLength={100}
                            value={productQuantity}
                            onChange={(e) => setProductQuantity(e.target.value)}
                            placeholder="e.g. 500 Units / 10 Metric Tons"
                            className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm text-gray-900 placeholder-gray-400 focus:border-[#0f7a61] focus:ring-1 focus:ring-[#0f7a61] outline-none transition-all"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6">
                        <div>
                          <label className="block text-xs sm:text-sm font-semibold text-gray-800 mb-2">
                            Company Email <span className="text-red-500">*</span>
                          </label>
                          <input
                            type="email"
                            required
                            maxLength={254}
                            value={productEmail}
                            onChange={(e) => setProductEmail(e.target.value)}
                            placeholder="procurement@company.com"
                            className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm text-gray-900 placeholder-gray-400 focus:border-[#0f7a61] focus:ring-1 focus:ring-[#0f7a61] outline-none transition-all"
                          />
                        </div>

                        <div>
                          <label className="block text-xs sm:text-sm font-semibold text-gray-800 mb-2">
                            Location <span className="text-red-500">*</span>
                          </label>
                          <select
                            required
                            value={productLocation}
                            onChange={(e) => setProductLocation(e.target.value)}
                            className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm text-gray-900 bg-white focus:border-[#0f7a61] focus:ring-1 focus:ring-[#0f7a61] outline-none transition-all cursor-pointer"
                          >
                            <option value="" disabled>Select location</option>
                            <option value="Qatar">Qatar</option>
                            <option value="United Arab Emirates">United Arab Emirates</option>
                            <option value="Saudi Arabia">Saudi Arabia</option>
                            <option value="Kuwait">Kuwait</option>
                            <option value="Bahrain">Bahrain</option>
                            <option value="Oman">Oman</option>
                            <option value="India">India</option>
                            <option value="International / Other">International / Other</option>
                          </select>
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs sm:text-sm font-semibold text-gray-800 mb-2">
                          Comment (optional)
                        </label>
                        <textarea
                          rows={4}
                          maxLength={5000}
                          value={productComment}
                          onChange={(e) => setProductComment(e.target.value)}
                          placeholder="Add details such as required manufacturer, target unit price, condition (brand new, overstock, refurbished), or delivery deadlines..."
                          className="w-full rounded-xl border border-gray-200 p-4 text-sm text-gray-900 placeholder-gray-400 focus:border-[#0f7a61] focus:ring-1 focus:ring-[#0f7a61] outline-none transition-all resize-y"
                        />
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6">
                        <div>
                          <label className="block text-xs sm:text-sm font-semibold text-gray-800 mb-2">
                            Full Name <span className="text-red-500">*</span>
                          </label>
                          <input
                            type="text"
                            required
                            maxLength={100}
                            value={activeTab === 'report-issue' ? issueName : featureName}
                            onChange={(e) =>
                              activeTab === 'report-issue'
                                ? setIssueName(e.target.value)
                                : setFeatureName(e.target.value)
                            }
                            placeholder="e.g. John Doe"
                            className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm text-gray-900 placeholder-gray-400 focus:border-[#0f7a61] focus:ring-1 focus:ring-[#0f7a61] outline-none transition-all"
                          />
                        </div>

                        <div>
                          <label className="block text-xs sm:text-sm font-semibold text-gray-800 mb-2">
                            Email <span className="text-red-500">*</span>
                          </label>
                          <input
                            type="email"
                            required
                            maxLength={254}
                            value={activeTab === 'report-issue' ? issueEmail : featureEmail}
                            onChange={(e) =>
                              activeTab === 'report-issue'
                                ? setIssueEmail(e.target.value)
                                : setFeatureEmail(e.target.value)
                            }
                            placeholder="your.email@company.com"
                            className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm text-gray-900 placeholder-gray-400 focus:border-[#0f7a61] focus:ring-1 focus:ring-[#0f7a61] outline-none transition-all"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs sm:text-sm font-semibold text-gray-800 mb-2">
                          Phone <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="tel"
                          required
                          maxLength={25}
                          value={activeTab === 'report-issue' ? issuePhone : featurePhone}
                          onChange={(e) => {
                            const cleaned = e.target.value.replace(/[^0-9+\s\-()]/g, '');
                            if (activeTab === 'report-issue') {
                              setIssuePhone(cleaned);
                            } else {
                              setFeaturePhone(cleaned);
                            }
                          }}
                          placeholder="+974 4400 0000"
                          className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm text-gray-900 placeholder-gray-400 focus:border-[#0f7a61] focus:ring-1 focus:ring-[#0f7a61] outline-none transition-all"
                        />
                      </div>

                      <div>
                        <label className="block text-xs sm:text-sm font-semibold text-gray-800 mb-2">
                          {activeTab === 'report-issue' ? 'Describe Issue' : 'Describe Feature'}{' '}
                          <span className="text-red-500">*</span>
                        </label>
                        <textarea
                          required
                          rows={4}
                          maxLength={5000}
                          value={
                            activeTab === 'report-issue' ? issueDescription : featureDescription
                          }
                          onChange={(e) =>
                            activeTab === 'report-issue'
                              ? setIssueDescription(e.target.value)
                              : setFeatureDescription(e.target.value)
                          }
                          placeholder={
                            activeTab === 'report-issue'
                              ? 'Please describe the issue or problem you encountered in detail...'
                              : 'Please describe the feature you would like to suggest and how it would improve your workflow...'
                          }
                          className="w-full rounded-xl border border-gray-200 p-4 text-sm text-gray-900 placeholder-gray-400 focus:border-[#0f7a61] focus:ring-1 focus:ring-[#0f7a61] outline-none transition-all resize-y"
                        />
                      </div>
                    </>
                  )}

                  {/* Attachments */}
                  <AttachmentPicker
                    inputId={formMeta.inputId}
                    label={formMeta.attachmentLabel}
                    files={activeFileState.files}
                    inputRef={activeFileState.ref}
                    onUpload={(e) =>
                      handleFileUpload(e, activeFileState.files, activeFileState.setFiles)
                    }
                    onRemove={(idx) => removeFile(idx, activeFileState.setFiles)}
                  />

                  {/* Google reCAPTCHA Verification (Progressive Reveal) */}
                  {showCaptcha && (
                    <div className="bg-slate-50 border border-slate-200/90 rounded-2xl p-4 transition-all duration-300 ease-out animate-fade-in">
                      <div className="flex items-center gap-2 mb-2.5">
                        <ShieldCheck className="w-4 h-4 text-[#0f7a61]" />
                        <span className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                          Human Verification <span className="text-red-500">*</span>
                        </span>
                      </div>

                      <div className="flex justify-center sm:justify-start overflow-x-auto py-1">
                        <GoogleReCaptcha
                          key={activeTab}
                          ref={recaptchaRef}
                          onVerify={handleRecaptchaVerify}
                          onExpire={handleRecaptchaExpire}
                          onError={handleRecaptchaError}
                        />
                      </div>

                      {captchaError && (
                        <p className="text-red-500 text-xs mt-2 font-medium">{captchaError}</p>
                      )}
                    </div>
                  )}

                  {/* Actions */}
                  <div className="pt-2 flex items-center gap-3">
                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="bg-[#0f7a61] hover:bg-[#0c6651] text-white font-bold text-xs sm:text-sm px-8 py-3 rounded-full transition-all shadow-sm cursor-pointer disabled:opacity-60 flex items-center gap-2"
                    >
                      {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
                      <span>{formMeta.submitLabel}</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleClear}
                      className="bg-white hover:bg-gray-50 text-gray-700 font-semibold text-xs sm:text-sm px-8 py-3 rounded-full border border-gray-200 transition-all cursor-pointer"
                    >
                      Clear
                    </button>
                  </div>
                </form>
              ) : (
                /* TAB 4: Order Help */
                <div className="py-12 sm:py-16 px-4 text-center max-w-lg mx-auto space-y-6 animate-in fade-in duration-300">
                  <div className="w-16 h-16 rounded-full bg-[#dcfce7] text-[#0f7a61] mx-auto flex items-center justify-center">
                    <MessageCircle className="w-8 h-8 text-[#0f7a61]" strokeWidth={2} />
                  </div>

                  <div className="space-y-3">
                    <h3 className="text-2xl sm:text-3xl font-extrabold !text-black text-black">
                      Need Help with Your Order?
                    </h3>
                    <p className="text-sm sm:text-base text-gray-600 leading-relaxed max-w-md mx-auto font-normal">
                      Stuck with something? Tap below to chat with our support team on WhatsApp - we&apos;re here to help!
                    </p>
                  </div>

                  <div className="pt-2">
                    <a
                      href="https://wa.me/97430269988?text=Hello%20Surplus%20Market%20Support%2C%20I%20need%20help%20with%20my%20order."
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-2.5 bg-[#22c55e] hover:bg-[#16a34a] text-white font-bold text-sm sm:text-base px-8 py-3.5 rounded-full transition-all shadow-md hover:shadow-lg cursor-pointer hover:scale-[1.02]"
                    >
                      <svg
                        className="w-5 h-5 fill-current"
                        viewBox="0 0 24 24"
                      >
                        <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-.999 3.648 3.742-.981zm11.387-5.464c-.074-.124-.272-.198-.57-.347-.297-.149-1.758-.868-2.031-.967-.272-.099-.47-.149-.669.149-.198.297-.768.967-.941 1.165-.173.198-.347.223-.644.074-.297-.149-1.255-.462-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.521.151-.172.2-.296.3-.495.099-.198.05-.372-.025-.521-.075-.148-.669-1.611-.916-2.206-.242-.579-.487-.501-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.876 1.213 3.074c.149.198 2.095 3.2 5.076 4.487.709.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.695.248-1.29.173-1.414z" />
                      </svg>
                      <span>Chat on WhatsApp</span>
                    </a>
                  </div>

                  <div className="pt-4 space-y-1.5">
                    <div>
                      <a
                        href="tel:+97430269988"
                        className="text-base font-bold text-gray-900 hover:text-[#0f7a61] transition-colors inline-block"
                      >
                        +974 3026 9988
                      </a>
                    </div>
                    <div>
                      <a
                        href="mailto:sales@surplusmarket.com"
                        className="text-sm text-gray-600 hover:text-[#0f7a61] transition-colors inline-block"
                      >
                        sales@surplusmarket.com
                      </a>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Enterprise Highlights Strip */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
          <div className="p-6 rounded-2xl bg-white border border-gray-200/80 shadow-xs space-y-3">
            <div className="w-10 h-10 rounded-xl bg-[#e6f7ef] text-[#0f7a61] flex items-center justify-center">
              <Clock className="w-5 h-5" />
            </div>
            <h3 className="text-base font-bold !text-black text-black">
              Rapid 2-Hour Response SLA
            </h3>
            <p className="text-xs sm:text-sm text-gray-500 leading-relaxed">
              Our regional operations desk prioritizes enterprise procurement requests with fast turnaround times and direct supplier coordination.
            </p>
          </div>

          <div className="p-6 rounded-2xl bg-white border border-gray-200/80 shadow-xs space-y-3">
            <div className="w-10 h-10 rounded-xl bg-[#e6f7ef] text-[#0f7a61] flex items-center justify-center">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <h3 className="text-base font-bold !text-black text-black">
              Verified Sourcing &amp; Inspection
            </h3>
            <p className="text-xs sm:text-sm text-gray-500 leading-relaxed">
              Every custom sourced lot undergoes specification verification and 3rd-party condition inspections prior to release.
            </p>
          </div>

          <div className="p-6 rounded-2xl bg-white border border-gray-200/80 shadow-xs space-y-3">
            <div className="w-10 h-10 rounded-xl bg-[#e6f7ef] text-[#0f7a61] flex items-center justify-center">
              <Headphones className="w-5 h-5" />
            </div>
            <h3 className="text-base font-bold !text-black text-black">
              Dedicated Account Desk
            </h3>
            <p className="text-xs sm:text-sm text-gray-500 leading-relaxed">
              Need personalized assistance? High-volume liquidators and enterprise buyers receive assigned specialists for bulk transactions.
            </p>
          </div>
        </div>

        {/* Direct Contact Banner */}
        <div className="rounded-3xl bg-[#07241c] text-white p-8 sm:p-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-xl">
            <span className="text-xs font-mono font-bold uppercase tracking-wider text-emerald-400 bg-emerald-950/80 px-3 py-1 rounded-full border border-emerald-800/60 inline-block">
              Immediate Assistance
            </span>
            <h3 className="text-xl sm:text-2xl font-bold !text-white text-white tracking-tight">
              Prefer to speak directly with an enterprise specialist?
            </h3>
            <p className="text-xs sm:text-sm text-emerald-100/80 leading-relaxed">
              Contact our GCC procurement desk directly for urgent tenders, multi-container liquidations, or contract settlement support.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Link
              href="/contact"
              className="inline-flex items-center gap-2 rounded-full bg-[#0f7a61] hover:bg-[#0c6651] text-white text-xs sm:text-sm font-bold px-6 py-3 transition-colors cursor-pointer"
            >
              <PhoneCall className="w-4 h-4" />
              <span>Contact Operations</span>
            </Link>
            <Link
              href="/faq"
              className="inline-flex items-center gap-2 rounded-full border border-white/20 hover:border-white/40 bg-white/5 text-white text-xs sm:text-sm font-semibold px-6 py-3 transition-colors cursor-pointer"
            >
              <span>Explore FAQ</span>
              <ArrowRight className="w-4 h-4 text-emerald-400" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
