"use client";

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { inquiryService } from '../../services/inquiryService';
import { motion } from '../../lib/motion';
import { z } from 'zod';
import Select from 'react-select';
import { 
  User, 
  Mail, 
  Phone, 
  HelpCircle, 
  Send, 
  Loader2, 
  CheckCircle2, 
  X,
  MapPin,
  Building2,
  ShieldCheck
} from 'lucide-react';

import { sanitizeInput } from '../../lib/security/sanitizer';
import { validateEmailSyntax, verifyEmailWithServer } from '../../lib/security/emailValidator';
import { scrollToTop } from '../../lib/scroll';
import GoogleReCaptcha, { GoogleReCaptchaRef } from '../../components/GoogleReCaptcha';

const nameRegex = /^[a-zA-Z\s'\-]{2,50}$/;
const phoneRegex = /^\+?[0-9\s]{6,20}$/;
const scriptCheckRegex = /<[^>]*>|javascript:|on\w+\s*=/i;

const contactFormSchema = z.object({
  fullName: z
    .string()
    .min(2, "Full Name must be at least 2 characters long")
    .max(100, "Full Name cannot exceed 100 characters")
    .regex(nameRegex, "Full Name can only contain letters, spaces, hyphens, and apostrophes (no numbers or scripts)")
    .refine((val) => !scriptCheckRegex.test(val), { message: "Script tags or HTML code are not allowed" }),
  email: z
    .string()
    .min(5, "Email is required")
    .max(254, "Email address cannot exceed 254 characters")
    .superRefine((val, ctx) => {
      const check = validateEmailSyntax(val);
      if (!check.valid) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: check.message || "Please enter a valid email address (e.g. name@domain.com)",
        });
      }
    }),
  phone: z
    .string()
    .min(6, "Phone number must be at least 6 characters")
    .max(25, "Phone number cannot exceed 25 characters")
    .regex(phoneRegex, "Phone number can only contain + and digits (e.g. +97430269988)"),
  enquiryType: z
    .string()
    .min(1, "Please select what you are enquiring about"),
  message: z
    .string()
    .min(10, "Message must be at least 10 characters long")
    .max(3000, "Message cannot exceed 3000 characters")
    .refine((val) => !scriptCheckRegex.test(val), { message: "Message contains disallowed script or HTML tags" })
    .refine((val) => {
      // Disallow messages with > 2 external URLs (standard spambot pattern)
      const linkMatches = val.match(/https?:\/\/|www\./gi) || [];
      return linkMatches.length <= 2;
    }, { message: "For security reasons, messages cannot contain multiple website links." })
    .refine((val) => !/\[url=|\<a\s+href=/i.test(val), {
      message: "BBCode or HTML links are not permitted.",
    }),
});

type ContactFormData = z.infer<typeof contactFormSchema>;

const enquiryOptions = [
  { value: 'General Enquiry', label: 'General Enquiry' },
  { value: 'Buying & Bidding Support', label: 'Buying & Bidding Support' },
  { value: 'Selling & Listing Inventory', label: 'Selling & Listing Inventory' },
  { value: 'Logistics & Shipping', label: 'Logistics & Shipping' },
  { value: 'Partnership & ESG', label: 'Partnership & ESG' },
  { value: 'Other', label: 'Other' },
];

const customSelectStyles = (hasError: boolean) => ({
  control: (provided: any, state: any) => ({
    ...provided,
    borderRadius: '0.75rem',
    borderColor: hasError ? '#ef4444' : state.isFocused ? '#0a5c48' : '#d1d5db',
    borderWidth: state.isFocused ? '2px' : '1px',
    boxShadow: 'none',
    padding: '3px 4px',
    backgroundColor: '#ffffff',
    '&:hover': {
      borderColor: hasError ? '#ef4444' : state.isFocused ? '#0a5c48' : '#9ca3af'
    }
  }),
  option: (provided: any, state: any) => ({
    ...provided,
    backgroundColor: state.isSelected ? '#0a5c48' : state.isFocused ? '#e0f0e9' : 'white',
    color: state.isSelected ? 'white' : '#111827',
    cursor: 'pointer'
  }),
  singleValue: (provided: any) => ({
    ...provided,
    color: '#111827',
    fontWeight: '500'
  }),
  placeholder: (provided: any) => ({
    ...provided,
    color: '#9ca3af',
    fontWeight: '400'
  })
});

