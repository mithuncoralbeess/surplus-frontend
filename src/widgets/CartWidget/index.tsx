"use client";

import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
  ShoppingBag, Trash2, Plus, Minus, ArrowRight, ShieldCheck,
  Send, CheckCircle2, ChevronRight, Package, AlertCircle,
  Truck, Building2, User, Mail, Phone, Globe, FileText, Check,
  RefreshCw, DollarSign, Download, Printer, Sparkles, MapPin, X, Lock, ChevronDown
} from 'lucide-react';
import { useSession } from 'next-auth/react';
import { useCart, CartItem } from '../../context/CartContext';
import { useCurrency } from '../../context/CurrencyContext';
import { triggerToast } from '../../context/NotificationContext';
import { inquiryService } from '../../services/inquiryService';
import { authService } from '../../services/authService';
import AuthModal from '../../components/AuthModal';
import GoogleReCaptcha, { GoogleReCaptchaRef } from '../../components/GoogleReCaptcha';
import { sanitizeInput } from '../../lib/security/sanitizer';
import { checkClientRateLimit, checkSpamContent, recordClientRateLimit } from '../../lib/security/antiSpam';
import { verifyEmailWithServer } from '../../lib/security/emailValidator';
import { scrollToTop } from '../../lib/scroll';
import { getGlobalCountries, searchRealLocation, RealLocationSuggestion } from '../../services/locationService';



const matchCountry = (locationStr?: string): string | null => {
  if (!locationStr) return null;
  const s = locationStr.toLowerCase();
  
  if (s.includes('emirates') || s.includes('uae') || s.includes('dubai') || s.includes('abu dhabi') || s.includes('sharjah') || s.includes('ajman') || s.includes('al ain') || s.includes('ras al khaimah') || s.includes('fujairah')) {
    return 'United Arab Emirates';
  }
  if (s.includes('saudi') || s.includes('ksa') || s.includes('riyadh') || s.includes('jeddah') || s.includes('dammam') || s.includes('khobar') || s.includes('mecca') || s.includes('medina')) {
    return 'Saudi Arabia';
  }
  if (s.includes('qatar') || s.includes('doha')) {
    return 'Qatar';
  }
  if (s.includes('kuwait')) {
    return 'Kuwait';
  }
  if (s.includes('oman') || s.includes('muscat')) {
    return 'Oman';
  }
  if (s.includes('bahrain') || s.includes('manama')) {
    return 'Bahrain';
  }
  if (s.includes('india') || s.includes('mumbai') || s.includes('delhi') || s.includes('bengaluru') || s.includes('bangalore') || s.includes('chennai') || s.includes('kolkata') || s.includes('hyderabad') || s.includes('pune') || s.includes('ahmedabad') || s.includes('surat')) {
    return 'India';
  }
  if (s.includes('kingdom') || s.includes('uk') || s.includes('britain') || s.includes('london') || s.includes('england') || s.includes('scotland')) {
    return 'United Kingdom';
  }
  if (s.includes('united states') || s.includes('usa') || s.includes('u.s.') || s.includes('america') || s.includes('new york') || s.includes('california') || s.includes('texas')) {
    return 'United States';
  }

  const knownCountries = [
    'United Arab Emirates', 'Saudi Arabia', 'Qatar', 'Kuwait', 'Oman',
    'Bahrain', 'India', 'United Kingdom', 'United States',
  ];
  const found = knownCountries.find(c => c.toLowerCase() === s.trim());
  if (found) return found;

  return null;
};

const extractPortOrCity = (locationStr?: string): string => {
  if (!locationStr) return '';
  const trimmed = locationStr.trim();
  const parts = trimmed.split(',').map(p => p.trim()).filter(Boolean);
  const countryKeywords = ['united arab emirates', 'uae', 'saudi arabia', 'ksa', 'india', 'united kingdom', 'uk', 'united states', 'usa', 'qatar', 'kuwait', 'oman', 'bahrain'];

  if (parts.length > 1) {
    const firstPart = parts[0];
    if (!countryKeywords.includes(firstPart.toLowerCase())) {
      return firstPart;
    }
  }

  const knownCities = [
    'Dubai', 'Jebel Ali', 'Abu Dhabi', 'Sharjah', 'Ajman', 'Ras Al Khaimah', 'Fujairah',
    'Riyadh', 'Jeddah', 'Dammam', 'Khobar', 'Jubail',
    'Doha', 'Hamad Port',
    'Kuwait City', 'Shuwaikh', 'Shuaiba',
    'Muscat', 'Sohar', 'Salalah',
    'Manama', 'Khalifa Bin Salman',
    'Mumbai', 'Nhava Sheva', 'Delhi', 'Chennai', 'Mundra',
    'London', 'Felixstowe', 'Southampton',
    'New York', 'Los Angeles', 'Houston', 'Long Beach'
  ];
  for (const city of knownCities) {
    if (trimmed.toLowerCase().includes(city.toLowerCase())) {
      return city;
    }
  }

  if (!countryKeywords.includes(trimmed.toLowerCase()) && trimmed.length <= 40) {
    return trimmed;
  }

  return '';
};

interface PendingRfqConflict {
  cartItemId: string;
  type: 'product' | 'lot';
  title: string;
  reference: string;
  status: string;
}

const normalizeMatchToken = (val: unknown): string => {
  if (val === null || val === undefined) return '';
  return String(val).trim().toLowerCase();
};

const buildCartItemTokens = (item: CartItem): Set<string> => {
  const tokens = new Set<string>();
  [item.id, item.productId, item.sku].forEach((val) => {
    const t = normalizeMatchToken(val);
    if (t) tokens.add(t);
  });
  return tokens;
};

const matchesExistingRfqItem = (cartItem: CartItem, rfqItem: any): boolean => {
  const isCartLot = cartItem.type === 'lot';
  const rawExType = String(rfqItem?.item_type || rfqItem?.type || '').trim().toLowerCase();
  const hasExLotId = rfqItem?.lot_id !== null && rfqItem?.lot_id !== undefined && String(rfqItem.lot_id).trim() !== ''
    || rfqItem?.lotId !== null && rfqItem?.lotId !== undefined && String(rfqItem.lotId).trim() !== '';
  const isExLot = rawExType === 'lot' || hasExLotId;

  if (isCartLot !== isExLot) return false;

  const cartTokens = buildCartItemTokens(cartItem);
  const exTokens = new Set<string>();
  const idCandidates = isCartLot
    ? [rfqItem?.lot_id, rfqItem?.lotId, rfqItem?.sku, rfqItem?.lot_details?.lot_number, rfqItem?.submitted_id]
    : [rfqItem?.product_id, rfqItem?.productId, rfqItem?.sku, rfqItem?.submitted_id];

  idCandidates.forEach((val) => {
    const t = normalizeMatchToken(val);
    if (t) exTokens.add(t);
  });

  for (const t of cartTokens) {
    if (exTokens.has(t)) return true;
  }

  // Fallback to exact title match only when neither record has SKU/ID tokens
  if (cartTokens.size === 0 || exTokens.size === 0) {
    const cartTitle = normalizeMatchToken(cartItem.title);
    const exTitle = normalizeMatchToken(rfqItem?.title);
    if (cartTitle && exTitle && cartTitle === exTitle) return true;
  }

  return false;
};

