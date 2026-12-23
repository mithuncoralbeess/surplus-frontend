"use client";

import React, { useState, useEffect, useRef, useCallback } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ArrowRight, CheckCircle2, Loader2, ShieldCheck } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { useNotifications } from '../../context/NotificationContext';
import GoogleReCaptcha, { GoogleReCaptchaRef } from '../GoogleReCaptcha';
import { sanitizeInput } from '../../lib/security/sanitizer';
import { verifyEmailWithServer } from '../../lib/security/emailValidator';

const FooterLink = ({ href, children }: { href: string; children: React.ReactNode }) => {
  const pathname = usePathname();
  const isActive = pathname === href || (href !== '/' && pathname.startsWith(href));

  return (
    <Link 
      href={href} 
      className={`inline-flex items-center transition-colors ${
        isActive 
          ? 'text-[#14b875] font-semibold' 
          : 'text-gray-400 hover:text-white'
      }`}
    >
      {isActive && <span className="w-1.5 h-1.5 rounded-full bg-[#14b875] mr-2 rtl:mr-0 rtl:ml-2 shrink-0 animate-pulse"></span>}
      {children}
    </Link>
  );
};

const NEWSLETTER_RATE_LIMIT_KEY = 'sm_rate_limit_newsletter';
const NEWSLETTER_COOLDOWN_MS = 10 * 60 * 1000;

