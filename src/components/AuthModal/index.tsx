"use client";

import React, { useState, useEffect, useRef, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { authService } from '../../services/authService';
import { motion, AnimatePresence } from '../../lib/motion';
import { X, ArrowRight, Loader2, CheckCircle2, ChevronDown, Search, MapPin } from 'lucide-react';
import { signIn, useSession } from 'next-auth/react';
import PhoneInput from 'react-phone-number-input';
import flags from 'react-phone-number-input/flags';
import 'react-phone-number-input/style.css';
import { searchRealLocation, RealLocationSuggestion } from '../../services/locationService';
import { isProfileComplete } from '../../lib/profileUtils';
import { trackRegistrationComplete } from '../../lib/analytics';
import { validateEmailSyntax, verifyEmailWithServer } from '../../lib/security/emailValidator';
import { useAppDispatch, useAppSelector } from '../../store';
import { fetchCategories } from '../../store/slices/categorySlice';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  initialMode?: 'login' | 'register';
  initialStep?: number;
  isMandatory?: boolean;
}

export default function AuthModal({
  isOpen,
  onClose,
  onSuccess,
  initialMode = 'login',
  initialStep = 1,
  isMandatory = false,
}: AuthModalProps) {
  const { data: session, update } = useSession();
  const dispatch = useAppDispatch();
  const { categories: reduxCategories } = useAppSelector((state) => state.categories);

  useEffect(() => {
    if (!reduxCategories || reduxCategories.length === 0) {
      dispatch(fetchCategories());
    }
  }, [dispatch, reduxCategories]);

  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [step, setStep] = useState(initialStep);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState('');

  // Form State
  const [emailOrPhone, setEmailOrPhone] = useState('');
  const [fullName, setFullName] = useState('');
  const [mobileNumber, setMobileNumber] = useState<string | undefined>('');
  const [otp, setOtp] = useState('');
  
  // Onboarding State
  const [country, setCountry] = useState('');
  const [businessLocation, setBusinessLocation] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [entityType, setEntityType] = useState('Individual');
  const [categories, setCategories] = useState<string[]>([]);
  const [role, setRole] = useState('Buyer');
  const [isCategoryDropdownOpen, setIsCategoryDropdownOpen] = useState(false);
  const [categorySearch, setCategorySearch] = useState('');

  // Real location search autocomplete states
  const [locationSuggestions, setLocationSuggestions] = useState<RealLocationSuggestion[]>([]);
  const [isSearchingLocation, setIsSearchingLocation] = useState(false);
  const [showLocationSuggestions, setShowLocationSuggestions] = useState(false);
  const locationSearchRef = useRef<HTMLDivElement>(null);
  const locationDebounceTimer = useRef<NodeJS.Timeout | null>(null);

  // Close location suggestions on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (locationSearchRef.current && !locationSearchRef.current.contains(e.target as Node)) {
        setShowLocationSuggestions(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      if (locationDebounceTimer.current) clearTimeout(locationDebounceTimer.current);
    };
  }, []);

  const handleLocationInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setBusinessLocation(val);

    if (locationDebounceTimer.current) {
      clearTimeout(locationDebounceTimer.current);
    }

    if (!val || val.trim().length < 2) {
      setLocationSuggestions([]);
      setShowLocationSuggestions(false);
      setIsSearchingLocation(false);
      return;
    }

    setIsSearchingLocation(true);
    setShowLocationSuggestions(true);
    locationDebounceTimer.current = setTimeout(async () => {
      try {
        const countryFilter = country && country !== '-- Select Country --' ? country : undefined;
        const results = await searchRealLocation(val, countryFilter);
        setLocationSuggestions(results);
        setShowLocationSuggestions(true);
      } catch (err) {
        console.warn('Real location search error:', err);
      } finally {
        setIsSearchingLocation(false);
      }
    }, 250);
  };

  const handleSelectLocationSuggestion = (item: RealLocationSuggestion) => {
    setBusinessLocation(item.displayName);
    if ((!country || country === '-- Select Country --') && item.country) {
      setCountry(item.country);
    }
    setShowLocationSuggestions(false);
  };

  const availableCategories = useMemo(() => {
    const list: string[] = [];
    if (reduxCategories && reduxCategories.length > 0) {
      reduxCategories.forEach((c: any) => {
        const name = typeof c === 'string' ? c : (c.name || c.title);
        if (name && !list.includes(name)) list.push(name);
      });
    }
    // Also include any user-selected categories already present on their profile
    categories.forEach((cat) => {
      if (cat && !list.includes(cat)) list.push(cat);
    });
    return list;
  }, [reduxCategories, categories]);

  const filteredCategories = useMemo(() => {
    if (!categorySearch.trim()) return availableCategories;
    return availableCategories.filter(cat => 
      cat.toLowerCase().includes(categorySearch.toLowerCase().trim())
    );
  }, [availableCategories, categorySearch]);

  const COUNTRY_LIST = [
    // Primary GCC & Regional Hubs
    'United Arab Emirates',
    'Saudi Arabia',
    'Qatar',
    'Kuwait',
    'Oman',
    'Bahrain',
    // Key Global Trade Partners
    'India',
    'United Kingdom',
    'United States',
    'Germany',
    'China',
    'Japan',
    'Singapore',
    'Australia',
    'Canada',
    'France',
    'Italy',
    'Turkey',
    'Egypt',
    'Pakistan',
    'Bangladesh',
    'South Africa',
    'Netherlands',
    'Spain',
    'Switzerland',
    'South Korea',
    'Brazil',
    'Mexico',
    'Malaysia',
    'Indonesia',
    'Algeria',
    'Argentina',
    'Austria',
    'Belgium',
    'Chile',
    'Colombia',
    'Cyprus',
    'Czech Republic',
    'Denmark',
    'Finland',
    'Greece',
    'Hong Kong',
    'Hungary',
    'Iraq',
    'Ireland',
    'Jordan',
    'Kenya',
    'Lebanon',
    'Morocco',
    'New Zealand',
    'Nigeria',
    'Norway',
    'Philippines',
    'Poland',
    'Portugal',
    'Romania',
    'Sweden',
    'Taiwan',
    'Thailand',
    'Vietnam',
    'Other / Worldwide',
  ];

  // Shared Styles
  const labelClass = "block text-sm font-semibold text-gray-700 mb-1.5";
  const inputClass = "w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#0a5c48] focus:border-transparent transition-all outline-none text-gray-900";
  const selectClass = "w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#0a5c48] focus:border-transparent transition-all outline-none text-gray-900 appearance-none";

  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Prevent Background Scroll and Sync Mode
  useEffect(() => {
    if (isOpen) {
      setMode(initialMode);
      setStep(initialStep || 1);
      document.body.style.overflow = 'hidden';
      if (initialMode === 'register' || initialStep === 1) {
        setCountry('');
      }
    } else {
      document.body.style.overflow = '';
      document.documentElement.style.overflow = '';
      // Reset state on close
      setTimeout(() => {
        setStep(1);
        setMode(initialMode);
        setError('');
        setOtp('');
        setCountry('');
        setBusinessLocation('');
        setCompanyName('');
        setCategories([]);
      }, 300);
    }
    return () => {
      document.body.style.overflow = '';
      document.documentElement.style.overflow = '';
    };
  }, [isOpen, initialMode, initialStep]);

  // Pre-fill profile state from session if available (only when NOT in register mode)
  useEffect(() => {
    if (session?.user && isOpen && mode !== 'register') {
      const u = session.user as any;
      if (u.email && !emailOrPhone) setEmailOrPhone(u.email);
      if (u.full_name && !fullName) setFullName(u.full_name);
      const uMobile = u.mobile || u.phone || u.mobile_number || '';
      if (uMobile && !mobileNumber) setMobileNumber(uMobile);
      if (u.country && u.country !== '-- Select Country --' && !country) {
        setCountry(u.country);
      }
      if (u.business_location && !businessLocation) setBusinessLocation(u.business_location);
      if (u.company_name && !companyName) setCompanyName(u.company_name);
      if (u.account_entity_type) {
        setEntityType(String(u.account_entity_type).toUpperCase().includes('COMPANY') ? 'Company/Business' : 'Individual');
      }
      if (u.user_type) {
        const ut = String(u.user_type).toUpperCase();
        setRole(ut === 'SELLER' ? 'Seller' : ut === 'BOTH' ? 'Both' : 'Buyer');
      }
      if (u.category_interested && categories.length === 0) {
        if (Array.isArray(u.category_interested)) {
          setCategories(u.category_interested);
        } else {
          try {
            const parsed = JSON.parse(String(u.category_interested));
            if (Array.isArray(parsed)) {
              setCategories(parsed);
              return;
            }
          } catch {}
          const raw = String(u.category_interested);
          const matched = availableCategories.filter((name: string) => raw.includes(name));
          if (matched.length > 0) {
            setCategories(matched);
          } else {
            const catArray = raw.split(',').map((c: string) => c.trim()).filter(Boolean);
            if (catArray.length > 0) setCategories(catArray);
          }
        }
      }
    }
  }, [session, isOpen, mode]);

  const toggleCategory = (cat: string) => {
    setCategories(prev => {
      if (prev.includes(cat)) return prev.filter(c => c !== cat);
      if (prev.length >= 3) return prev;
      return [...prev, cat];
    });
  };

  const handleGetCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    
    if (mode === 'register') {
      const trimmedName = fullName.trim();
      if (!trimmedName) {
        setError('Full Name is mandatory.');
        setLoading(false);
        return;
      }
      if (trimmedName.length < 2) {
        setError('Full Name must be at least 2 characters.');
        setLoading(false);
        return;
      }

      const trimmedEmail = emailOrPhone.trim();
      if (!trimmedEmail) {
        setError('Email ID is mandatory.');
        setLoading(false);
        return;
      }
      const emailCheck = await verifyEmailWithServer(trimmedEmail);
      if (!emailCheck.valid) {
        setError(emailCheck.message || 'Please enter a valid email address.');
        setLoading(false);
        return;
      }

      const phoneDigits = (mobileNumber || '').replace(/[^0-9]/g, '');
      if (!mobileNumber || phoneDigits.length < 7) {
        setError('Mobile Number is mandatory. Please enter a valid mobile number with country code.');
        setLoading(false);
        return;
      }

      const res = await authService.sendRegistrationOtp({
        full_name: trimmedName,
        email: trimmedEmail.toLowerCase(),
        mobile_number: mobileNumber,
      });

      if (res.success) {
        setLoading(false);
        setStep(2);
      } else {
        let errMsg = res.message || 'Failed to send OTP.';
        if ((res as any).errors) {
          const errList = Object.values((res as any).errors)
            .map(v => Array.isArray(v) ? v.join(' ') : String(v))
            .filter(Boolean);
          if (errList.length > 0) {
            errMsg = errList.join(' ');
          }
        }
        setError(errMsg);
        setLoading(false);
      }
    } else {
      const trimmedLogin = emailOrPhone.trim();
      if (!trimmedLogin) {
        setError('Please enter your Email ID or Mobile Number.');
        setLoading(false);
        return;
      }
      if (trimmedLogin.includes('@')) {
        const loginEmailCheck = validateEmailSyntax(trimmedLogin);
        if (!loginEmailCheck.valid && loginEmailCheck.reason === 'format') {
          setError(loginEmailCheck.message || 'Please enter a valid email address.');
          setLoading(false);
          return;
        }
      }

      const res = await authService.sendLoginOtp(trimmedLogin);

      if (res.success) {
        setLoading(false);
        setStep(2);
      } else {
        setError(res.message || 'Failed to send OTP.');
        setLoading(false);
      }
    }
  };

  const handleVerifyOTP = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    if (mode === 'register') {
      const res = await signIn('credentials', {
        redirect: false,
        email: emailOrPhone,
        otp: otp,
        isRegister: 'true',
        fullName: fullName,
        mobileNumber: mobileNumber,
      });

      if (res?.error) {
        setError('Invalid or expired OTP.');
        setLoading(false);
      } else {
        setLoading(false);
        setCountry(''); // Ensure country is blank so user must actively select it
        setStep(3); // Go to onboarding
      }
    } else {
      const res = await signIn('credentials', {
        redirect: false,
        email: emailOrPhone,
        otp: otp,
      });

      if (res?.error) {
        setError('Invalid OTP or verification failed.');
        setLoading(false);
      } else {
        setLoading(false);
        onSuccess(); // Close modal and proceed for login
      }
    }
  };

  const handleGoogleSignIn = async () => {
    setError('');
    setGoogleLoading(true);
    try {
      const cfgRes = await fetch('/api/auth/google-config');
      const cfg = await cfgRes.json().catch(() => ({}));
      if (!cfg?.configured) {
        setError('Google Sign-In is not configured yet. Please add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET to .env.local.');
        setGoogleLoading(false);
        return;
      }
      const callbackUrl = typeof window !== 'undefined' ? window.location.href : '/';
      await signIn('google', { callbackUrl });
    } catch {
      setError('Unable to start Google Sign-In. Please try again.');
      setGoogleLoading(false);
    }
  };

  const sessionMobile = String((session?.user as any)?.mobile || (session?.user as any)?.phone || '').trim();
  const needsMobileInStep3 = sessionMobile.replace(/[^0-9]/g, '').length < 7;

  const handleCompleteOnboarding = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const effectiveMobile = (mobileNumber || sessionMobile || '').trim();
    if (needsMobileInStep3 && effectiveMobile.replace(/[^0-9]/g, '').length < 7) {
      setError('Mobile Number is mandatory. Please enter a valid mobile number with country code.');
      return;
    }

    // Only non-buyers (Sellers / Both) strictly require company name when registering as a business
    if (role !== 'Buyer' && entityType === 'Company/Business' && !companyName) {
      setError('Company Name is required for seller accounts.');
      return;
    }
    if (!country || !country.trim() || country === '-- Select Country --') {
      setError('Please select your Country.');
      return;
    }
    if (!businessLocation || !businessLocation.trim()) {
      setError('Business Location is required.');
      return;
    }
    if (categories.length < 1) {
      setError('Please select at least 1 category interested (up to 3).');
      return;
    }
    if (categories.length > 3) {
      setError('Please select a maximum of 3 categories.');
      return;
    }
    
    const targetEmail = (emailOrPhone || (session?.user as any)?.email || '').trim();
    if (!targetEmail) {
      setError('Email address is missing. Please sign in again.');
      return;
    }

    setLoading(true);
    const wasAlreadyComplete = isProfileComplete(session?.user);
    const u = (session?.user || {}) as any;
    const effectiveFullName = (fullName || u.full_name || u.name || '').trim();

    const res = await authService.completeProfile({
      email: targetEmail.toLowerCase(),
      full_name: effectiveFullName || undefined,
      mobile_number: effectiveMobile || undefined,
      account_entity_type: entityType === 'Company/Business' ? 'COMPANY' : 'INDIVIDUAL',
      company_name: entityType === 'Company/Business' ? (companyName || undefined) : undefined,
      country: country.trim(),
      business_location: businessLocation.trim(),
      user_type: role.toUpperCase(),
      category_interested: categories,
    });

    if (res.success) {
      const resData = (res.data?.user || res.data?.vendor || res.data?.profile || res.data?.data || res.data || {}) as any;
      const assignedVendorId = resData.vendor_id || resData.vendorId || resData.raw_vendor_id || resData.id || res.data?.vendor_id;
      if (assignedVendorId && typeof window !== 'undefined') {
        localStorage.setItem('vendor_id', String(assignedVendorId));
      }

      const resolvedPhone = (
        effectiveMobile ||
        resData.mobile_number ||
        resData.phone ||
        ''
      ).trim();

      await update({
        vendor_id: assignedVendorId ? String(assignedVendorId) : undefined,
        full_name: effectiveFullName || resData.full_name || undefined,
        name: effectiveFullName || resData.full_name || undefined,
        mobile: resolvedPhone,
        phone: resolvedPhone,
        company_name: entityType === 'Company/Business' ? (companyName || '') : '',
        country: country.trim(),
        business_location: businessLocation.trim(),
        business_type: role.toUpperCase(),
        account_entity_type: entityType === 'Company/Business' ? 'COMPANY' : 'INDIVIDUAL',
        category_interested: categories,
        is_new_user: false,
      });

      if (!wasAlreadyComplete || mode === 'register') {
        trackRegistrationComplete({
          accountRole: role,
          entityType: entityType === 'Company/Business' ? 'company' : 'individual',
          country: country.trim(),
          email: targetEmail.toLowerCase(),
          phoneNumber: resolvedPhone,
        });
      }

      setLoading(false);
      onSuccess();
    } else {
      setError(res.message || 'Failed to complete profile.');
      setLoading(false);
    }
  };

  const switchMode = (newMode: 'login' | 'register') => {
    setMode(newMode);
    setStep(1);
    setError('');
    setOtp('');
    setCountry('');
    setBusinessLocation('');
    setCompanyName('');
    setCategories([]);
  };

  if (!mounted || !isOpen) return null;

  return createPortal(
    <div data-lenis-prevent className="fixed inset-0 z-[9999] flex items-center justify-center p-4 sm:p-6 overflow-y-auto">
      {/* Backdrop */}
      <div
        onClick={onClose}
        className="fixed inset-0 bg-gray-900/40 backdrop-blur-sm transition-opacity"
      />

      {/* Modal Container */}
      <div
        className={`relative w-full ${step === 3 ? 'max-w-2xl overflow-hidden' : 'max-w-md overflow-visible'} bg-white rounded-3xl shadow-2xl z-10 flex flex-col max-h-[90vh]`}
      >
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-5 border-b border-gray-100 bg-white sticky top-0 z-20 rounded-t-3xl">
              <div>
                <h3 className="text-xl font-bold !text-black text-black">
                  {step === 3 ? 'Complete Profile (Mandatory)' : (mode === 'login' ? 'Sign In' : 'Create Account')}
                </h3>
                {step === 3 && (
                  <p className="text-xs text-emerald-700 font-medium mt-0.5">
                    Profile completion is mandatory to activate your account and start listing.
                  </p>
                )}
              </div>
              <button
                onClick={onClose}
                aria-label="Close"
                className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-full transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Content */}
            <div className={`p-6 md:p-8 ${step === 3 ? 'overflow-y-auto' : 'overflow-visible'} flex-1`}>
              {error && (
                <div className="bg-red-50 text-red-600 text-sm font-medium p-3 rounded-xl mb-6 border border-red-100">
                  {error}
                </div>
              )}
                {/* LOGIN / REGISTER STEP 1 */}
                {step === 1 && (
                  <div className="space-y-5">
                    <button
                      type="button"
                      onClick={handleGoogleSignIn}
                      disabled={loading || googleLoading}
                      className="w-full flex items-center justify-center gap-3 py-3.5 px-4 border border-gray-200 rounded-xl bg-white hover:bg-gray-50 text-gray-800 font-semibold text-sm shadow-2xs transition-all cursor-pointer disabled:opacity-60"
                    >
                      {googleLoading ? (
                        <Loader2 className="w-5 h-5 animate-spin text-gray-500" />
                      ) : (
                        <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                          <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z" />
                          <path fill="#34A853" d="M12 24c3.3 0 6.08-1.09 8.1-2.96l-3.88-3.05c-1.1.74-2.51 1.18-4.22 1.18-3.24 0-5.99-2.19-6.97-5.14H1.02v3.14C3.03 21.17 7.21 24 12 24Z" />
                          <path fill="#FBBC05" d="M5.03 14.03A7.22 7.22 0 0 1 4.65 12c0-.7.13-1.39.38-2.03V6.83H1.02A11.99 11.99 0 0 0 0 12c0 1.94.46 3.77 1.02 5.17l4.01-3.14Z" />
                          <path fill="#EA4335" d="M12 4.75c1.8 0 3.41.62 4.68 1.83l3.51-3.51C18.07 1.19 15.3 0 12 0 7.21 0 3.03 2.83 1.02 6.83l4.01 3.14C6.01 7.02 8.76 4.75 12 4.75Z" />
                        </svg>
                      )}
                      <span>{mode === 'register' ? 'Sign up with Google' : 'Continue with Google'}</span>
                    </button>

                    <div className="relative flex items-center">
                      <div className="flex-grow border-t border-gray-200" />
                      <span className="px-3 text-[11px] font-semibold text-gray-400 uppercase tracking-wider">
                        or continue with email
                      </span>
                      <div className="flex-grow border-t border-gray-200" />
                    </div>

                    <form onSubmit={handleGetCode} className="space-y-5">
                    {mode === 'register' && (
                      <div>
                        <label className={labelClass}>
                          Full Name <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="text"
                          required
                          value={fullName}
                          onChange={e => {
                            setFullName(e.target.value);
                            if (error) setError('');
                          }}
                          className={inputClass}
                          placeholder="John Doe"
                        />
                      </div>
                    )}
                    
                    <div>
                      <label className={labelClass}>
                        {mode === 'login' ? (
                          'Email ID / Mobile Number'
                        ) : (
                          <>
                            Email ID <span className="text-red-500">*</span>
                          </>
                        )}
                      </label>
                      <input
                        type={mode === 'register' ? 'email' : 'text'}
                        required
                        value={emailOrPhone}
                        onChange={e => {
                          setEmailOrPhone(e.target.value);
                          if (error) setError('');
                        }}
                        className={inputClass}
                        placeholder="john@example.com"
                      />
                    </div>

                    {mode === 'register' && (
                      <div>
                        <label className={labelClass}>
                          Mobile Number <span className="text-red-500">*</span>
                        </label>
                        <PhoneInput
                          international
                          defaultCountry="US"
                          flags={flags}
                          value={mobileNumber}
                          onChange={val => {
                            setMobileNumber(val);
                            if (error) setError('');
                          }}
                          className="w-full auth-phone-input"
                          required
                        />
                      </div>
                    )}

                    <button type="submit" disabled={loading} className="w-full flex items-center justify-center py-4 px-4 border border-transparent rounded-xl shadow-sm text-base font-semibold text-white bg-[#0a5c48] hover:bg-[#084939] transition-all disabled:opacity-70 mt-4">
                      {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Get Code'}
                    </button>

                      <div className="mt-6 text-center text-sm text-gray-500">
                        {mode === 'login' ? "Don't have an account? " : "Already have an account? "}
                        <button type="button" onClick={() => switchMode(mode === 'login' ? 'register' : 'login')} className="font-bold text-[#0a5c48] hover:text-[#084939]">
                          {mode === 'login' ? 'Sign up' : 'Sign in'}
                        </button>
                      </div>
                    </form>
                  </div>
                )}

                {/* OTP VERIFICATION STEP 2 */}
                {step === 2 && (
                  <form onSubmit={handleVerifyOTP} className="space-y-5">
                    <div className="text-center mb-6">
                      <p className="text-sm text-gray-600 mb-2">We sent a 6-digit code to your {mode === 'login' ? 'email/phone' : 'email'}.</p>
                      <button type="button" onClick={() => setStep(1)} className="text-sm font-semibold text-[#0a5c48]">Change Contact Info</button>
                    </div>

                    <div>
                      <label className={labelClass}>Enter OTP</label>
                      <input type="text" maxLength={6} required value={otp} onChange={e => setOtp(e.target.value)} className={`${inputClass} text-center tracking-[1em] font-bold text-lg`} placeholder="------" />
                    </div>

                    <button type="submit" disabled={loading || otp.length < 6} className="w-full flex items-center justify-center py-4 px-4 border border-transparent rounded-xl shadow-sm text-base font-semibold text-white bg-[#0a5c48] hover:bg-[#084939] transition-all disabled:opacity-70 mt-4 group">
                      {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : (
                        <>
                          {mode === 'login' ? 'Sign In' : 'Create Account'}
                          <ArrowRight className="ml-2 w-5 h-5 group-hover:translate-x-1 transition-transform" />
                        </>
                      )}
                    </button>
                  </form>
                )}

                {/* ONBOARDING STEP 3 */}
                {step === 3 && (
                  <form onSubmit={handleCompleteOnboarding} className="space-y-5">
                    <div className="bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs px-3.5 py-2.5 rounded-xl mb-3 flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-[#0a5c48] shrink-0" />
                      <span><strong>Profile Completion Mandatory:</strong> Please fill in all required details marked with * to complete registration and enable inventory listings.</span>
                    </div>

                    {needsMobileInStep3 && (
                      <div>
                        <label className={labelClass}>
                          Mobile Number <span className="text-red-500">*</span>
                        </label>
                        <PhoneInput
                          international
                          defaultCountry="US"
                          flags={flags}
                          value={mobileNumber}
                          onChange={val => {
                            setMobileNumber(val);
                            if (error) setError('');
                          }}
                          className="w-full auth-phone-input"
                          required
                        />
                      </div>
                    )}
                    
                    <div>
                      <label className={labelClass}>Account Role *</label>
                      <div className="flex bg-gray-100 p-1 rounded-xl mt-2">
                        {['Buyer', 'Seller', 'Both'].map(r => (
                          <button
                            key={r}
                            type="button"
                            onClick={() => {
                              setRole(r);
                              if (r === 'Buyer' && entityType === 'Company/Business' && !companyName) {
                                setEntityType('Individual');
                              }
                            }}
                            className={`flex-1 py-2 text-sm font-semibold rounded-lg transition-all ${role === r ? 'bg-white text-[#0a5c48] shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
                          >
                            {r}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className={labelClass}>Account Entity Type *</label>
                      <div className="flex bg-gray-100 p-1 rounded-xl mt-2">
                        {['Individual', 'Company/Business'].map(type => (
                          <button
                            key={type}
                            type="button"
                            onClick={() => setEntityType(type)}
                            className={`flex-1 py-2 text-sm font-semibold rounded-lg transition-all ${entityType === type ? 'bg-white text-[#0a5c48] shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
                          >
                            {type}
                          </button>
                        ))}
                      </div>
                    </div>

                    <AnimatePresence>
                      {entityType === 'Company/Business' && (
                        <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
                          <div className="pt-1">
                            <label className={labelClass}>
                              Company Name {role === 'Buyer' ? <span className="text-gray-400 font-normal">(Optional for Buyers)</span> : '*'}
                            </label>
                            <input 
                              type="text" 
                              required={role !== 'Buyer'} 
                              value={companyName} 
                              onChange={e => setCompanyName(e.target.value)} 
                              className={inputClass} 
                              placeholder={role === 'Buyer' ? "Acme Corp (optional)" : "Acme Corp"} 
                            />
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>

                    <div>
                      <label className={labelClass}>
                        Country *
                      </label>
                      <div className="relative">
                        <select 
                          required
                          value={country} 
                          onChange={e => {
                            setCountry(e.target.value);
                            if (error) setError('');
                          }} 
                          className={`w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#0a5c48] focus:border-transparent transition-all outline-none ${!country ? 'text-gray-400 font-normal' : 'text-gray-900 font-medium'} appearance-none pr-10 cursor-pointer text-sm`} 
                        >
                          <option value="" className="text-gray-400 font-normal">-- Select Country --</option>
                          {country && country !== '-- Select Country --' && !COUNTRY_LIST.includes(country) && (
                            <option value={country} className="text-gray-900 font-medium">{country}</option>
                          )}
                          {COUNTRY_LIST.map(c => (
                            <option key={c} value={c} className="text-gray-900 font-medium">{c}</option>
                          ))}
                        </select>
                        <ChevronDown className="w-4 h-4 text-gray-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      </div>
                    </div>

                    <div className={`relative ${showLocationSuggestions ? 'z-30' : ''}`} ref={locationSearchRef}>
                      <label className={labelClass}>
                        Business Location *
                      </label>
                      <div className="relative">
                        <input 
                          type="text" 
                          required
                          value={businessLocation} 
                          onChange={handleLocationInputChange}
                          onFocus={() => {
                            if (locationSuggestions.length > 0 || isSearchingLocation) setShowLocationSuggestions(true);
                          }}
                          className={`${inputClass} pl-9 pr-9`} 
                          placeholder={country && country !== '-- Select Country --' ? `Search area, town, or city in ${country}...` : "e.g. Dubai, Jebel Ali Free Zone, Riyadh, Mumbai"} 
                        />
                        <MapPin className="w-4 h-4 text-gray-400 absolute left-3 top-3.5" />
                        {isSearchingLocation ? (
                          <div className="w-4 h-4 border-2 border-[#0a5c48] border-t-transparent rounded-full animate-spin absolute right-3 top-3.5"></div>
                        ) : businessLocation ? (
                          <button
                            type="button"
                            onClick={() => {
                              setBusinessLocation('');
                              setLocationSuggestions([]);
                              setShowLocationSuggestions(false);
                            }}
                            className="text-gray-400 hover:text-gray-600 absolute right-3 top-3 p-0.5"
                            title="Clear location"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        ) : null}
                      </div>

                      {/* Real Location Autocomplete Floating Dropdown */}
                      {showLocationSuggestions && (
                        <div className="absolute z-50 left-0 right-0 mt-1.5 bg-white border border-gray-200 rounded-xl shadow-2xl overflow-hidden max-h-60 overflow-y-auto">
                          <div className="p-2.5 bg-gray-50 border-b border-gray-100 text-[11px] font-semibold text-gray-500 uppercase tracking-wider flex items-center justify-between">
                            <span className="flex items-center gap-1.5">
                              <MapPin className="w-3.5 h-3.5 text-[#0a5c48]" />
                              Location Suggestions
                            </span>
                            {country && country !== '-- Select Country --' && (
                              <span className="text-emerald-700 font-bold bg-emerald-50 px-2 py-0.5 rounded text-[10px]">
                                {country}
                              </span>
                            )}
                          </div>

                          {isSearchingLocation && locationSuggestions.length === 0 ? (
                            <div className="p-4 text-center text-sm text-gray-500 flex items-center justify-center gap-2">
                              <div className="w-4 h-4 border-2 border-[#0a5c48] border-t-transparent rounded-full animate-spin"></div>
                              <span>Searching locations for &quot;{businessLocation}&quot;...</span>
                            </div>
                          ) : locationSuggestions.length > 0 ? (
                            locationSuggestions.map((item, idx) => (
                              <button
                                key={idx}
                                type="button"
                                className="w-full text-left px-3.5 py-2.5 hover:bg-emerald-50/70 border-b border-gray-100 last:border-b-0 flex items-start gap-2.5 transition-colors group cursor-pointer"
                                onMouseDown={(e) => {
                                  e.preventDefault();
                                  handleSelectLocationSuggestion(item);
                                }}
                                onClick={() => handleSelectLocationSuggestion(item)}
                              >
                                <div className="w-6 h-6 rounded-full bg-emerald-100/60 group-hover:bg-[#0a5c48] flex items-center justify-center shrink-0 mt-0.5 transition-colors">
                                  <MapPin className="w-3.5 h-3.5 text-[#0a5c48] group-hover:text-white transition-colors" />
                                </div>
                                <div className="min-w-0 flex-1">
                                  <p className="text-sm font-semibold text-gray-900 group-hover:text-[#0a5c48] truncate">
                                    {item.shortName}
                                  </p>
                                  <p className="text-xs text-gray-500 truncate mt-0.5">
                                    {item.displayName}
                                  </p>
                                </div>
                              </button>
                            ))
                          ) : !isSearchingLocation && businessLocation.trim().length >= 2 ? (
                            <div className="p-3.5 text-center text-xs text-gray-500">
                              No specific place found. You can keep &quot;{businessLocation}&quot; as custom location.
                            </div>
                          ) : null}
                        </div>
                      )}
                    </div>

                    <div>
                      <label className={labelClass}>Categories Interested * (Min 1, Max 3)</label>
                      
                      {/* Selected Pills */}
                      {categories.length > 0 && (
                        <div className="flex flex-wrap gap-2 mb-3 mt-2">
                          {categories.map(cat => (
                            <span key={cat} className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#0a5c48] text-white text-sm font-medium rounded-full shadow-sm">
                              {cat}
                              <button type="button" onClick={() => toggleCategory(cat)} className="hover:bg-[#084939] rounded-full p-0.5 transition-colors">
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </span>
                          ))}
                        </div>
                      )}

                      {/* Search & List */}
                      <div className={`border border-gray-200 rounded-xl bg-white overflow-hidden flex flex-col shadow-sm transition-all ${categories.length === 0 ? 'mt-2' : ''}`}>
                        <div className="p-2 border-b border-gray-100">
                             <div className="relative">
                               <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                               <input 
                                 type="text" 
                                 value={categorySearch}
                                 onChange={(e) => setCategorySearch(e.target.value)}
                                 placeholder="Search categories..." 
                                 className="w-full pl-9 pr-3 py-2.5 bg-gray-50 border-transparent rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#0a5c48]/20 focus:bg-white transition-all text-gray-900"
                               />
                             </div>
                        </div>
                        <div className="p-2 max-h-48 overflow-y-auto bg-gray-50/50">
                          <div className="flex flex-col gap-1">
                            {filteredCategories.length > 0 ? filteredCategories.map(cat => {
                              const isSelected = categories.includes(cat);
                              const isDisabled = !isSelected && categories.length >= 3;
                              if (isSelected) return null; // Don't show in list if already selected at top
                              
                              return (
                                <button
                                  key={cat}
                                  type="button"
                                  disabled={isDisabled}
                                  onClick={() => {
                                    toggleCategory(cat);
                                    setCategorySearch(''); // Clear search on select
                                  }}
                                  className={`flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${
                                      isDisabled
                                        ? 'text-gray-400 cursor-not-allowed opacity-60'
                                        : 'text-gray-700 hover:bg-white hover:shadow-sm hover:text-[#0a5c48]'
                                  }`}
                                >
                                  {cat}
                                  <div className={`w-4 h-4 rounded border flex items-center justify-center transition-colors ${isDisabled ? 'border-gray-200 bg-gray-100' : 'border-gray-300'}`}>
                                  </div>
                                </button>
                              );
                            }) : (
                              <p className="text-center text-sm text-gray-500 py-6">
                                {reduxCategories && reduxCategories.length === 0 ? 'Loading categories...' : 'No categories found'}
                              </p>
                            )}
                          </div>
                        </div>
                      </div>
                      <p className="text-xs text-gray-500 mt-2 text-right">
                        {categories.length}/3 selected
                      </p>
                    </div>

                    <button type="submit" disabled={loading} className="w-full flex items-center justify-center py-4 px-4 border border-transparent rounded-xl shadow-sm text-base font-semibold text-white bg-[#0a5c48] hover:bg-[#084939] transition-all disabled:opacity-70 mt-6 group">
                      {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : (
                        <>
                          <CheckCircle2 className="w-5 h-5 mr-2" /> Complete Profile
                        </>
                      )}
                    </button>
                  </form>
                )}
            </div>
          </div>
        </div>,
        document.body
      );
}