const collectPendingConflicts = (
  cartItems: CartItem[],
  userRfqs: any[]
): Record<string, PendingRfqConflict> => {
  const conflicts: Record<string, PendingRfqConflict> = {};
  if (!Array.isArray(userRfqs) || cartItems.length === 0) return conflicts;

  const pendingRfqs = userRfqs.filter(
    (r) => String(r?.status || '').trim().toUpperCase() === 'PENDING'
  );
  if (pendingRfqs.length === 0) return conflicts;

  for (const cartItem of cartItems) {
    for (const rfq of pendingRfqs) {
      const rfqItems = Array.isArray(rfq?.items) ? rfq.items : [];
      if (rfqItems.some((ex: any) => matchesExistingRfqItem(cartItem, ex))) {
        conflicts[cartItem.id] = {
          cartItemId: cartItem.id,
          type: cartItem.type,
          title: cartItem.title,
          reference: String(rfq.reference || `RFQ-${rfq.id || ''}`),
          status: 'PENDING',
        };
        break;
      }
    }
  }
  return conflicts;
};

const formatPendingConflictMessage = (conflicts: PendingRfqConflict[]): string => {
  if (conflicts.length === 0) return '';
  if (conflicts.length === 1) {
    const c = conflicts[0];
    const kind = c.type === 'lot' ? 'wholesale lot' : 'product';
    return `RFQ for ${kind} "${c.title}" is already submitted (Ref: ${c.reference}) and currently Pending Review. You cannot submit it again until the existing RFQ is approved or declined.`;
  }
  const names = conflicts.map((c) => `"${c.title}" (${c.reference})`).join(', ');
  return `RFQs are already submitted and currently Pending Review for: ${names}. Remove those items or wait until they are approved or declined before submitting again.`;
};