const Footer = () => {
  const { t } = useLanguage();
  const { showToast } = useNotifications();
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Anti-spam: Honeypot, timing check, and Google reCAPTCHA v2
  const [honeypot, setHoneypot] = useState('');
  const [mountedAt] = useState(() => Date.now());
  const recaptchaRef = useRef<GoogleReCaptchaRef>(null);
  const [recaptchaToken, setRecaptchaToken] = useState('');
  const [captchaError, setCaptchaError] = useState('');
  const [emailError, setEmailError] = useState('');
  const [hasAttemptedSubmit, setHasAttemptedSubmit] = useState(false);
  const [hasRevealedCaptcha, setHasRevealedCaptcha] = useState(false);

  useEffect(() => {
    if (email.trim().length > 0 && !hasRevealedCaptcha) {
      setHasRevealedCaptcha(true);
    }
  }, [email, hasRevealedCaptcha]);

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

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    setHasAttemptedSubmit(true);
    setCaptchaError('');
    setEmailError('');

    const trimmedEmail = sanitizeInput(email).toLowerCase();
    const emailCheck = await verifyEmailWithServer(trimmedEmail);
    if (!emailCheck.valid) {
      const msg = emailCheck.message || 'Please enter a valid email address to subscribe.';
      setEmailError(msg);
      showToast({
        title: 'Invalid Email',
        message: msg,
        type: 'warning',
      });
      return;
    }

    // Client-side rate limit check (1 subscription per 10 minutes)
    try {
      const lastSubmitTime = localStorage.getItem(NEWSLETTER_RATE_LIMIT_KEY);
      if (lastSubmitTime) {
        const elapsed = Date.now() - parseInt(lastSubmitTime, 10);
        if (elapsed >= 0 && elapsed < NEWSLETTER_COOLDOWN_MS) {
          const remainingMinutes = Math.max(
            1,
            Math.ceil((NEWSLETTER_COOLDOWN_MS - elapsed) / (60 * 1000))
          );
          showToast({
            title: 'Please Wait',
            message: `Only 1 subscription allowed every 10 minutes. Please wait ${remainingMinutes} minute${remainingMinutes > 1 ? 's' : ''} before trying again.`,
            type: 'warning',
          });
          return;
        }
      }
    } catch {}

    // Bot trap: Honeypot or instant submission (< 2000ms)
    if (honeypot.trim().length > 0 || Date.now() - mountedAt < 2000) {
      setIsSubmitting(true);
      setTimeout(() => {
        setIsSubmitting(false);
        setSubscribed(true);
        setEmail('');
        setHoneypot('');
        setRecaptchaToken('');
        setCaptchaError('');
        setHasAttemptedSubmit(false);
        setHasRevealedCaptcha(false);
        recaptchaRef.current?.reset();
      }, 500);
      return;
    }

    if (!recaptchaToken) {
      setCaptchaError('Please check the "I\'m not a robot" box');
      return;
    }

    if (isSubmitting) return;
    setIsSubmitting(true);

    try {
      const res = await fetch('/api/newsletter/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: trimmedEmail,
          source: 'Footer Newsletter',
          company_website_url: honeypot,
          _formTime: mountedAt,
          recaptchaToken,
        }),
      });
      const data = await res.json().catch(() => ({}));

      if (res.ok && data?.success !== false) {
        try {
          localStorage.setItem(NEWSLETTER_RATE_LIMIT_KEY, String(Date.now()));
        } catch {}
        setSubscribed(true);
        setEmail('');
        setRecaptchaToken('');
        setCaptchaError('');
        setHasAttemptedSubmit(false);
        setHasRevealedCaptcha(false);
        recaptchaRef.current?.reset();
        showToast({
          title: data?.already_subscribed ? 'Already Subscribed' : 'Subscribed!',
          message: data?.message || 'Thank you for subscribing to the Surplus Market newsletter!',
          type: 'success',
        });
        setTimeout(() => {
          setSubscribed(false);
        }, 5000);
      } else {
        setRecaptchaToken('');
        recaptchaRef.current?.reset();
        showToast({
          title: 'Subscription Error',
          message: data?.message || 'Unable to subscribe right now. Please try again.',
          type: 'error',
        });
      }
    } catch {
      setRecaptchaToken('');
      recaptchaRef.current?.reset();
      showToast({
        title: 'Subscription Error',
        message: 'Network error while subscribing. Please try again.',
        type: 'error',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <footer className="w-full bg-[#071710] text-gray-300">
      <div className="container mx-auto px-4 lg:px-8 max-w-7xl">
        
        {/* Newsletter Section */}
        <div className="py-12 border-b border-gray-800 flex flex-col md:flex-row items-start md:items-center justify-between gap-8">
          <div>
            <h3 className="text-2xl font-bold !text-white text-white mb-2">
              {t('footer.newsletterTitle', 'Never miss a deal! Subscribe to Surplus Newsletter.')}
            </h3>
            <p className="text-[15px] text-gray-300">
              {t('footer.newsletterSubtitle', 'New arrivals, wholesale lots, price drops and latest insights - straight to your inbox.')}
            </p>
          </div>
          
          <form
            onSubmit={handleSubscribe}
            data-no-scroll-top="true"
            className="flex flex-col items-stretch sm:items-end gap-3 w-full md:w-auto"
          >
            {/* Invisible Honeypot Trap */}
            <div
              className="opacity-0 absolute -z-50 pointer-events-none h-0 w-0 overflow-hidden"
              tabIndex={-1}
              aria-hidden="true"
              style={{ position: 'absolute', left: '-9999px', top: '-9999px' }}
            >
              <label htmlFor="footer_company_website_url">Leave this field blank</label>
              <input
                type="text"
                id="footer_company_website_url"
                name="company_website_url"
                value={honeypot}
                onChange={(e) => setHoneypot(e.target.value)}
                tabIndex={-1}
                autoComplete="off"
              />
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-3 w-full md:w-auto">
              <input
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (emailError) setEmailError('');
                }}
                placeholder={t('footer.emailPlaceholder', 'Enter your email')}
                aria-label={t('footer.emailPlaceholder', 'Enter your email')}
                required
                disabled={isSubmitting}
                className={`w-full sm:w-[300px] bg-white/5 border rounded-full px-6 py-3.5 text-white placeholder-gray-400 focus:outline-none transition-colors disabled:opacity-60 ${
                  emailError ? 'border-red-400 focus:border-red-400' : 'border-white/10 focus:border-[#185545]'
                }`}
              />
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full sm:w-auto bg-[#185545] hover:bg-[#124235] text-white px-8 py-3.5 rounded-full font-bold text-[15px] transition-colors flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer shadow-md disabled:opacity-70"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4.5 h-4.5 animate-spin text-emerald-300" />
                    <span>Subscribing...</span>
                  </>
                ) : subscribed ? (
                  <>
                    <CheckCircle2 className="w-4.5 h-4.5 text-emerald-400" />
                    <span>Subscribed!</span>
                  </>
                ) : (
                  <>
                    {t('footer.subscribe', 'Subscribe')} <ArrowRight className="w-4.5 h-4.5 rtl:rotate-180" />
                  </>
                )}
              </button>
            </div>

            {emailError && (
              <p className="text-red-400 text-xs font-medium mt-0.5 text-left w-full" role="alert">
                {emailError}
              </p>
            )}

            {showCaptcha && (
              <div className="bg-white/5 border border-white/10 rounded-2xl p-3.5 transition-all duration-300 ease-out animate-fade-in w-full sm:w-auto">
                <div className="flex items-center gap-1.5 mb-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#14b875]" />
                  <span className="text-[11px] font-bold text-gray-200 uppercase tracking-wider">
                    Human Verification <span className="text-red-400">*</span>
                  </span>
                </div>
                <div className="flex justify-center sm:justify-start overflow-x-auto">
                  <GoogleReCaptcha
                    ref={recaptchaRef}
                    theme="dark"
                    onVerify={handleRecaptchaVerify}
                    onExpire={handleRecaptchaExpire}
                    onError={handleRecaptchaError}
                  />
                </div>
                {captchaError && (
                  <p className="text-red-400 text-xs mt-1.5 font-medium">{captchaError}</p>
                )}
              </div>
            )}
          </form>
        </div>

        {/* Links Section */}
        <div className="py-16 grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8">
          
          {/* Brand Info */}
          <div className="lg:col-span-4 pr-0 lg:pr-8">
            <Link href="/" className="inline-block mb-6">
              <Image 
                src="/surplus_main_logo.png" 
                alt="Surplus Market" 
                width={180} 
                height={42} 
                className="object-contain brightness-0 invert w-[155px] sm:w-[175px] h-auto"
              />
            </Link>
            <p className="text-[14px] leading-relaxed text-gray-400">
              {t('footer.tagline', 'The premier B2B marketplace for surplus inventory and industrial asset recovery.')}
            </p>
            <div className="flex items-center gap-3 mt-5">
              <a
                href="https://www.linkedin.com/company/surplusmarket"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Surplus Market on LinkedIn"
                className="w-9 h-9 rounded-full bg-white/5 border border-white/10 text-gray-300 hover:text-white hover:bg-[#185545] hover:border-[#185545] transition-colors flex items-center justify-center"
              >
                <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z" />
                </svg>
              </a>
              <a
                href="https://www.youtube.com/@surplusmarket_com"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Surplus Market on YouTube"
                className="w-9 h-9 rounded-full bg-white/5 border border-white/10 text-gray-300 hover:text-white hover:bg-[#185545] hover:border-[#185545] transition-colors flex items-center justify-center"
              >
                <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
                </svg>
              </a>
              <a
                href="https://www.instagram.com/surplusmarket_com/"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Surplus Market on Instagram"
                className="w-9 h-9 rounded-full bg-white/5 border border-white/10 text-gray-300 hover:text-white hover:bg-[#185545] hover:border-[#185545] transition-colors flex items-center justify-center"
              >
                <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M7.8 2h8.4C19.4 2 22 4.6 22 7.8v8.4a5.8 5.8 0 0 1-5.8 5.8H7.8C4.6 22 2 19.4 2 16.2V7.8A5.8 5.8 0 0 1 7.8 2m-.2 2A3.6 3.6 0 0 0 4 7.6v8.8C4 18.39 5.61 20 7.6 20h8.8a3.6 3.6 0 0 0 3.6-3.6V7.6C20 5.61 18.39 4 16.4 4H7.6m9.65 1.5a1.25 1.25 0 0 1 1.25 1.25A1.25 1.25 0 0 1 17.25 8 1.25 1.25 0 0 1 16 6.75a1.25 1.25 0 0 1 1.25-1.25M12 7a5 5 0 0 1 5 5 5 5 0 0 1-5 5 5 5 0 0 1-5-5 5 5 0 0 1 5-5m0 2a3 3 0 0 0-3 3 3 3 0 0 0 3 3 3 3 0 0 0 3-3 3 3 0 0 0-3-3z" />
                </svg>
              </a>
              <a
                href="https://www.facebook.com/hellosurplusmarket/"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Surplus Market on Facebook"
                className="w-9 h-9 rounded-full bg-white/5 border border-white/10 text-gray-300 hover:text-white hover:bg-[#185545] hover:border-[#185545] transition-colors flex items-center justify-center"
              >
                <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M12 2.04c-5.5 0-10 4.49-10 10.02 0 5 3.66 9.15 8.44 9.9v-7H7.9v-2.9h2.54V9.85c0-2.51 1.49-3.89 3.78-3.89 1.09 0 2.23.19 2.23.19v2.47h-1.26c-1.24 0-1.63.77-1.63 1.56v1.88h2.78l-.45 2.9h-2.33v7a10 10 0 0 0 8.44-9.9c0-5.53-4.5-10.02-10-10.02z" />
                </svg>
              </a>
            </div>
          </div>

          {/* Nav Links */}
          <div className="lg:col-span-8 grid grid-cols-2 md:grid-cols-5 gap-8">
            
            {/* Column 1 */}
            <div>
              <p className="text-[11px] font-bold !text-white text-white tracking-widest uppercase mb-6">
                {t('footer.categories', 'Marketplace')}
              </p>
              <ul className="flex flex-col gap-4 text-[14px]">
                <li><FooterLink href="/browse">{t('nav.browse', 'Browse Inventory')}</FooterLink></li>
                <li><FooterLink href="/buy/lot">{t('megamenu.wholesaleLots', 'Wholesale Lots')}</FooterLink></li>
                <li><FooterLink href="/sell">{t('nav.sell', 'Sell Inventory')}</FooterLink></li>
              </ul>
            </div>

            {/* Column 2 */}
            <div>
              <p className="text-[11px] font-bold !text-white text-white tracking-widest uppercase mb-6">
                {t('footer.quickLinks', 'Company')}
              </p>
              <ul className="flex flex-col gap-4 text-[14px]">
                <li><FooterLink href="/about-us">About</FooterLink></li>
                <li><FooterLink href="/partnership">{t('nav.partner', 'Partner with us')}</FooterLink></li>
                <li><FooterLink href="/assistance">Assistance</FooterLink></li>
                <li><FooterLink href="/about-us#corporate-video">Corporate video</FooterLink></li>
                <li><FooterLink href="/contact">{t('common.contactUs', 'Contact')}</FooterLink></li>
              </ul>
            </div>

            {/* Column 3 */}
            <div>
              <p className="text-[11px] font-bold !text-white text-white tracking-widest uppercase mb-6">
                Resource
              </p>
              <ul className="flex flex-col gap-4 text-[14px]">
                <li><FooterLink href="/blog">Blogs</FooterLink></li>
                <li><FooterLink href="/webinars">Webinars</FooterLink></li>
                <li><FooterLink href="/inventory-calculator">Inventory Aging Calculator</FooterLink></li>
                <li><FooterLink href="/checklist-comparison">Checklist Comparison</FooterLink></li>
                <li><FooterLink href="/sustainability">{t('nav.sustainability', 'Sustainability')}</FooterLink></li>
                <li><FooterLink href="/faq">FAQ</FooterLink></li>
              </ul>
            </div>

            {/* Column 4 */}
            <div>
              <p className="text-[11px] font-bold !text-white text-white tracking-widest uppercase mb-6">
                Legal
              </p>
              <ul className="flex flex-col gap-4 text-[14px]">
                <li><FooterLink href="/privacy">{t('footer.privacy', 'Privacy Policy')}</FooterLink></li>
                <li><FooterLink href="/terms">{t('footer.terms', 'Terms & Conditions')}</FooterLink></li>
                <li><FooterLink href="/returns">Return Policy</FooterLink></li>
                <li><FooterLink href="/warranty">Service & Warranty</FooterLink></li>
              </ul>
            </div>

            {/* Column 5 */}
            <div>
              <p className="text-[11px] font-bold !text-white text-white tracking-widest uppercase mb-6">
                {t('common.region', 'Regions')}
              </p>
              <ul className="flex flex-col gap-4 text-[14px]">
                <li><FooterLink href="/uae">UAE</FooterLink></li>
                <li><FooterLink href="/qatar">Qatar</FooterLink></li>
                <li><FooterLink href="/saudi-arabia">Saudi Arabia</FooterLink></li>
                <li><FooterLink href="/india">India</FooterLink></li>
              </ul>
            </div>

          </div>
        </div>

        {/* Sub Footer */}
        <div className="py-8 border-t border-gray-800 flex flex-col md:flex-row items-center justify-between gap-4 text-[13px] text-gray-500">
          <p>
            &copy; {new Date().getFullYear()} Surplus Market. {t('footer.rights', 'All rights reserved.')}
          </p>
          <p>
            Buyer and seller identities are never disclosed on the platform.
          </p>
        </div>

      </div>
    </footer>
  );
};

export default Footer;