export default function ContactForm() {
  const [formData, setFormData] = useState<ContactFormData>({
    fullName: '',
    email: '',
    phone: '',
    enquiryType: '',
    message: ''
  });

  // Anti-Spam Layer 1: Invisible Honeypot (traps automated crawlers)
  const [honeypot, setHoneypot] = useState('');

  // Anti-Spam Layer 2: Time-to-Submit Tracking (detects instant bot submits)
  const [mountedAt] = useState(() => Date.now());

  // Anti-Spam Layer 3: Google reCAPTCHA Verification
  const recaptchaRef = useRef<GoogleReCaptchaRef>(null);
  const [recaptchaToken, setRecaptchaToken] = useState<string>('');
  const [captchaError, setCaptchaError] = useState<string>('');

  // Progressive Reveal: Shows reCAPTCHA only when required fields are completed
  const [hasAttemptedSubmit, setHasAttemptedSubmit] = useState(false);
  const [hasRevealedCaptcha, setHasRevealedCaptcha] = useState(false);

  const areRequiredFieldsCompleted = Boolean(
    formData.fullName.trim() &&
    formData.email.trim() &&
    formData.phone.trim() &&
    formData.enquiryType.trim() &&
    formData.message.trim()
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

  const [errors, setErrors] = useState<Partial<Record<keyof ContactFormData, string>>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [isSuccess, setIsSuccess] = useState(false);

  useEffect(() => {
    if (isSuccess) {
      const timer = setTimeout(() => {
        setIsSuccess(false);
      }, 30000);
      return () => clearTimeout(timer);
    }
  }, [isSuccess]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    if (isSuccess) setIsSuccess(false);
    
    let val = e.target.value;
    if (e.target.name === 'fullName') {
      // Disallow numbers, scripts, and special symbols in real-time
      val = val.replace(/[^a-zA-Z\s'\-]/g, '');
    } else if (e.target.name === 'phone') {
      // Disallow non-digits and non-plus signs in real-time
      val = val.replace(/[^0-9+\s]/g, '');
    } else if (e.target.name === 'message') {
      // Disallow HTML tags, script blocks, and inline script handlers in real-time
      val = val.replace(/<[^>]*>|javascript:|on\w+\s*=/gi, '');
    }

    setFormData({ ...formData, [e.target.name]: val });
    if (errors[e.target.name as keyof ContactFormData]) {
      setErrors(prev => ({ ...prev, [e.target.name]: undefined }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Rate limit check: 1 submission per 10 minutes
    try {
      const lastSubmitTime = localStorage.getItem('sm_rate_limit_contact');
      if (lastSubmitTime) {
        const elapsed = Date.now() - parseInt(lastSubmitTime, 10);
        const cooldownMs = 10 * 60 * 1000;
        if (elapsed < cooldownMs) {
          const remainingMinutes = Math.max(1, Math.ceil((cooldownMs - elapsed) / (60 * 1000)));
          setSubmitError(`Submission limit reached: Only 1 submission allowed every 10 minutes. Please wait ${remainingMinutes} minute${remainingMinutes > 1 ? 's' : ''} before submitting again.`);
          return;
        }
      }
    } catch {}

    // 1. Check Honeypot Trap (If filled, it's an automated bot)
    if (honeypot && honeypot.trim().length > 0) {
      // Silent Drop / Ghosting: pretend to succeed so bot does not retry with alternate vectors
      setIsSubmitting(true);
      setTimeout(() => {
        setIsSubmitting(false);
        setIsSuccess(true);
        setFormData({ fullName: '', email: '', phone: '', enquiryType: '', message: '' });
        setHoneypot('');
        setRecaptchaToken('');
        setCaptchaError('');
        recaptchaRef.current?.reset();
        scrollToTop({ behavior: 'smooth' });
      }, 600);
      return;
    }

    // 2. Check Submission Timing (Bots submit forms instantaneously in < 2500ms)
    const elapsed = Date.now() - mountedAt;
    if (elapsed < 2500) {
      // Silent Drop / Ghosting
      setIsSubmitting(true);
      setTimeout(() => {
        setIsSubmitting(false);
        setIsSuccess(true);
        setFormData({ fullName: '', email: '', phone: '', enquiryType: '', message: '' });
        setHoneypot('');
        setRecaptchaToken('');
        setCaptchaError('');
        recaptchaRef.current?.reset();
        scrollToTop({ behavior: 'smooth' });
      }, 600);
      return;
    }

    setHasAttemptedSubmit(true);

    // 3. Form Field Validation
    const result = contactFormSchema.safeParse(formData);

    if (!result.success) {
      const formattedErrors: Partial<Record<keyof ContactFormData, string>> = {};
      result.error.issues.forEach(issue => {
        if (issue.path[0]) {
          formattedErrors[issue.path[0] as keyof ContactFormData] = issue.message;
        }
      });
      setErrors(formattedErrors);
      return;
    }

    // 4. Server-backed MX / Domain Email Verification
    const emailCheck = await verifyEmailWithServer(result.data.email);
    if (!emailCheck.valid) {
      setErrors((prev) => ({
        ...prev,
        email: emailCheck.message || 'Please enter a valid email address.',
      }));
      return;
    }

    // 5. Human Security Verification Check (Google reCAPTCHA)
    if (!recaptchaToken) {
      setCaptchaError('Please check the "I\'m not a robot" box');
      return;
    }

    setIsSubmitting(true);
    setSubmitError('');

    const sanitizedPayload = {
      fullName: sanitizeInput(result.data.fullName),
      email: sanitizeInput(result.data.email.trim()),
      phone: sanitizeInput(result.data.phone),
      enquiryType: sanitizeInput(result.data.enquiryType),
      message: sanitizeInput(result.data.message),
      company_website_url: honeypot, // Pass honeypot for server-side verification
      _formTime: mountedAt,
      recaptchaToken,
    };

    const res = await inquiryService.submitContactForm(sanitizedPayload);

    if (res.success) {
      try {
        localStorage.setItem('sm_rate_limit_contact', String(Date.now()));
      } catch {}
      setIsSubmitting(false);
      setIsSuccess(true);
      setFormData({ fullName: '', email: '', phone: '', enquiryType: '', message: '' });
      setErrors({});
      setRecaptchaToken('');
      setCaptchaError('');
      recaptchaRef.current?.reset();
      scrollToTop({ behavior: 'smooth' });
    } else {
      setIsSubmitting(false);
      setSubmitError(res.message || 'Failed to send your message. Please try again.');
      setRecaptchaToken('');
      recaptchaRef.current?.reset();
      scrollToTop({ behavior: 'smooth' });
    }
  };

  const getInputClass = (fieldName: keyof ContactFormData) => {
    const baseClass = "pl-10 w-full rounded-xl border bg-white px-4 py-3 text-sm focus:ring-2 outline-none transition-all";
    return errors[fieldName]
      ? `${baseClass} border-red-500 focus:border-red-500 focus:ring-red-500`
      : `${baseClass} border-gray-300 focus:border-[#0a5c48] focus:ring-[#0a5c48]`;
  };

  const getTextareaClass = (fieldName: keyof ContactFormData) => {
    const baseClass = "w-full rounded-xl border bg-white px-4 py-3 text-sm focus:ring-2 outline-none transition-all resize-y";
    return errors[fieldName]
      ? `${baseClass} border-red-500 focus:border-red-500 focus:ring-red-500`
      : `${baseClass} border-gray-300 focus:border-[#0a5c48] focus:ring-[#0a5c48]`;
  };

  return (
    <section className="w-full py-12 bg-gray-50 relative overflow-hidden">
      <div className="container mx-auto px-4 lg:px-8 max-w-6xl relative z-10">
        
        <div className="bg-white rounded-3xl shadow-xl overflow-hidden border border-gray-100 flex flex-col lg:flex-row">
          {/* Left Side - Contact Info Panel */}
          <div className="lg:w-5/12 bg-[#0a1e17] text-white p-6 sm:p-8 lg:p-10 relative overflow-hidden flex flex-col justify-between">
            {/* Background Glow */}
            <div className="absolute top-0 right-0 w-64 h-64 bg-[#0a5c48]/20 blur-[80px] rounded-full pointer-events-none transform translate-x-1/2 -translate-y-1/2"></div>

            <div className="relative z-10 space-y-8">
              <div>
                <div className="inline-flex items-center gap-2 bg-white/10 px-3 py-1 rounded-full mb-4">
                  <MapPin className="w-3.5 h-3.5 text-[#0a5c48] bg-white rounded-full p-0.5" />
                  <span className="text-xs font-semibold text-white/90">Get In Touch</span>
                </div>
                <h3 className="text-2xl font-extrabold text-white mb-2">Contact Information</h3>
                <p className="text-white/70 text-sm leading-relaxed">
                  Have questions about buying or selling surplus inventory? Connect with our teams across our regional offices.
                </p>
              </div>

              {/* Email & Phone */}
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-white/10 rounded-xl flex items-center justify-center shrink-0 text-[#0a5c48]">
                    <Mail className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <span className="block text-xs text-white/60 font-semibold uppercase tracking-wider">Email</span>
                    <a href="mailto:contact@surplusmarket.com" className="text-sm font-semibold text-white hover:text-[#0f7a61] transition-colors">
                      contact@surplusmarket.com
                    </a>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-white/10 rounded-xl flex items-center justify-center shrink-0 text-[#0a5c48]">
                    <Phone className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <span className="block text-xs text-white/60 font-semibold uppercase tracking-wider">Phone</span>
                    <a href="tel:+97430269988" className="text-sm font-semibold text-white hover:text-[#0f7a61] transition-colors">
                      +974 3026 9988
                    </a>
                  </div>
                </div>
              </div>

              {/* Offices */}
              <div className="space-y-4 pt-4 border-t border-white/10">
                <h4 className="text-xs font-bold text-white/80 uppercase tracking-widest flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-[#0a5c48]" /> Regional Offices
                </h4>

                {/* Qatar */}
                <div className="text-xs space-y-1">
                  <strong className="block text-sm text-white font-bold">Qatar</strong>
                  <p className="text-white/70 leading-relaxed">
                    15th Floor, Trans World 1, Near National Museum of Qatar, Doha
                  </p>
                </div>

                {/* Saudi Arabia */}
                <div className="text-xs space-y-1">
                  <strong className="block text-sm text-white font-bold">Saudi Arabia</strong>
                  <p className="text-white/70 leading-relaxed">
                    Le Cygne Commercial, Center 2, 6th Floor, Al Olaya, Riyadh 12611
                  </p>
                </div>

                {/* UAE */}
                <div className="text-xs space-y-1">
                  <strong className="block text-sm text-white font-bold">UAE</strong>
                  <p className="text-white/70 leading-relaxed">
                    Building A1, Dubai Digital Park, Dubai Silicon Oasis
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Right Side - Form Panel */}
          <div className="lg:w-7/12 p-6 sm:p-8 lg:p-12">
            <form onSubmit={handleSubmit} className="space-y-6" noValidate>
              {/* Invisible Honeypot field (Anti-Bot Trap: hidden offscreen, filled by bots) */}
              <div 
                className="opacity-0 absolute -z-50 pointer-events-none h-0 w-0 overflow-hidden" 
                tabIndex={-1} 
                aria-hidden="true"
                style={{ position: 'absolute', left: '-9999px', top: '-9999px' }}
              >
                <label htmlFor="company_website_url">Leave this field blank</label>
                <input
                  type="text"
                  id="company_website_url"
                  name="company_website_url"
                  value={honeypot}
                  onChange={(e) => setHoneypot(e.target.value)}
                  tabIndex={-1}
                  autoComplete="off"
                />
              </div>

              {submitError && (
                <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-red-600 text-sm font-medium flex items-center justify-between">
                  <span>{submitError}</span>
                  <button type="button" onClick={() => setSubmitError('')} className="text-red-400 hover:text-red-600">
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Full Name */}
                <div>
                  <label htmlFor="fullName" className="block text-sm font-bold text-gray-900 mb-2">
                    Full Name <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <User className={`h-5 w-5 ${errors.fullName ? 'text-red-400' : 'text-gray-400'}`} />
                    </div>
                    <input
                      type="text"
                      id="fullName"
                      name="fullName"
                      value={formData.fullName}
                      onChange={handleChange}
                      placeholder="Your full name"
                      className={getInputClass('fullName')}
                    />
                  </div>
                  {errors.fullName && <p className="text-red-500 text-xs mt-1.5">{errors.fullName}</p>}
                </div>

                {/* Email */}
                <div>
                  <label htmlFor="email" className="block text-sm font-bold text-gray-900 mb-2">
                    Email Address <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <Mail className={`h-5 w-5 ${errors.email ? 'text-red-400' : 'text-gray-400'}`} />
                    </div>
                    <input
                      type="email"
                      id="email"
                      name="email"
                      value={formData.email}
                      onChange={handleChange}
                      onBlur={async () => {
                        if (!formData.email.trim()) return;
                        const check = await verifyEmailWithServer(formData.email);
                        if (!check.valid) {
                          setErrors((prev) => ({ ...prev, email: check.message }));
                        }
                      }}
                      placeholder="yourname@company.com"
                      className={getInputClass('email')}
                    />
                  </div>
                  {errors.email && <p className="text-red-500 text-xs mt-1.5">{errors.email}</p>}
                </div>

                {/* Phone */}
                <div>
                  <label htmlFor="phone" className="block text-sm font-bold text-gray-900 mb-2">
                    Phone Number <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <Phone className={`h-5 w-5 ${errors.phone ? 'text-red-400' : 'text-gray-400'}`} />
                    </div>
                    <input
                      type="tel"
                      id="phone"
                      name="phone"
                      value={formData.phone}
                      onChange={handleChange}
                      placeholder="+974 3026 9988"
                      className={getInputClass('phone')}
                    />
                  </div>
                  {errors.phone && <p className="text-red-500 text-xs mt-1.5">{errors.phone}</p>}
                </div>

                {/* I'm enquiring about - React Select */}
                <div>
                  <label htmlFor="enquiryType" className="block text-sm font-bold text-gray-900 mb-2">
                    I'm enquiring about <span className="text-red-500">*</span>
                  </label>
                  <Select
                    id="enquiryType"
                    instanceId="enquiryType-select"
                    options={enquiryOptions}
                    value={enquiryOptions.find(opt => opt.value === formData.enquiryType) || null}
                    onChange={(selectedOption: any) => {
                      if (isSuccess) setIsSuccess(false);
                      const val = selectedOption ? selectedOption.value : '';
                      setFormData(prev => ({ ...prev, enquiryType: val }));
                      if (errors.enquiryType) {
                        setErrors(prev => ({ ...prev, enquiryType: undefined }));
                      }
                    }}
                    placeholder="Select enquiry topic..."
                    styles={customSelectStyles(Boolean(errors.enquiryType))}
                  />
                  {errors.enquiryType && <p className="text-red-500 text-xs mt-1.5">{errors.enquiryType}</p>}
                </div>
              </div>

              {/* Message */}
              <div>
                <label htmlFor="message" className="block text-sm font-bold text-gray-900 mb-2">
                  Message <span className="text-red-500">*</span>
                </label>
                <textarea
                  id="message"
                  name="message"
                  rows={5}
                  value={formData.message}
                  onChange={handleChange}
                  placeholder="Provide details about your enquiry..."
                  className={getTextareaClass('message')}
                ></textarea>
                {errors.message && <p className="text-red-500 text-xs mt-1.5">{errors.message}</p>}
              </div>

              {/* Anti-Spam Google reCAPTCHA Verification (Progressive Reveal) */}
              {showCaptcha && (
                <div className="bg-slate-50 border border-slate-200/90 rounded-2xl p-4 sm:p-4.5 transition-all duration-300 ease-out animate-fade-in">
                  <div className="flex items-center gap-2 mb-2.5">
                    <ShieldCheck className="w-4 h-4 text-[#0a5c48]" />
                    <span className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                      Human Verification <span className="text-red-500">*</span>
                    </span>
                  </div>

                  <div className="flex justify-center sm:justify-start overflow-x-auto py-1">
                    <GoogleReCaptcha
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

              {/* Submit Button */}
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full bg-[#0a5c48] hover:bg-[#084838] text-white px-8 py-4 rounded-xl font-bold text-[15px] transition-all flex items-center justify-center gap-2 mt-4 disabled:opacity-70 shadow-sm"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    Sending Message...
                  </>
                ) : (
                  <>
                    <Send className="w-5 h-5" />
                    Send Message
                  </>
                )}
              </button>

              {/* Success Notification directly under submit button */}
              {isSuccess && (
                <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl text-[#0a5c48] text-sm font-semibold flex items-center justify-between animate-in fade-in duration-200">
                  <div className="flex items-center gap-2.5">
                    <CheckCircle2 className="w-5 h-5 text-[#0a5c48] shrink-0" />
                    <span>Message Sent Successfully! Our team will get back to you shortly.</span>
                  </div>
                  <button 
                    type="button" 
                    onClick={() => setIsSuccess(false)} 
                    className="text-[#0a5c48]/60 hover:text-[#0a5c48]"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}
            </form>
          </div>
        </div>

      </div>
    </section>
  );
}