export default function CartWidget() {
  const { data: session, status } = useSession();
  const {
    items,
    totalCount,
    totalUnits,
    totalPrice,
    isHydrated,
    updateQuantity,
    updateTargetPrice,
    updateNotes,
    removeFromCart,
    clearCart,
  } = useCart();
  const { formatPrice, currency } = useCurrency();

  // Modal State for unauthenticated users
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);

  // Form State
  const [companyName, setCompanyName] = useState('');
  const [contactPerson, setContactPerson] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [country, setCountry] = useState('');
  const [destinationPort, setDestinationPort] = useState('');
  const [additionalNotes, setAdditionalNotes] = useState('');

  // Anti-spam: Honeypot, timing check, and Google reCAPTCHA v2
  const [honeypot, setHoneypot] = useState('');
  const [mountedAt] = useState(() => Date.now());
  const recaptchaRef = useRef<GoogleReCaptchaRef>(null);
  const [recaptchaToken, setRecaptchaToken] = useState('');
  const [captchaError, setCaptchaError] = useState('');
  const [hasAttemptedSubmit, setHasAttemptedSubmit] = useState(false);
  const [hasRevealedCaptcha, setHasRevealedCaptcha] = useState(false);

  const areRfqFieldsCompleted = Boolean(
    session?.user &&
    contactPerson.trim() &&
    email.trim() &&
    phone.trim() &&
    country.trim()
  );

  useEffect(() => {
    if (areRfqFieldsCompleted && !hasRevealedCaptcha) {
      setHasRevealedCaptcha(true);
    }
  }, [areRfqFieldsCompleted, hasRevealedCaptcha]);

  const showCaptcha = Boolean(session?.user) && (hasRevealedCaptcha || hasAttemptedSubmit);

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

  // Location Autocomplete State
  const [locationSuggestions, setLocationSuggestions] = useState<RealLocationSuggestion[]>([]);
  const [isSearchingLocation, setIsSearchingLocation] = useState(false);
  const [showLocationSuggestions, setShowLocationSuggestions] = useState(false);
  const locationSearchRef = useRef<HTMLDivElement>(null);
  const locationDebounceTimer = useRef<NodeJS.Timeout | null>(null);

  const globalCountries = useMemo(() => getGlobalCountries(), []);

  // Track if user has manually edited any fields so we don't overwrite manual inputs
  const editedFieldsRef = useRef<Set<string>>(new Set());

  // Close location autocomplete dropdown on outside click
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
    editedFieldsRef.current.add('destinationPort');
    setDestinationPort(val);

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
        const results = await searchRealLocation(val, country || undefined);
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
    editedFieldsRef.current.add('destinationPort');
    setDestinationPort(item.displayName);
    if (!country && item.country) {
      editedFieldsRef.current.add('country');
      setCountry(item.country);
    }
    setShowLocationSuggestions(false);
  };

  // Submission State
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [pendingConflicts, setPendingConflicts] = useState<Record<string, PendingRfqConflict>>({});
  const [submittedRfq, setSubmittedRfq] = useState<{
    reference: string;
    itemsCount: number;
    totalUnits: number;
    estimatedValue: number;
  } | null>(null);

  const checkPendingRfqs = async (lookupEmail?: string): Promise<Record<string, PendingRfqConflict>> => {
    const userObj = (session?.user || {}) as any;
    const targetEmail = (lookupEmail || email || userObj.email || '').trim();
    const storedVid = typeof window !== 'undefined' ? (localStorage.getItem('vendor_id') || '') : '';
    const targetVendorId = String(userObj.vendor_id || userObj.id || storedVid || '').trim();

    if ((!targetEmail && !targetVendorId) || items.length === 0) {
      setPendingConflicts({});
      return {};
    }

    try {
      const res = await inquiryService.getUserRfqs(targetEmail || undefined, targetVendorId || undefined);
      if (res?.success && res.data) {
        const rawRfqs = Array.isArray(res.data) ? res.data : (res.data.results || res.data.rfqs || []);
        const detected = collectPendingConflicts(items, rawRfqs);
        setPendingConflicts(detected);
        return detected;
      }
    } catch {
      // Non-blocking pre-check; backend POST also enforces pending RFQ rules
    }
    return {};
  };

  useEffect(() => {
    if (!isHydrated || !session?.user || items.length === 0) {
      setPendingConflicts({});
      return;
    }

    checkPendingRfqs();
    const handleWindowFocus = () => {
      checkPendingRfqs();
    };
    window.addEventListener('focus', handleWindowFocus);
    return () => window.removeEventListener('focus', handleWindowFocus);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isHydrated, session?.user, email, items]);

  const activeConflictsList = useMemo(() => {
    return items
      .map((it) => pendingConflicts[it.id])
      .filter((c): c is PendingRfqConflict => Boolean(c));
  }, [items, pendingConflicts]);

  // Auto-fill Commercial RFQ enquiry form with logged-in user details
  useEffect(() => {
    if (session?.user) {
      const u = session.user as any;

      if (!editedFieldsRef.current.has('companyName')) {
        const comp = u.company_name || u.companyName || u.company || u.business_name || '';
        if (comp) setCompanyName(comp);
      }

      if (!editedFieldsRef.current.has('contactPerson')) {
        const person = u.full_name || u.name || (u.first_name && u.last_name ? `${u.first_name} ${u.last_name}`.trim() : u.first_name) || '';
        if (person) setContactPerson(person);
      }

      if (!editedFieldsRef.current.has('email')) {
        if (u.email) setEmail(u.email);
      }

      if (!editedFieldsRef.current.has('phone')) {
        const ph = u.phone || u.mobile || u.mobile_number || u.phone_number || '';
        if (ph) setPhone(ph);
      }

      // Proactively synchronize with real-time backend profile to fetch full details
      if (u.email) {
        authService.getProfile(u.email).then((res) => {
          if (res?.success && res.data) {
            const vData = res.data;
            if (!editedFieldsRef.current.has('companyName')) {
              const comp = vData.company_name || vData.companyName || vData.business_name || '';
              if (comp) setCompanyName(comp);
            }
            if (!editedFieldsRef.current.has('contactPerson')) {
              const person = vData.full_name || vData.fullName || vData.name || (vData.first_name && vData.last_name ? `${vData.first_name} ${vData.last_name}`.trim() : vData.first_name);
              if (person) setContactPerson(person);
            }
            if (!editedFieldsRef.current.has('phone')) {
              const ph = vData.phone || vData.mobile_number || vData.mobile || vData.phone_number;
              if (ph) setPhone(ph);
            }
          }
        }).catch(() => {});
      }
    }
  }, [session, status]);

  const handleSubmitRfq = async (e: React.FormEvent) => {
    e.preventDefault();
    if (items.length === 0) return;
    setHasAttemptedSubmit(true);
    setCaptchaError('');

    if (!session?.user) {
      setSubmitError('Please log in or register before submitting an RFQ.');
      setIsAuthModalOpen(true);
      return;
    }

    const rateLimitMsg = checkClientRateLimit('sm_rate_limit_rfq', 2 * 60 * 1000);
    if (rateLimitMsg) {
      setSubmitError(rateLimitMsg);
      return;
    }

    if (honeypot.trim().length > 0 || Date.now() - mountedAt < 2000) {
      setIsSubmitting(true);
      setTimeout(() => {
        setIsSubmitting(false);
        setHoneypot('');
        setRecaptchaToken('');
        setCaptchaError('');
        recaptchaRef.current?.reset();
        setSubmittedRfq({
          reference: `RFQ-${new Date().getFullYear()}-000000`,
          itemsCount: items.length,
          totalUnits,
          estimatedValue: totalPrice,
        });
      }, 500);
      return;
    }

    if (!contactPerson.trim() || !email.trim()) {
      setSubmitError('Please fill in your contact person name and email address.');
      return;
    }

    const emailCheck = await verifyEmailWithServer(email.trim());
    if (!emailCheck.valid) {
      setSubmitError(emailCheck.message || 'Please enter a valid email address.');
      return;
    }

    if (!phone.trim()) {
      setSubmitError('Please provide your phone / WhatsApp number with country code.');
      return;
    }

    if (!country.trim()) {
      setSubmitError('Please select a destination country.');
      return;
    }

    const itemNotesCombined = items.map((it) => sanitizeInput(it.notes || '')).join(' ');
    const spamCheck = checkSpamContent(
      `${sanitizeInput(contactPerson)} ${sanitizeInput(companyName)} ${sanitizeInput(additionalNotes)} ${itemNotesCombined}`
    );
    if (spamCheck.isSpam) {
      setSubmitError(spamCheck.userMessage || 'Submission blocked by spam filter.');
      return;
    }

    if (!recaptchaToken) {
      setCaptchaError('Please check the "I\'m not a robot" box');
      return;
    }

    setIsSubmitting(true);
    setSubmitError('');

    try {
      const liveConflicts = await checkPendingRfqs(email.trim());
      const liveConflictList = items
        .map((it) => liveConflicts[it.id])
        .filter((c): c is PendingRfqConflict => Boolean(c));

      if (liveConflictList.length > 0) {
        const conflictMsg = formatPendingConflictMessage(liveConflictList);
        setSubmitError(conflictMsg);
        triggerToast({
          title: 'RFQ Already Submitted',
          message: conflictMsg,
          type: 'warning',
          duration: 7000,
        });
        scrollToTop({ behavior: 'smooth' });
        return;
      }

      const reference = `RFQ-${new Date().getFullYear()}-${Math.floor(100000 + Math.random() * 900000)}`;
      const userObj = (session?.user || {}) as any;

      const res = await inquiryService.submitRfqEnquiry({
        reference,
        vendor_id: userObj.vendor_id || userObj.id || (typeof window !== 'undefined' ? (localStorage.getItem('vendor_id') || undefined) : undefined),
        contact_person: sanitizeInput(contactPerson),
        company_name: sanitizeInput(companyName.trim()),
        email: sanitizeInput(email).toLowerCase(),
        phone: sanitizeInput(phone),
        country: sanitizeInput(country),
        business_location: sanitizeInput(userObj.business_location || userObj.location || destinationPort || ''),
        destination_port: sanitizeInput(destinationPort),
        additional_notes: sanitizeInput(additionalNotes),
        company_website_url: honeypot,
        _formTime: mountedAt,
        recaptchaToken,
        items: items.map(item => ({
          id: item.id,
          productId: item.productId,
          lotId: item.type === 'lot' ? (item.productId || item.id) : undefined,
          type: item.type,
          title: item.title,
          sku: item.sku,
          category: item.category,
          quantity: item.type === 'lot' ? 1 : item.quantity,
          lotUnits: item.lotUnits,
          pallets: item.pallets,
          unitPrice: item.unitPrice,
          targetPrice: item.targetPrice,
          notes: sanitizeInput(item.notes || ''),
        })),
        total_units: totalUnits,
        estimated_value: totalPrice,
        currency,
        user_id: userObj.id || userObj.vendor_id,
        user_type: userObj.user_type,
      });

      if (!res.success && res.status !== 200 && res.status !== 201) {
        setRecaptchaToken('');
        recaptchaRef.current?.reset();
        const serverDuplicates = res.raw?.duplicates || res.data?.duplicates;
        if (res.status === 409 || res.raw?.code === 'DUPLICATE_PENDING_RFQ' || Array.isArray(serverDuplicates)) {
          if (Array.isArray(serverDuplicates) && serverDuplicates.length > 0) {
            const mapped: Record<string, PendingRfqConflict> = {};
            for (const cartItem of items) {
              const dup = serverDuplicates.find((d: any) => matchesExistingRfqItem(cartItem, d));
              if (dup) {
                mapped[cartItem.id] = {
                  cartItemId: cartItem.id,
                  type: cartItem.type,
                  title: cartItem.title,
                  reference: String(dup.reference || 'Pending RFQ'),
                  status: String(dup.status || 'PENDING'),
                };
              }
            }
            if (Object.keys(mapped).length > 0) {
              setPendingConflicts((prev) => ({ ...prev, ...mapped }));
            }
          }
          const dupMsg = res.message || 'An RFQ for this product or lot is already submitted and currently pending review.';
          setSubmitError(dupMsg);
          triggerToast({
            title: 'RFQ Already Submitted',
            message: dupMsg,
            type: 'warning',
            duration: 7000,
          });
          scrollToTop({ behavior: 'smooth' });
          return;
        }
        setSubmitError(res.message || 'Failed to submit quote enquiry. Please review your details and try again.');
        return;
      }

      const assignedReference = res.data?.reference || reference;

      // Persist newly submitted RFQ into local history for immediate client display
      try {
        if (typeof window !== 'undefined') {
          const stored = localStorage.getItem('surplus_rfqs_history');
          const existing = stored ? JSON.parse(stored) : [];
          const newRecord = {
            id: res.data?.id || assignedReference,
            reference: assignedReference,
            created_at: new Date().toISOString(),
            status: 'PENDING',
            contact_person: contactPerson,
            company_name: companyName.trim(),
            email,
            phone,
            country,
            destination_port: destinationPort,
            additional_notes: additionalNotes,
            total_units: totalUnits,
            estimated_value: totalPrice,
            currency,
            items: items.map(item => ({
              id: item.id,
              productId: item.productId,
              type: item.type,
              title: item.title,
              sku: item.sku,
              category: item.category,
              quantity: item.type === 'lot' ? 1 : item.quantity,
              lotUnits: item.lotUnits,
              pallets: item.pallets,
              unitPrice: item.unitPrice,
              targetPrice: item.targetPrice,
              notes: item.notes,
            })),
          };
          localStorage.setItem('surplus_rfqs_history', JSON.stringify([newRecord, ...existing]));
        }
      } catch (localErr) {
        console.warn('[CartWidget] Failed to save RFQ to local history:', localErr);
      }

      recordClientRateLimit('sm_rate_limit_rfq');
      setRecaptchaToken('');
      setCaptchaError('');
      recaptchaRef.current?.reset();

      setSubmittedRfq({
        reference: assignedReference,
        itemsCount: items.length,
        totalUnits,
        estimatedValue: totalPrice,
      });

      // Clear the cart once submitted
      clearCart();
      scrollToTop({ behavior: 'smooth' });
    } catch (err: any) {
      console.error('[CartWidget] Submit error:', err);
      setSubmitError('Failed to submit quote enquiry. Please verify your connection or try again.');
      setRecaptchaToken('');
      recaptchaRef.current?.reset();
      scrollToTop({ behavior: 'smooth' });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isHydrated) {
    return (
      <div className="container mx-auto px-4 py-20 max-w-6xl">
        <div className="h-8 bg-gray-200 rounded-lg w-64 mb-6 animate-pulse" />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-4">
            <div className="h-32 bg-gray-200 rounded-2xl animate-pulse" />
            <div className="h-32 bg-gray-200 rounded-2xl animate-pulse" />
          </div>
          <div className="h-96 bg-gray-200 rounded-2xl animate-pulse" />
        </div>
      </div>
    );
  }

  // Success Confirmation Screen
  if (submittedRfq) {
    return (
      <div className="container mx-auto px-4 py-16 max-w-4xl">
        <div className="bg-white rounded-3xl border border-gray-100 shadow-xl p-8 sm:p-12 text-center animate-fade-in">
          <div className="w-20 h-20 bg-emerald-100 text-[#0f7a61] rounded-full flex items-center justify-center mx-auto mb-6 shadow-xs">
            <CheckCircle2 className="w-10 h-10" />
          </div>

          <span className="bg-[#e6f7ef] text-[#0f7a61] text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider inline-block mb-3">
            Quotation Request Received
          </span>

          <h1 className="!text-2xl sm:!text-[28px] lg:!text-[32px] !font-extrabold !text-black text-black mb-2">
            Official RFQ Submitted Successfully!
          </h1>
          <p className="text-sm text-gray-600 max-w-lg mx-auto mb-6">
            Your quotation request has been distributed to our verification desk and certified vendors. A commercial proforma offer will be delivered to <strong>{email}</strong> within 12 business hours.
          </p>

          <div className="p-6 bg-gray-50/80 rounded-2xl border border-gray-100 max-w-md mx-auto mb-8 text-left space-y-2.5">
            <div className="flex justify-between items-center text-xs">
              <span className="text-gray-500 font-medium">RFQ Reference:</span>
              <span className="font-mono font-bold text-gray-900">{submittedRfq.reference}</span>
            </div>
            <div className="flex justify-between items-center text-xs">
              <span className="text-gray-500 font-medium">Total Items:</span>
              <span className="font-bold text-gray-900">{submittedRfq.itemsCount} listing(s)</span>
            </div>
            <div className="flex justify-between items-center text-xs">
              <span className="text-gray-500 font-medium">Total Quantity:</span>
              <span className="font-bold text-gray-900">{submittedRfq.totalUnits.toLocaleString()} units</span>
            </div>
            <div className="flex justify-between items-center text-xs pt-2 border-t border-gray-200">
              <span className="text-gray-700 font-bold">Estimated Baseline Value:</span>
              <span className="font-extrabold text-[#0f7a61] text-sm">
                {formatPrice(submittedRfq.estimatedValue)}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              onClick={() => window.print()}
              className="px-5 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-bold rounded-full transition-colors inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print RFQ Summary</span>
            </button>
            <Link
              href="/browse"
              className="px-6 py-2.5 bg-[#0f7a61] hover:bg-[#0c6651] text-white text-xs font-bold rounded-full transition-colors inline-flex items-center gap-1.5 shadow-sm"
            >
              <span>Explore More Deals</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // Empty Cart Screen
  if (items.length === 0) {
    return (
      <div className="container mx-auto px-4 py-20 max-w-4xl text-center">
        {/* Breadcrumb */}
        <div className="flex items-center justify-center space-x-2 text-xs text-gray-500 mb-8">
          <Link href="/" className="hover:text-[#0f7a61]">Home</Link>
          <ChevronRight className="w-3 h-3 text-gray-400" />
          <span className="text-gray-900 font-semibold">RFQ Basket</span>
        </div>

        <div className="bg-white rounded-3xl border border-gray-100 shadow-sm p-12 max-w-xl mx-auto">
          <div className="w-20 h-20 rounded-3xl bg-[#e6f7ef] text-[#0f7a61] flex items-center justify-center mx-auto mb-6 shadow-xs">
            <ShoppingBag className="w-10 h-10" />
          </div>
          <h3 className="text-2xl font-black !text-gray-900 text-gray-900 mb-2">Your RFQ Basket is Empty</h3>
          <p className="text-sm text-gray-500 mb-8 max-w-sm mx-auto">
            You haven&apos;t added any surplus items or liquidation lots yet. Browse verified inventory to request competitive wholesale quotes.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/browse"
              className="px-6 py-3 bg-[#0f7a61] hover:bg-[#0c6651] text-white text-xs font-bold rounded-full transition-colors inline-flex items-center gap-2 shadow-sm"
            >
              <span>Browse All Deals</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/browse"
              className="px-6 py-3 bg-gray-100 hover:bg-gray-200 text-gray-800 text-xs font-bold rounded-full transition-colors"
            >
              <span>Explore Wholesale Lots</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-10 max-w-7xl">
      {/* Breadcrumb */}
      <nav className="flex items-center space-x-2 text-xs text-gray-500 mb-6">
        <Link href="/" className="hover:text-[#0f7a61]">Home</Link>
        <ChevronRight className="w-3 h-3 text-gray-400" />
        <Link href="/browse" className="hover:text-[#0f7a61]">Marketplace</Link>
        <ChevronRight className="w-3 h-3 text-gray-400" />
        <span className="text-gray-900 font-bold">RFQ Basket ({items.length})</span>
      </nav>

      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="bg-[#e6f7ef] text-[#0f7a61] text-[11px] font-bold px-2.5 py-0.5 rounded-full uppercase tracking-wider">
              B2B Enquiry Basket
            </span>
            <span className="text-xs text-gray-400">•</span>
            <span className="text-xs font-semibold text-gray-600">
              {totalUnits.toLocaleString()} Total Units
            </span>
          </div>
          <h1 className="!text-2xl sm:!text-[28px] lg:!text-[32px] !font-extrabold !text-gray-900 text-gray-900 tracking-tight">
            Wholesale RFQ Enquiry Basket
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 mt-1 max-w-2xl">
            Review your selected surplus lots, specify counter-offer target prices or special handling notes, and submit a single consolidated RFQ to receive official proforma bids.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={clearCart}
            className="text-xs font-semibold text-gray-400 hover:text-rose-600 transition-colors py-2 px-3 rounded-lg hover:bg-rose-50 cursor-pointer"
          >
            Clear Entire Basket
          </button>
          <Link
            href="/browse"
            className="text-xs font-bold text-[#0f7a61] hover:text-[#0c6651] bg-[#e6f7ef] hover:bg-[#d8f2e7] py-2 px-4 rounded-full transition-colors inline-flex items-center gap-1"
          >
            <span>+ Add More Deals</span>
          </Link>
        </div>
      </div>

      {/* Alert Banner when any basket item already has a PENDING RFQ */}
      {activeConflictsList.length > 0 && (
        <div
          role="alert"
          className="mb-6 p-4 sm:p-5 bg-amber-50 border border-amber-300 rounded-2xl shadow-xs flex flex-col gap-3"
        >
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
            <div className="flex-1 min-w-0">
              <h2 className="text-sm font-extrabold text-amber-950">
                RFQ Already Submitted — Pending Review
              </h2>
              <p className="text-xs text-amber-900 mt-0.5 leading-relaxed">
                {activeConflictsList.length === 1
                  ? 'This item already has an active RFQ awaiting review. You can submit another RFQ for it once the existing request is approved or declined.'
                  : 'These items already have active RFQs awaiting review. Remove them below to submit other items, or wait until their existing RFQs are approved or declined.'}
              </p>
            </div>
          </div>
          <div className="flex flex-col gap-2 pl-8">
            {activeConflictsList.map((conflict) => (
              <div
                key={conflict.cartItemId}
                className="flex flex-wrap items-center justify-between gap-2 bg-white/80 border border-amber-200 rounded-xl px-3 py-2 text-xs"
              >
                <div className="flex flex-wrap items-center gap-2 min-w-0">
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">
                    {conflict.type === 'lot' ? 'Lot' : 'Product'} • Pending
                  </span>
                  <span className="font-bold text-gray-900 truncate">{conflict.title}</span>
                  <span className="text-[11px] font-mono text-amber-800 bg-amber-100/60 px-1.5 py-0.5 rounded">
                    Ref: {conflict.reference}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    removeFromCart(conflict.cartItemId);
                    if (activeConflictsList.length <= 1) setSubmitError('');
                  }}
                  className="text-[11px] font-bold text-rose-600 hover:text-rose-700 hover:bg-rose-50 px-2.5 py-1 rounded-lg transition-colors cursor-pointer"
                >
                  Remove Item
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Line Items List (7 cols on lg, 8 on xl) */}
        <div className="lg:col-span-7 xl:col-span-8 space-y-4">
          <div className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden">
            <div className="p-4 sm:p-5 bg-gray-50/60 border-b border-gray-100 flex items-center justify-between">
              <span className="font-bold text-xs uppercase tracking-wider text-gray-700">
                Selected Products &amp; Wholesale Lots ({items.length})
              </span>
              <span className="text-xs text-gray-500 font-medium">
                Adjust quantities, MOQ &amp; counter-offers below
              </span>
            </div>

            <div className="divide-y divide-gray-100">
              {items.map((item) => {
                const isLot = item.type === 'lot';
                const itemTotal = item.unitPrice * (isLot ? 1 : item.quantity);
                const itemMoq = Math.max(1, Number(item.moq || 1));
                const isAtMoq = item.quantity <= itemMoq;
                const isAtMax = item.estQty ? item.quantity >= item.estQty : false;
                const lotUnitsCount = isLot ? (item.lotUnits || 0) : 0;
                const pendingConflict = pendingConflicts[item.id];

                return (
                  <div
                    key={item.id}
                    className={`p-5 sm:p-6 transition-colors ${
                      pendingConflict
                        ? 'bg-amber-50/40 border-l-4 border-l-amber-500'
                        : 'hover:bg-gray-50/30'
                    }`}
                  >
                    {pendingConflict && (
                      <div className="mb-3 px-3 py-2 bg-amber-100/80 border border-amber-300 rounded-xl flex items-center gap-2 text-xs text-amber-950 font-semibold">
                        <AlertCircle className="w-4 h-4 text-amber-700 shrink-0" />
                        <span>
                          Already Submitted (Ref: <span className="font-mono">{pendingConflict.reference}</span>) • Pending Review — Resubmission available once approved or declined.
                        </span>
                      </div>
                    )}
                    <div className="flex flex-col sm:flex-row gap-4 sm:items-start">
                      {/* Image */}
                      <div className="relative w-20 h-20 sm:w-24 sm:h-24 rounded-2xl overflow-hidden border border-gray-100 shrink-0 bg-gray-50">
                        <Image
                          src={item.image}
                          alt={item.title}
                          fill
                          sizes="96px"
                          className="object-cover"
                        />
                        {isLot && (
                          <span className="absolute top-1.5 left-1.5 bg-slate-900/90 text-white text-[9px] font-bold px-1.5 py-0.5 rounded-md uppercase">
                            Lot
                          </span>
                        )}
                      </div>

                      {/* Content */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2 mb-1.5">
                          <div>
                            <span className="text-[10px] font-bold text-[#0f7a61] uppercase tracking-wider block">
                              {item.category}{isLot ? ' • Wholesale Lot' : ''}
                            </span>
                            <div className="text-sm sm:text-base font-bold text-gray-900 hover:text-[#0f7a61] transition-colors">
                              {item.title}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              removeFromCart(item.id);
                              if (pendingConflict && activeConflictsList.length <= 1) {
                                setSubmitError('');
                              }
                            }}
                            className="text-gray-300 hover:text-rose-500 p-1.5 rounded-lg transition-colors cursor-pointer shrink-0"
                            title="Remove from RFQ basket"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>

                        {/* Metadata row */}
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-gray-500 mb-3">
                          {item.location && (
                            <span className="text-gray-600 font-medium">
                              Location: {item.location}
                            </span>
                          )}
                          {isLot ? (
                            <>
                              {lotUnitsCount > 0 && (
                                <span className="text-gray-700 font-semibold">
                                  Total Units: {lotUnitsCount.toLocaleString('en-US')} units
                                </span>
                              )}
                              {item.pallets && item.pallets > 0 && (
                                <span className="text-gray-700 font-semibold">
                                  Pallets: {item.pallets} {item.pallets === 1 ? 'Pallet' : 'Pallets'}
                                </span>
                              )}
                            </>
                          ) : (
                            <span className="text-gray-600 font-medium">
                              MOQ: {itemMoq} units
                            </span>
                          )}
                        </div>

                        {/* Controls & Subtotal Row */}
                        <div className="pt-3 border-t border-gray-100 flex flex-wrap items-center justify-between gap-4">
                          {/* Quantity Stepper or Lot Batch Pill */}
                          <div className="flex items-center gap-3">
                            {isLot ? (
                              <div className="inline-flex items-center gap-2 bg-[#e6f7ef] text-[#0f7a61] border border-[#0f7a61]/20 px-3.5 py-2 rounded-xl text-xs font-bold">
                                <span>1 Whole Lot</span>
                                {lotUnitsCount > 0 && (
                                  <span className="text-gray-700 font-semibold">
                                    ({lotUnitsCount.toLocaleString('en-US')} units)
                                  </span>
                                )}
                              </div>
                            ) : (
                              <>
                                <span className="text-xs font-bold text-gray-700">Quantity:</span>
                                <div className="flex items-center border border-gray-200 rounded-xl overflow-hidden bg-white shadow-2xs">
                                  <button
                                    type="button"
                                    onClick={() => updateQuantity(item.id, item.quantity - 1)}
                                    disabled={isAtMoq}
                                    className={`p-2 transition-colors ${
                                      isAtMoq
                                        ? 'text-gray-300 bg-gray-50 cursor-not-allowed'
                                        : 'text-gray-700 hover:bg-gray-100 cursor-pointer'
                                    }`}
                                    title={isAtMoq ? `Minimum order is ${itemMoq}` : 'Decrease quantity'}
                                  >
                                    <Minus className="w-3.5 h-3.5" />
                                  </button>
                                  <input
                                    type="number"
                                    min={itemMoq}
                                    max={item.estQty || 999999}
                                    value={item.quantity}
                                    onChange={(e) => updateQuantity(item.id, Number(e.target.value))}
                                    className="w-16 px-1 py-1 text-center font-bold text-xs sm:text-sm text-gray-900 focus:outline-none"
                                  />
                                  <button
                                    type="button"
                                    onClick={() => updateQuantity(item.id, item.quantity + 1)}
                                    disabled={isAtMax}
                                    className={`p-2 transition-colors ${
                                      isAtMax
                                        ? 'text-gray-300 bg-gray-50 cursor-not-allowed'
                                        : 'text-gray-700 hover:bg-gray-100 cursor-pointer'
                                    }`}
                                    title={isAtMax ? `Max available is ${item.estQty}` : 'Increase quantity'}
                                  >
                                    <Plus className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </>
                            )}
                          </div>

                          {/* Price Breakdown */}
                          <div className="text-right">
                            {item.unitPrice > 0 ? (
                              <>
                                <div className="text-[11px] text-gray-500">
                                  {isLot ? 'Lot Price:' : 'Unit:'} <strong className="text-gray-800">{formatPrice(item.unitPrice)}</strong>
                                </div>
                                <div className="text-sm sm:text-base font-extrabold text-[#0f7a61]">
                                  Subtotal: {formatPrice(itemTotal)}
                                </div>
                              </>
                            ) : (
                              <>
                                <div className="text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full inline-block mb-0.5">
                                  Open for Offers
                                </div>
                                <div className="text-xs font-semibold text-gray-500">
                                  Enter your target offer below
                                </div>
                              </>
                            )}
                          </div>
                        </div>

                        {/* Optional Target Counter-Offer & Special Note */}
                        <div className="mt-3 pt-3 border-t border-dashed border-gray-200 grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label className="block text-[11px] font-bold text-gray-600 mb-1">
                              {isLot
                                ? (item.unitPrice > 0 ? 'Your Offer Price for Lot ($ USD)' : 'Your Lot Offer Price ($ USD)')
                                : (item.unitPrice > 0 ? 'Your Target Price / Unit ($ USD)' : 'Your Offer Price ($ USD)')}
                            </label>
                            <input
                              type="number"
                              step="any"
                              placeholder={item.unitPrice > 0 ? `List: $${item.unitPrice}` : 'Enter your offer amount ($ USD)'}
                              value={item.targetPrice || ''}
                              onChange={(e) => updateTargetPrice(item.id, e.target.value ? Number(e.target.value) : undefined)}
                              className="w-full px-3 py-1.5 bg-gray-50 border border-gray-200 rounded-lg text-xs font-semibold text-gray-900 focus:bg-white focus:border-[#0f7a61]"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-bold text-gray-600 mb-1">
                              Specific Item Notes (Packaging, Inspection, etc.)
                            </label>
                            <input
                              type="text"
                              placeholder="e.g. Export palletizing required"
                              value={item.notes || ''}
                              onChange={(e) => updateNotes(item.id, e.target.value)}
                              className="w-full px-3 py-1.5 bg-gray-50 border border-gray-200 rounded-lg text-xs font-medium text-gray-900 focus:bg-white focus:border-[#0f7a61]"
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Assurance info */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-4 bg-white rounded-2xl border border-gray-100 shadow-2xs flex items-center gap-3">
              <ShieldCheck className="w-5 h-5 text-[#0f7a61] shrink-0" />
              <div>
                <div className="text-xs font-bold text-gray-900">Verified Vendors</div>
                <p className="text-[11px] text-gray-500">Stock authenticated &amp; manifests checked</p>
              </div>
            </div>
            <div className="p-4 bg-white rounded-2xl border border-gray-100 shadow-2xs flex items-center gap-3">
              <DollarSign className="w-5 h-5 text-[#0f7a61] shrink-0" />
              <div>
                <div className="text-xs font-bold text-gray-900">Secure Payments</div>
                <p className="text-[11px] text-gray-500">Protected B2B transaction processing</p>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Quotation Summary & RFQ Form (5 cols on lg, 4 on xl) */}
        <div className="lg:col-span-5 xl:col-span-4 space-y-6">
          {/* Summary Card */}
          <div className="bg-white rounded-3xl border border-gray-100 shadow-sm p-6 space-y-4">
            <div className="font-extrabold text-base text-gray-900 pb-3 border-b border-gray-100">
              Quotation Summary
            </div>

            <div className="space-y-2 text-xs">
              <div className="flex justify-between text-gray-600">
                <span>Selected Line Items:</span>
                <span className="font-bold text-gray-900">{items.length}</span>
              </div>
              <div className="flex justify-between text-gray-600">
                <span>Total Quantity:</span>
                <span className="font-bold text-gray-900">{totalUnits.toLocaleString()} units</span>
              </div>
              <div className="flex justify-between text-gray-600">
                <span>Freight &amp; Port Handling:</span>
                <span className="font-semibold text-emerald-700">Calculated upon destination</span>
              </div>
              <div className="flex justify-between text-gray-600">
                <span>Volume Discount Applied:</span>
                <span className="font-semibold text-emerald-700">Tiered Wholesale Rate</span>
              </div>
              <div className="pt-3 border-t border-gray-200 flex justify-between items-baseline">
                <span className="font-bold text-sm text-gray-900">Est. Total Baseline:</span>
                <span className="font-black text-xl text-[#0f7a61]">
                  {formatPrice(totalPrice)}
                </span>
              </div>
            </div>
          </div>

            {/* Submission Form */}
          <div className="bg-white rounded-3xl border border-gray-100 shadow-sm p-6">
            <div className="flex items-center gap-2 mb-4 pb-3 border-b border-gray-100">
              <div className="w-7 h-7 rounded-lg bg-[#e6f7ef] text-[#0f7a61] flex items-center justify-center">
                <Send className="w-3.5 h-3.5" />
              </div>
              <div>
                <div className="font-bold text-sm text-gray-900">Commercial RFQ Enquiry</div>
                <p className="text-[11px] text-gray-500">Submit to receive official proforma bid</p>
              </div>
            </div>

            {session?.user ? (
              <div className="flex items-center justify-between p-3 mb-4 bg-emerald-50/80 border border-emerald-200/70 rounded-2xl text-xs">
                <div className="flex items-center gap-2 text-emerald-800">
                  <CheckCircle2 className="w-4 h-4 text-[#0f7a61] shrink-0" />
                  <span className="text-[11px] leading-tight font-medium">
                    Auto-filled from your profile (<strong className="font-semibold text-[#0f7a61]">{session.user.name || session.user.email}</strong>)
                  </span>
                </div>
                <span className="text-[10px] text-emerald-700 bg-emerald-100/80 px-2 py-0.5 rounded-full font-bold shrink-0">
                  Logged In
                </span>
              </div>
            ) : status !== 'loading' ? (
              <div className="flex items-center justify-between p-3.5 mb-4 bg-amber-50 border border-amber-200/80 rounded-2xl text-xs">
                <div className="flex items-center gap-2.5 text-amber-900">
                  <div className="w-7 h-7 rounded-lg bg-amber-100 flex items-center justify-center shrink-0">
                    <Lock className="w-4 h-4 text-amber-700" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-amber-900 leading-tight">Login Required to Submit RFQ</p>
                    <p className="text-[11px] text-amber-700 leading-tight mt-0.5">Please sign in or register to send your RFQ enquiry.</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsAuthModalOpen(true)}
                  className="text-xs font-bold text-white bg-[#0f7a61] hover:bg-[#0c6651] px-3.5 py-1.5 rounded-xl cursor-pointer shrink-0 transition-colors shadow-xs"
                >
                  Sign In
                </button>
              </div>
            ) : null}

            {submitError && (
              <div className="p-3 mb-4 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{submitError}</span>
              </div>
            )}

            <form onSubmit={handleSubmitRfq} className="space-y-3.5">
              {/* Invisible Honeypot Trap */}
              <div
                className="opacity-0 absolute -z-50 pointer-events-none h-0 w-0 overflow-hidden"
                tabIndex={-1}
                aria-hidden="true"
                style={{ position: 'absolute', left: '-9999px', top: '-9999px' }}
              >
                <label htmlFor="rfq_company_website_url">Leave this field blank</label>
                <input
                  type="text"
                  id="rfq_company_website_url"
                  name="company_website_url"
                  value={honeypot}
                  onChange={(e) => setHoneypot(e.target.value)}
                  tabIndex={-1}
                  autoComplete="off"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Company / Organization Name <span className="text-gray-400 font-normal">(Optional for Buyers)</span>
                </label>
                <div className="relative">
                  <Building2 className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
                  <input
                    type="text"
                    placeholder="e.g. Al-Mansoor Trading LLC (optional)"
                    value={companyName}
                    onChange={(e) => {
                      editedFieldsRef.current.add('companyName');
                      setCompanyName(e.target.value);
                    }}
                    className="w-full pl-9 pr-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-semibold text-gray-900 focus:bg-white focus:border-[#0f7a61]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Contact Person *
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
                  <input
                    type="text"
                    required
                    placeholder="e.g. Tariq Al-Sayed"
                    value={contactPerson}
                    onChange={(e) => {
                      editedFieldsRef.current.add('contactPerson');
                      setContactPerson(e.target.value);
                    }}
                    className="w-full pl-9 pr-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-semibold text-gray-900 focus:bg-white focus:border-[#0f7a61]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Email *
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
                  <input
                    type="email"
                    required
                    placeholder="buyer@company.com"
                    value={email}
                    onChange={(e) => {
                      editedFieldsRef.current.add('email');
                      setEmail(e.target.value);
                    }}
                    className="w-full pl-9 pr-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-semibold text-gray-900 focus:bg-white focus:border-[#0f7a61]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Phone / WhatsApp (with Country Code) *
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
                  <input
                    type="tel"
                    required
                    placeholder="+971 50 123 4567"
                    value={phone}
                    onChange={(e) => {
                      editedFieldsRef.current.add('phone');
                      setPhone(e.target.value);
                    }}
                    className="w-full pl-9 pr-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-semibold text-gray-900 focus:bg-white focus:border-[#0f7a61]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    Destination Country *
                  </label>
                  <div className="relative">
                    <select
                      required
                      value={country}
                      onChange={(e) => {
                        editedFieldsRef.current.add('country');
                        setCountry(e.target.value);
                      }}
                      className={`w-full px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-semibold focus:bg-white focus:border-[#0f7a61] outline-none appearance-none pr-8 cursor-pointer ${
                        !country ? 'text-gray-400 font-normal' : 'text-gray-900'
                      }`}
                    >
                      <option value="" className="text-gray-400 font-normal">Select Destination Country</option>
                      {country && !globalCountries.some(c => c.value === country || c.label === country) && (
                        <option value={country} className="text-gray-900 font-semibold">{country}</option>
                      )}
                      {globalCountries.map((c) => (
                        <option key={c.value} value={c.value} className="text-gray-900 font-semibold">
                          {c.label}
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="w-3.5 h-3.5 text-gray-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  </div>
                </div>

                <div className={`relative ${showLocationSuggestions ? 'z-30' : ''}`} ref={locationSearchRef}>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    Location
                  </label>
                  <div className="relative">
                    <MapPin className="w-4 h-4 text-gray-400 absolute left-3 top-3 pointer-events-none" />
                    <input
                      type="text"
                      placeholder={country ? `Search location in ${country}...` : "e.g. Dubai, Jebel Ali, London..."}
                      value={destinationPort}
                      onChange={handleLocationInputChange}
                      onFocus={() => {
                        if (locationSuggestions.length > 0 || isSearchingLocation) {
                          setShowLocationSuggestions(true);
                        }
                      }}
                      className="w-full pl-9 pr-8 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-semibold text-gray-900 focus:bg-white focus:border-[#0f7a61] outline-none"
                    />
                    {isSearchingLocation ? (
                      <div className="w-3.5 h-3.5 border-2 border-[#0f7a61] border-t-transparent rounded-full animate-spin absolute right-3 top-3"></div>
                    ) : destinationPort ? (
                      <button
                        type="button"
                        onClick={() => {
                          editedFieldsRef.current.add('destinationPort');
                          setDestinationPort('');
                          setLocationSuggestions([]);
                          setShowLocationSuggestions(false);
                        }}
                        className="text-gray-400 hover:text-gray-600 absolute right-2.5 top-2.5 p-0.5 cursor-pointer"
                        title="Clear location"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    ) : null}
                  </div>

                  {/* Real Location Autocomplete Floating Dropdown */}
                  {showLocationSuggestions && (
                    <div className="absolute z-50 left-0 right-0 mt-1 bg-white border border-gray-200 rounded-xl shadow-xl overflow-hidden max-h-56 overflow-y-auto">
                      <div className="px-3 py-1.5 bg-gray-50 border-b border-gray-100 text-[10px] font-bold text-gray-500 uppercase tracking-wider flex items-center justify-between">
                        <span className="flex items-center gap-1">
                          <MapPin className="w-3 h-3 text-[#0f7a61]" />
                          Location Suggestions
                        </span>
                        {country && (
                          <span className="text-emerald-700 font-bold bg-emerald-50 px-1.5 py-0.5 rounded text-[9px] truncate max-w-[120px]">
                            {country}
                          </span>
                        )}
                      </div>

                      {isSearchingLocation && locationSuggestions.length === 0 ? (
                        <div className="p-3 text-center text-xs text-gray-500 flex items-center justify-center gap-2">
                          <div className="w-3.5 h-3.5 border-2 border-[#0f7a61] border-t-transparent rounded-full animate-spin"></div>
                          <span>Searching locations...</span>
                        </div>
                      ) : locationSuggestions.length > 0 ? (
                        locationSuggestions.map((item, idx) => (
                          <button
                            key={idx}
                            type="button"
                            className="w-full text-left px-3 py-2 hover:bg-emerald-50/70 border-b border-gray-50 last:border-b-0 flex items-start gap-2 transition-colors cursor-pointer group"
                            onMouseDown={(e) => {
                              e.preventDefault();
                              handleSelectLocationSuggestion(item);
                            }}
                            onClick={() => handleSelectLocationSuggestion(item)}
                          >
                            <div className="w-5 h-5 rounded-full bg-emerald-100/70 group-hover:bg-[#0f7a61] flex items-center justify-center shrink-0 mt-0.5 transition-colors">
                              <MapPin className="w-3 h-3 text-[#0f7a61] group-hover:text-white transition-colors" />
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="text-xs font-semibold text-gray-900 group-hover:text-[#0f7a61] truncate">
                                {item.shortName}
                              </p>
                              <p className="text-[10px] text-gray-500 truncate mt-0.5">
                                {item.displayName}
                              </p>
                            </div>
                          </button>
                        ))
                      ) : !isSearchingLocation && destinationPort.trim().length >= 2 ? (
                        <div className="p-3 text-center text-[11px] text-gray-500">
                          No matches found. You can keep &quot;{destinationPort}&quot; as custom location.
                        </div>
                      ) : null}
                    </div>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  General Instructions &amp; Requirements
                </label>
                <textarea
                  rows={2}
                  placeholder="Mention target delivery timeframe, certificate needs, or specific terms..."
                  value={additionalNotes}
                  onChange={(e) => setAdditionalNotes(e.target.value)}
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs font-medium text-gray-900 focus:bg-white focus:border-[#0f7a61]"
                />
              </div>

              {showCaptcha && (
                <div className="bg-slate-50 border border-slate-200/90 rounded-2xl p-3.5 transition-all duration-300 ease-out animate-fade-in">
                  <div className="flex items-center gap-1.5 mb-2">
                    <ShieldCheck className="w-4 h-4 text-[#0f7a61]" />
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
                    <p className="text-red-500 text-xs mt-1.5 font-medium">{captchaError}</p>
                  )}
                </div>
              )}

              {!session?.user ? (
                <button
                  type="button"
                  onClick={() => setIsAuthModalOpen(true)}
                  className="w-full py-3.5 bg-[#0f7a61] hover:bg-[#0c6651] text-white rounded-full font-bold text-xs uppercase tracking-wider transition-all shadow-sm hover:shadow-md flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Lock className="w-4 h-4" />
                  <span>Log In to Submit RFQ</span>
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full py-3.5 bg-[#0f7a61] hover:bg-[#0c6651] text-white rounded-full font-bold text-xs uppercase tracking-wider transition-all shadow-sm hover:shadow-md flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  {isSubmitting ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      <span>Submitting RFQ...</span>
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4" />
                      <span>Submit Consolidated RFQ</span>
                    </>
                  )}
                </button>
              )}

              <p className="text-[10px] text-gray-400 text-center leading-tight">
                By submitting, your enquiry is transmitted under Surplus Marketplace B2B Buyer Terms. Quotes are binding once accepted.
              </p>
            </form>
          </div>
        </div>
      </div>

      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        onSuccess={() => setIsAuthModalOpen(false)}
      />
    </div>
  );
}
