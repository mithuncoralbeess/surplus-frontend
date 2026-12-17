"use client";

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useSession } from 'next-auth/react';
import { X, UploadCloud, FileSpreadsheet, ChevronRight, Check, ArrowLeft, Download, Tag, Plus, Percent, Trash2, Edit2, User, CheckCircle2, Image as ImageIcon, Film, DollarSign, Info, ShieldCheck, Eye, Sparkles, ExternalLink, MapPin, PlayCircle } from 'lucide-react';
import { z } from 'zod';
import { validateManifestUpload } from '../../lib/security/fileUploadValidator';
import { sanitizeInput } from '../../lib/security/sanitizer';
import { authService } from '../../services/authService';
import AuthModal from '../AuthModal';
import { isProfileComplete } from '../../lib/profileUtils';
import { trackListingSubmitted } from '../../lib/analytics';
import { validateEmailSyntax } from '../../lib/security/emailValidator';

/**
 * Comprehensive Cyber Attack Protection Filter for Zod Schemas
 * Prevents: XSS, Script Injections, SQL Injection, Path Traversal, Command Execution & Data Payload Overflow
 */
const cyberAttackFilter = (val: string) => {
  if (!val || typeof val !== 'string') return true;
  
  // 1. XSS / HTML Tag Injection
  const hasXSS = /<[^>]*>/g.test(val) || 
                 /javascript\s*:/gi.test(val) || 
                 /on\w+\s*=/gi.test(val) || 
                 /data\s*:\s*text\/html/gi.test(val) ||
                 /<script[^>]*>[\s\S]*?<\/script>/gi.test(val) ||
                 /<iframe[^>]*>/gi.test(val);
  if (hasXSS) return false;

  // 2. SQL Injection Patterns
  const hasSQLi = /(\b(SELECT|INSERT|UPDATE|DELETE|DROP|ALTER|UNION|EXEC|TRUNCATE|GRANT|REVOKE)\b|\-\-|;|\/\*)/gi.test(val);
  if (hasSQLi) return false;

  // 3. Path Traversal & System Files
  const hasPathTraversal = /(\.\.[\/\\]|\/etc\/passwd|c:\\windows|system32)/gi.test(val);
  if (hasPathTraversal) return false;

  // 4. Command Injection & Malicious Payloads
  const hasCmdInjection = /(\b(cmd\.exe|powershell|\/bin\/sh|\/bin\/bash|eval\(|exec\()\b)/gi.test(val);
  if (hasCmdInjection) return false;

  return true;
};

const step1Schema = z.object({
  manifestFile: z.any()
    .refine(val => val !== null && val !== undefined, "Please upload a manifest file to continue")
    .refine(file => {
      if (!file) return false;
      const res = validateManifestUpload(file);
      return res.valid;
    }, { message: "Security Violation: Invalid or unsafe file format. Only safe .XLSX and .CSV files are permitted." })
});

const step2Schema = z.object({
  fullName: z.string()
    .min(1, "Full Name is required")
    .max(100, "Full Name cannot exceed 100 characters")
    .refine(cyberAttackFilter, "Security Violation: HTML tags, scripts, SQL injection, or malicious payloads detected"),
  email: z.string()
    .min(1, "Valid email is required")
    .max(254, "Email address cannot exceed 254 characters")
    .superRefine((val, ctx) => {
      const check = validateEmailSyntax(val);
      if (!check.valid) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: check.message || "Valid email address is required",
        });
      }
    })
    .refine(cyberAttackFilter, "Security Violation: Invalid or malicious email string detected"),
  mobile: z.string()
    .min(1, "Mobile Number is required")
    .max(25, "Mobile Number cannot exceed 25 characters")
    .refine(cyberAttackFilter, "Security Violation: Invalid characters in mobile number"),
  inventoryCountry: z.string()
    .min(1, "Inventory Country is required")
    .max(100, "Inventory Country cannot exceed 100 characters")
    .refine(cyberAttackFilter, "Security Violation: Malicious payload detected in country"),
  location: z.string()
    .min(1, "Inventory Location is required")
    .max(250, "Inventory Location cannot exceed 250 characters")
    .refine(cyberAttackFilter, "Security Violation: HTML, script tags or SQL injection detected"),
  inventoryCity: z.string().optional(),
});

const step3Schema = z.object({
  title: z.string()
    .min(1, "Listing Title is required")
    .max(200, "Listing Title cannot exceed 200 characters")
    .refine(cyberAttackFilter, "Security Violation: HTML, scripts, or SQL injection payload detected in title"),
  description: z.string()
    .min(1, "Lot Description & Notes are required")
    .max(3000, "Lot Description cannot exceed 3000 characters")
    .refine(val => !/<script[^>]*>[\s\S]*?<\/script>/gi.test(val) && !/on\w+\s*=/gi.test(val) && !/javascript\s*:/gi.test(val) && !/<iframe[^>]*>/gi.test(val), "Security Violation: Script execution payloads, inline handlers, and iframe tags are strictly prohibited"),
  inventoryCountry: z.string()
    .min(1, "Inventory Country is required")
    .max(100, "Inventory Country cannot exceed 100 characters")
    .refine(cyberAttackFilter, "Security Violation: Malicious payload detected in country"),
  location: z.string()
    .min(1, "Inventory Location is required")
    .max(250, "Inventory Location cannot exceed 250 characters")
    .refine(cyberAttackFilter, "Security Violation: Malicious payload or HTML tags detected in location"),
  inventoryCity: z.string().optional(),
  category: z.string().optional(),
  condition: z.string()
    .min(1, "Condition is required")
    .refine(cyberAttackFilter, "Security Violation: Invalid condition parameter"),
  sourceType: z.string()
    .min(1, "Source Type is required")
    .refine(cyberAttackFilter, "Security Violation: Invalid source type parameter"),
  loadType: z.string()
    .min(1, "Load Type is required")
    .refine(cyberAttackFilter, "Security Violation: Invalid load type parameter"),
  shippingSize: z.string()
    .min(1, "Shipping Size is required")
    .refine(cyberAttackFilter, "Security Violation: Invalid shipping size parameter"),
  lotSize: z.string()
    .min(1, "Lot Size is required")
    .max(100, "Lot Size cannot exceed 100 characters")
    .refine(cyberAttackFilter, "Security Violation: Malicious string detected in Lot Size"),
  palletCount: z.coerce.number()
    .min(1, "Pallet Count must be at least 1")
    .max(10000, "Security Violation: Pallet Count exceeds maximum limit"),
  unitType: z.string()
    .min(1, "Primary Unit Type is required")
    .refine(cyberAttackFilter, "Security Violation: Invalid unit type parameter"),
  distinctSkus: z.string()
    .min(1, "Number of Distinct SKUs is required")
    .refine(val => {
      const num = Number(val.replace(/,/g, ''));
      return !isNaN(num) && num > 0 && num <= 1000000;
    }, "Distinct SKUs must be a positive number up to 1,000,000"),
  manualUnits: z.string()
    .min(1, "Total Units / Quantity is required")
    .refine(val => {
      const num = Number(val.replace(/,/g, ''));
      return !isNaN(num) && num > 0 && num <= 100000000;
    }, "Total Units must be a positive number up to 100,000,000"),
  keyBrands: z.string()
    .min(1, "Key Brands Included is required")
    .max(300, "Key Brands cannot exceed 300 characters")
    .refine(cyberAttackFilter, "Security Violation: HTML, scripts, or SQL injection payload detected in Key Brands"),
  askPrice: z.string().optional(),
  openForOffers: z.boolean().optional(),
  saleMethod: z.string().optional(),
  mediaFiles: z.array(z.any())
    .min(1, "At least 1 product or warehouse image/video is required")
    .max(20, "Maximum 20 media files allowed per listing")
    .refine(files => {
      return files.every(file => {
        if (!file || typeof file.size !== 'number') return false;
        if (file.size > 50 * 1024 * 1024) return false;
        const isImage = file.type ? file.type.startsWith('image/') : false;
        const isVideo = file.type ? file.type.startsWith('video/') : false;
        return isImage || isVideo;
      });
    }, "Security Violation: Media files must be valid images or videos under 50MB per file"),
  msrp: z.string()
    .min(1, "Total Est. Retail Value (MSRP) is required")
    .refine(val => {
      const num = parseFloat(val);
      return !isNaN(num) && num > 0 && num <= 1000000000;
    }, "Total Est. Retail Value must be a valid positive amount below 1,000,000,000"),
  totalRetail: z.number().optional(),
}).refine(data => {
  if (data.openForOffers) return true;
  return Boolean(data.saleMethod && data.saleMethod.trim().length > 0);
}, {
  message: "Sale Method is required",
  path: ["saleMethod"]
}).refine(data => {
  if (data.openForOffers) return true;
  if (!data.askPrice || data.askPrice.trim() === '') return false;
  const num = parseFloat(data.askPrice);
  return !isNaN(num) && num > 0 && num <= 1000000000;
}, {
  message: "Liquidation Price (Surplus Payout) is required and must be a valid positive amount below 1,000,000,000",
  path: ["askPrice"]
}).refine(data => {
  if (data.openForOffers) return true;
  const ask = parseFloat(data.askPrice || '0');
  const retail = parseFloat(data.msrp || String(data.totalRetail || 0));
  if (isNaN(ask) || isNaN(retail) || retail <= 0) return true;
  return ask < retail;
}, {
  message: "Liquidation Price must be strictly below the Total Est. Retail Value (MSRP)",
  path: ["askPrice"]
}).refine(data => {
  if (data.openForOffers) return true;
  const ask = parseFloat(data.askPrice || '0');
  const retail = parseFloat(data.msrp || String(data.totalRetail || 0));
  if (isNaN(ask) || isNaN(retail) || retail <= 0) return true;
  const discountPercent = ((retail - ask) / retail) * 100;
  return discountPercent >= 59.999;
}, {
  message: "Liquidation Price must have at least a 60% discount off Total Est. Retail Value (MSRP)",
  path: ["askPrice"]
});

import Select from 'react-select';
import { getGlobalCountries, searchRealLocation, RealLocationSuggestion, LocationOption } from '../../services/locationService';

const CATEGORY_OPTIONS = [
  'Electricals',
  'Electronics',
  'Apparel',
  'Industrial Hardware',
  'Automotive & Spare Parts',
  'Home & Living',
  'Tools & Machinery',
  'Medical & Health',
  'General Surplus',
  'Other'
];

const categorySelectOptions = CATEGORY_OPTIONS.map(c => ({ value: c, label: c }));

const conditionOptions = [
  { value: 'New', label: 'New' },
  { value: 'Like New', label: 'Like New' },
  { value: 'Returns', label: 'Returns' },
  { value: 'Used', label: 'Used' },
  { value: 'Salvage', label: 'Salvage' },
  { value: 'Mixed', label: 'Mixed' }
];

const sourceTypeOptions = [
  { value: 'Overstock', label: 'Overstock' },
  { value: 'Customer Returns', label: 'Customer Returns' },
  { value: 'Liquidation', label: 'Liquidation' },
  { value: 'Closeout', label: 'Closeout' },
  { value: 'Surplus', label: 'Surplus' },
  { value: 'Other', label: 'Other' }
];

const stockAgeOptions = [
  { value: 'Current / < 6 Months', label: 'Current / < 6 Months' },
  { value: '6 - 12 Months', label: '6 - 12 Months' },
  { value: '1 - 2 Years', label: '1 - 2 Years' },
  { value: 'Over 2 Years', label: 'Over 2 Years' },
  { value: 'Mixed Ages', label: 'Mixed Ages' }
];

const unitTypeOptions = [
  { value: 'Pieces / Units', label: 'Pieces / Units' },
  { value: 'Pairs', label: 'Pairs' },
  { value: 'Kilograms (kg)', label: 'Kilograms (kg)' },
  { value: 'Pounds (lbs)', label: 'Pounds (lbs)' },
  { value: 'Mixed Types', label: 'Mixed Types' }
];

const loadTypeOptions = [
  { value: 'Pallet', label: 'Pallet' },
  { value: 'LTL', label: 'LTL' },
  { value: 'Truckload', label: 'Truckload' },
  { value: 'Container', label: 'Container' },
  { value: 'Other', label: 'Other' }
];

const shippingSizeOptions = [
  { value: 'Small Parcel / Box', label: 'Small Parcel / Box' },
  { value: 'Single Pallet', label: 'Single Pallet' },
  { value: 'Multi-Pallet / LTL', label: 'Multi-Pallet / LTL' },
  { value: 'Full Truckload (FTL)', label: 'Full Truckload (FTL)' },
  { value: '20ft / 40ft Container', label: '20ft / 40ft Container' }
];

const shippingTermsOptions = [
  { value: 'Buyer Arranges Freight', label: 'Buyer Arranges Freight' },
  { value: 'Seller Arranges Freight', label: 'Seller Arranges Freight' },
  { value: 'Free Shipping', label: 'Free Shipping' }
];

const saleMethodOptions = [
  { value: 'offer', label: 'Negotiable' },
  { value: 'fixed', label: 'Fixed Price' }
];

const currencyOptions = [
  { value: 'USD - US Dollar', label: 'USD - US Dollar' },
  { value: 'AED - UAE Dirham', label: 'AED - UAE Dirham' },
  { value: 'SAR - Saudi Riyal', label: 'SAR - Saudi Riyal' },
  { value: 'EUR - Euro', label: 'EUR - Euro' },
  { value: 'GBP - British Pound', label: 'GBP - British Pound' }
];

const excludedCountriesOptions = [
  { value: 'None (Worldwide)', label: 'None (Worldwide)' },
  { value: 'Russia', label: 'Russia' },
  { value: 'Iran', label: 'Iran' },
  { value: 'North Korea', label: 'North Korea' },
  { value: 'Syria', label: 'Syria' },
  { value: 'Cuba', label: 'Cuba' }
];

const customSelectStyles = {
  control: (provided: any, state: any) => ({
    ...provided,
    borderRadius: '0.5rem',
    borderColor: state.isFocused ? '#0a5c48' : '#d1d5db',
    borderWidth: state.isFocused ? '2px' : '1px',
    boxShadow: 'none',
    padding: '2px',
    backgroundColor: '#ffffff',
    '&:hover': {
      borderColor: state.isFocused ? '#0a5c48' : '#9ca3af'
    }
  }),
  menu: (provided: any) => ({
    ...provided,
    zIndex: 9999,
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
    fontWeight: '500',
    fontSize: '0.875rem'
  }),
  placeholder: (provided: any) => ({
    ...provided,
    color: '#9ca3af',
    fontWeight: '400',
    fontSize: '0.875rem'
  })
};

interface FastInputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'onChange'> {
  value: string | number;
  onValueChange: (val: string) => void;
  debounceMs?: number;
}

const FastInput = React.memo(React.forwardRef<HTMLInputElement, FastInputProps>(({ 
  value, 
  onValueChange, 
  onBlur, 
  onFocus, 
  debounceMs = 250,
  ...props 
}, ref) => {
  const [localVal, setLocalVal] = useState<string>(String(value ?? ''));
  const isFocusedRef = useRef(false);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // Sync value from parent ONLY when input is not actively focused by the user or when disabled
  useEffect(() => {
    if (!isFocusedRef.current || props.disabled) {
      setLocalVal(String(value ?? ''));
    }
  }, [value, props.disabled]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const v = e.target.value;
    setLocalVal(v); // 0ms Instant Native Typing

    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      onValueChange(v);
    }, debounceMs);
  };

  const handleFocus = (e: React.FocusEvent<HTMLInputElement>) => {
    isFocusedRef.current = true;
    if (onFocus) onFocus(e);
  };

  const handleBlur = (e: React.FocusEvent<HTMLInputElement>) => {
    isFocusedRef.current = false;
    if (timerRef.current) {
      clearTimeout(timerRef.current);
    }
    onValueChange(localVal); // Guarantee 100% sync on focus leave
    if (onBlur) onBlur(e);
  };

  return (
    <input
      {...props}
      ref={ref}
      value={localVal}
      onChange={handleChange}
      onFocus={handleFocus}
      onBlur={handleBlur}
    />
  );
}));
FastInput.displayName = 'FastInput';

interface FastTextareaProps extends Omit<React.TextareaHTMLAttributes<HTMLTextAreaElement>, 'onChange'> {
  value: string;
  onValueChange: (val: string) => void;
  debounceMs?: number;
}

const FastTextarea = React.memo(React.forwardRef<HTMLTextAreaElement, FastTextareaProps>(({ 
  value, 
  onValueChange, 
  onBlur, 
  onFocus, 
  debounceMs = 250,
  ...props 
}, ref) => {
  const [localVal, setLocalVal] = useState<string>(value ?? '');
  const isFocusedRef = useRef(false);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // Sync value from parent ONLY when textarea is not actively focused by the user
  useEffect(() => {
    if (!isFocusedRef.current) {
      setLocalVal(value ?? '');
    }
  }, [value]);

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const v = e.target.value;
    setLocalVal(v); // 0ms Instant Native Typing

    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      onValueChange(v);
    }, debounceMs);
  };

  const handleFocus = (e: React.FocusEvent<HTMLTextAreaElement>) => {
    isFocusedRef.current = true;
    if (onFocus) onFocus(e);
  };

  const handleBlur = (e: React.FocusEvent<HTMLTextAreaElement>) => {
    isFocusedRef.current = false;
    if (timerRef.current) {
      clearTimeout(timerRef.current);
    }
    onValueChange(localVal); // Guarantee 100% sync on focus leave
    if (onBlur) onBlur(e);
  };

  return (
    <textarea
      {...props}
      ref={ref}
      value={localVal}
      onChange={handleChange}
      onFocus={handleFocus}
      onBlur={handleBlur}
    />
  );
}));
FastTextarea.displayName = 'FastTextarea';

interface CategoryAllocation {
  id: string;
  category: string;
  allocation: number;
}

interface LotImportModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const STEPS = [
  { id: 1, title: 'Upload Manifest' },
  { id: 2, title: 'Lot & Seller Details' },
  { id: 3, title: 'Review & Submit' },
];

const LotImportModal: React.FC<LotImportModalProps> = ({ isOpen, onClose }) => {
  const [currentStep, setCurrentStep] = useState(1);
  const [manifestData, setManifestData] = useState<any[]>([]);
  const [selectedPreviewItem, setSelectedPreviewItem] = useState<any | null>(null);
  const [mounted, setMounted] = useState(false);
  const [mediaFiles, setMediaFiles] = useState<File[]>([]);
  const [categoryAllocations, setCategoryAllocations] = useState<CategoryAllocation[]>([
    { id: '1', category: 'Electricals', allocation: 100 }
  ]);

  const addCategoryAllocation = () => {
    setCategoryAllocations(prev => {
      const unusedCat = CATEGORY_OPTIONS.find(opt => !prev.some(p => p.category === opt)) || 'Electronics';
      return [...prev, { id: String(Date.now()), category: unusedCat, allocation: 0 }];
    });
  };

  const updateCategoryAllocation = (id: string, field: 'category' | 'allocation', value: any) => {
    setCategoryAllocations(prev => prev.map(item => item.id === id ? { ...item, [field]: value } : item));
  };

  const removeCategoryAllocation = (id: string) => {
    setCategoryAllocations(prev => prev.length > 1 ? prev.filter(item => item.id !== id) : prev);
  };

  const totalAllocationPercentage = useMemo(() => {
    return categoryAllocations.reduce((acc, row) => acc + (Number(row.allocation) || 0), 0);
  }, [categoryAllocations]);

  useEffect(() => {
    setMounted(true);
  }, []);

  const { data: session } = useSession();
  const [activeVendorId, setActiveVendorId] = useState<string>(() => {
    return (typeof window !== 'undefined' ? localStorage.getItem('vendor_id') : '') || '';
  });
  const [manifestFile, setManifestFile] = useState<File | null>(null);
  const [isDraggingManifest, setIsDraggingManifest] = useState(false);
  const [manifestMissingHeaders, setManifestMissingHeaders] = useState<string[]>([]);
  const [manifestRowErrors, setManifestRowErrors] = useState<Array<{ row: number; missingFields: string[] }>>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [isSuccess, setIsSuccess] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authModalStep, setAuthModalStep] = useState(1);
  const [isAuthMandatory, setIsAuthMandatory] = useState(false);
  const [showUploadVideoModal, setShowUploadVideoModal] = useState(false);
  const [formData, setFormData] = useState({
    fullName: '', 
    email: '', 
    mobile: '', 
    inventoryCountry: '',
    inventoryCity: '',
    location: '',
    title: '',
    description: '',
    keyBrands: '',
    category: 'Electricals',
    allocation: 100,
    condition: '',
    sourceType: '',
    stockAge: 'Current / < 6 Months',
    loadType: '',
    shippingSize: 'Multi-Pallet / LTL',
    lotSize: '',
    palletCount: 1,
    distinctSkus: '',
    manualUnits: '',
    weight: '',
    unitType: 'Pieces / Units',
    shippingTerms: 'Buyer Arranges Freight',
    currency: 'USD - US Dollar',
    msrp: '',
    askPrice: '',
    openForOffers: false,
    excludedCountries: [] as string[],
    saleMethod: '',
    allowCounterOffers: true,
    certificate: false,
    certificateDocument: null as File | null
  });
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  const totalUnits = useMemo(() => {
    return manifestData.reduce((acc, row) => acc + (Number(row.qty) || 0), 0);
  }, [manifestData]);

  const totalRetail = useMemo(() => {
    return manifestData.reduce((acc, row) => acc + ((Number(row.qty) || 0) * (Number(row.msrp) || 0)), 0);
  }, [manifestData]);

  // Manifest table pagination to prevent client-side DOM freeze on large files (e.g. 5,000+ SKUs)
  const [manifestPage, setManifestPage] = useState(1);
  const ITEMS_PER_PAGE = 50;
  const totalManifestPages = Math.max(1, Math.ceil(manifestData.length / ITEMS_PER_PAGE));
  const paginatedManifestItems = useMemo(() => {
    const start = (manifestPage - 1) * ITEMS_PER_PAGE;
    return manifestData.slice(start, start + ITEMS_PER_PAGE);
  }, [manifestData, manifestPage]);

  // Dynamic country list
  const [countryOptions] = useState<LocationOption[]>(() => getGlobalCountries());

  // Real location search autocomplete state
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
    handleInputChange('location', val);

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
        const results = await searchRealLocation(val, formData.inventoryCountry);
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
    handleInputChange('location', item.displayName);
    handleInputChange('inventoryCity', item.cityOrTown || item.shortName);
    
    // Auto-match and set country if empty
    if (!formData.inventoryCountry && item.country) {
      const matched = countryOptions.find(c => 
        c.value.toLowerCase() === item.country.toLowerCase() ||
        c.label.toLowerCase().includes(item.country.toLowerCase())
      );
      if (matched) {
        handleInputChange('inventoryCountry', matched.value);
      } else {
        handleInputChange('inventoryCountry', item.country);
      }
    }

    setShowLocationSuggestions(false);
  };

  // Real-time pricing validation and discount calculation (matching SimpleListingModal)
  const pricingAnalysis = useMemo(() => {
    const ask = parseFloat(formData.askPrice);
    const retail = parseFloat(formData.msrp || String(totalRetail || 0));
    const currSymbol = formData.currency?.split(' ')[0] || 'USD';

    if (formData.openForOffers) {
      return {
        hasMsrp: !isNaN(retail) && retail > 0,
        hasAsk: false,
        discountPercent: 0,
        maxAllowedPrice: !isNaN(retail) && retail > 0 ? (retail * 0.40).toFixed(2) : '0.00',
        publicPrice: 'Negotiable',
        publicMarkup: '',
        currSymbol,
        isBelowRetail: true,
        meetsMinDiscount: true,
        error: '',
      };
    }

    const publicPrice = !isNaN(ask) && ask > 0 ? ask.toFixed(2) : '';
    const publicMarkup = '';

    if (isNaN(retail) || retail <= 0) {
      return {
        hasMsrp: false,
        hasAsk: !isNaN(ask) && ask > 0,
        discountPercent: 0,
        maxAllowedPrice: '0.00',
        publicPrice,
        publicMarkup,
        currSymbol,
        isBelowRetail: true,
        meetsMinDiscount: true,
        error: '',
      };
    }

    // 60% discount off retail means max allowed price is 40% of retail (retail * 0.40)
    const maxAllowedPrice = (retail * 0.40).toFixed(2);

    if (isNaN(ask) || ask <= 0) {
      return {
        hasMsrp: true,
        hasAsk: false,
        discountPercent: 0,
        maxAllowedPrice,
        publicPrice: '',
        publicMarkup: '',
        currSymbol,
        isBelowRetail: true,
        meetsMinDiscount: true,
        error: '',
      };
    }

    const discountPercent = Number((((retail - ask) / retail) * 100).toFixed(1));
    const isBelowRetail = ask < retail;
    const meetsMinDiscount = isBelowRetail && discountPercent >= 59.99;

    let error = '';
    if (!isBelowRetail) {
      error = 'Ask price must be strictly below the Total Est. Retail Value (MSRP).';
    } else if (!meetsMinDiscount) {
      error = `Ask price must have at least a 60% discount off MSRP (Max allowed: ${currSymbol} ${maxAllowedPrice}). Current discount: ${discountPercent}%.`;
    }

    return {
      hasMsrp: true,
      hasAsk: true,
      discountPercent,
      maxAllowedPrice,
      publicPrice,
      publicMarkup,
      currSymbol,
      isBelowRetail,
      meetsMinDiscount,
      error,
    };
  }, [formData.askPrice, formData.msrp, formData.currency, formData.openForOffers, totalRetail]);

  useEffect(() => {
    if (session?.user) {
      const u = session.user as any;
      const initialId = u.vendor_id || u.id;
      if (initialId) {
        setActiveVendorId(String(initialId));
      }
      setFormData(prev => ({
        ...prev,
        fullName: prev.fullName || session.user?.name || '', 
        email: prev.email || session.user?.email || '', 
        mobile: prev.mobile || (session.user as any)?.mobile || '', 
        inventoryCountry: prev.inventoryCountry || (session.user as any)?.country || (session.user as any)?.business_location || '',
        inventoryCity: prev.inventoryCity || (session.user as any)?.city || '',
        location: prev.location || (session.user as any)?.location || ''
      }));

      // Proactively fetch latest profile & auto-assigned vendor_id from backend
      const email = session.user?.email;
      if (email) {
        authService.getProfile(email).then((res: any) => {
          if (res?.success && res.data) {
            const vData = res.data;
            const fetchedVendorId = vData.vendor_id || vData.raw_vendor_id || vData.id;
            if (fetchedVendorId) {
              const strId = String(fetchedVendorId);
              setActiveVendorId(strId);
              if (typeof window !== 'undefined') {
                localStorage.setItem('vendor_id', strId);
              }
            }
          }
        }).catch(() => {});
      }
    }
  }, [session, isOpen]);

  const mediaPreviews = useMemo(() => {
    return mediaFiles.map((file) => ({
      file,
      url: file.type.startsWith('image/') ? URL.createObjectURL(file) : '',
    }));
  }, [mediaFiles]);

  const handleInputChange = (field: string, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    setFormErrors(prev => {
      if (!prev[field]) return prev;
      const newErrs = { ...prev };
      delete newErrs[field];
      return newErrs;
    });
  };

  const downloadStandardTemplate = () => {
    try {
      const link = document.createElement('a');
      link.href = encodeURI('/Surplus Market XLSX Format.xlsx');
      link.download = 'Surplus Market XLSX Format.xlsx';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch {
      window.open(encodeURI('/Surplus Market XLSX Format.xlsx'), '_blank');
    }
  };

  const MANDATORY_EXCEL_FIELDS = [
    'S.No*',
    'Product Name*',
    'Product Description*',
    'Product Category*',
    'Subcategory*',
    'Available Quantity*',
  ];

  const processManifestFile = (selectedFile: File) => {
    setManifestMissingHeaders([]);
    setManifestRowErrors([]);

    const validation = validateManifestUpload(selectedFile);

    if (!validation.valid) {
      setFormErrors(prev => ({
        ...prev,
        manifestFile: validation.error || 'Invalid manifest file format.'
      }));
      setManifestFile(null);
      setManifestData([]);
      return;
    }

    const reader = new FileReader();
    reader.onload = async (evt) => {
      try {
        const buffer = evt.target?.result;
        if (!buffer) return;

        const XLSX = await import('xlsx');
        const workbook = XLSX.read(buffer, { type: 'array' });

        // Exact 32 Excel template columns (6 mandatory marked with *)
        const TEMPLATE_HEADER_DEFINITIONS = [
          { key: 'sno', label: 'S.No*', mandatory: true, matches: ['s.no', 'sno', 's no', 'sr.no', 'sr no', 'serial no', 'serial number', 's.no.'] },
          { key: 'productName', label: 'Product Name*', mandatory: true, matches: ['product name', 'title', 'item name'] },
          { key: 'productDescription', label: 'Product Description*', mandatory: true, matches: ['product description', 'description', 'notes'] },
          { key: 'productCategory', label: 'Product Category*', mandatory: true, matches: ['product category', 'category'] },
          { key: 'subcategory', label: 'Subcategory*', mandatory: true, matches: ['subcategory', 'sub category', 'sub-category', 'product subcategory'] },
          { key: 'brand', label: 'Brand / Manufacturer', mandatory: false, matches: ['brand / manufacturer', 'brand/manufacturer', 'brand', 'manufacturer'] },
          { key: 'model', label: 'Model / Part Number', mandatory: false, matches: ['model / part number', 'model/part number', 'model', 'part number', 'model no', 'part no'] },
          { key: 'quantity', label: 'Available Quantity*', mandatory: true, matches: ['available quantity', 'quantity', 'qty'] },
          { key: 'msrp', label: 'Original Price', mandatory: false, matches: ['original price', 'original msrp', 'msrp', 'retail price', 'original / retail msrp price'] },
          { key: 'askPrice', label: 'Asking Price', mandatory: false, matches: ['asking price', 'surplus price', 'ask price', 'unit price'] },
          { key: 'country', label: 'Country of Origin', mandatory: false, matches: ['country of origin', 'country', 'origin', 'manufacturing country'] },
          { key: 'year', label: 'Year of Manufacture', mandatory: false, matches: ['year of manufacture', 'year', 'mfg year', 'manufacturing year'] },
          { key: 'datasheet', label: 'Datasheet / Certificate Link', mandatory: false, matches: ['datasheet / certificate link', 'datasheet/certificate link', 'datasheet', 'certificate link', 'link', 'doc link'] },
          { key: 'weight', label: 'Gross Weight per Unit', mandatory: false, matches: ['gross weight per unit', 'gross weight', 'weight', 'unit weight'] },
          { key: 'length', label: 'Length', mandatory: false, matches: ['length'] },
          { key: 'width', label: 'Width', mandatory: false, matches: ['width'] },
          { key: 'height', label: 'Height', mandatory: false, matches: ['height'] },
          { key: 'measurementUnit', label: 'Measurement Unit', mandatory: false, matches: ['measurement unit', 'dimension unit', 'unit of measure', 'unit'] },
          { key: 'stockAge', label: 'Stock Age', mandatory: false, matches: ['stock age', 'age', 'inventory stock age'] },
          { key: 'tested', label: 'Tested and verified', mandatory: false, matches: ['tested and verified', 'tested & verified', 'tested', 'verified'] },
          { key: 'functionalStatus', label: 'Functional Status', mandatory: false, matches: ['functional status', 'functional'] },
          { key: 'visibleDamage', label: 'Visible Damage?', mandatory: false, matches: ['visible damage?', 'visible damage', 'damage'] },
          { key: 'missingParts', label: 'Missing Parts?', mandatory: false, matches: ['missing parts?', 'missing parts'] },
          { key: 'warranty', label: 'Warranty Available?', mandatory: false, matches: ['warranty available?', 'warranty available', 'warranty'] },
          { key: 'safetyCert', label: 'Safety Certificate Available?', mandatory: false, matches: ['safety certificate available?', 'safety certificate available', 'safety certificate'] },
          { key: 'certificateType', label: 'Certificate Type', mandatory: false, matches: ['certificate type'] },
          { key: 'regulatoryApproval', label: 'Regulatory Approval', mandatory: false, matches: ['regulatory approval', 'regulatory approvals', 'regulatory'] },
          { key: 'hazardousMaterial', label: 'Hazardous Material?', mandatory: false, matches: ['hazardous material?', 'hazardous material', 'hazardous'] },
          { key: 'recyclable', label: 'Recyclable?', mandatory: false, matches: ['recyclable?', 'recyclable'] },
          { key: 'lifeRemaining', label: 'Estimated Product Life Remaining', mandatory: false, matches: ['estimated product life remaining', 'product life remaining', 'life remaining', 'estimated product life'] },
          { key: 'sellerCustom1', label: 'Seller Custom Field 1', mandatory: false, matches: ['seller custom field 1', 'custom field 1', 'warehouse bay / shelf', 'bay / shelf', 'bay', 'shelf'] },
          { key: 'sellerCustom2', label: 'Seller Custom Field 2', mandatory: false, matches: ['seller custom field 2', 'custom field 2'] },
        ];

        const normalizeHeader = (val: any): string =>
          String(val ?? '')
            .replace(/[\uFEFF\u00A0]/g, ' ')
            .replace(/\*+$/g, '')
            .replace(/^\*+/g, '')
            .replace(/\?+$/g, '')
            .replace(/\s+/g, ' ')
            .trim()
            .toLowerCase();

        const mapHeaderRow = (row: any[]): Record<string, number> => {
          const map: Record<string, number> = {};
          for (let i = 0; i < row.length; i++) {
            const rawH = String(row[i] ?? '').trim();
            if (!rawH) continue;
            const normalizedH = normalizeHeader(rawH);
            const matchedDef = TEMPLATE_HEADER_DEFINITIONS.find(def =>
              def.matches.some(m => normalizeHeader(m) === normalizedH) || normalizedH === def.key.toLowerCase()
            );
            if (matchedDef && map[matchedDef.key] === undefined) {
              map[matchedDef.key] = i;
            }
          }
          return map;
        };

        const findBestHeaderRow = (rows: any[][]): { headerRowIdx: number; colMap: Record<string, number> } => {
          let bestIdx = -1;
          let bestMap: Record<string, number> = {};
          let bestScore = -1;

          const limit = Math.min(rows.length, 15);
          for (let i = 0; i < limit; i++) {
            const row = rows[i];
            if (!Array.isArray(row) || !row.some(cell => String(cell ?? '').trim() !== '')) continue;
            const candidateMap = mapHeaderRow(row);
            const mandatoryHits = TEMPLATE_HEADER_DEFINITIONS.filter(d => d.mandatory && candidateMap[d.key] !== undefined).length;
            const totalHits = Object.keys(candidateMap).length;
            const score = mandatoryHits * 100 + totalHits;
            if (score > bestScore) {
              bestScore = score;
              bestIdx = i;
              bestMap = candidateMap;
            }
          }

          return { headerRowIdx: bestIdx, colMap: bestMap };
        };

        // 1. Target 'Inventory' tab first; if absent, pick sheet matching mandatory headers or single-sheet file
        let targetSheetName = workbook.SheetNames.find(
          name => name.trim().toLowerCase() === 'inventory'
        ) || null;

        if (!targetSheetName) {
          let bestSheet: string | null = null;
          let bestSheetMandatoryHits = 0;
          for (const sheetName of workbook.SheetNames) {
            const ws = workbook.Sheets[sheetName];
            const sheetRows: any[][] = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' });
            const { colMap } = findBestHeaderRow(sheetRows);
            const hits = TEMPLATE_HEADER_DEFINITIONS.filter(d => d.mandatory && colMap[d.key] !== undefined).length;
            if (hits > bestSheetMandatoryHits) {
              bestSheetMandatoryHits = hits;
              bestSheet = sheetName;
            }
          }

          if (bestSheet && bestSheetMandatoryHits >= 3) {
            targetSheetName = bestSheet;
          } else if (workbook.SheetNames.length === 1) {
            targetSheetName = workbook.SheetNames[0];
          }
        }

        if (!targetSheetName) {
          setFormErrors(prev => ({
            ...prev,
            manifestFile: `Sheet Validation Failed: Could not find an 'Inventory' tab or a sheet with the required columns. Found tabs: [${workbook.SheetNames.join(', ')}]. Please use the standard template.`
          }));
          setManifestFile(null);
          setManifestData([]);
          return;
        }

        const worksheet = workbook.Sheets[targetSheetName];
        const rawRows: any[][] = XLSX.utils.sheet_to_json(worksheet, { header: 1, defval: '' });

        // Locate header row while keeping original 1-indexed Excel row numbers intact
        const { headerRowIdx, colMap: colIndexMap } = findBestHeaderRow(rawRows);

        if (headerRowIdx === -1) {
          setFormErrors(prev => ({
            ...prev,
            manifestFile: `The '${targetSheetName}' sheet appears to be empty. Please include the header row and at least 1 product row.`
          }));
          setManifestFile(null);
          setManifestData([]);
          return;
        }

        // 2. Strict Mandatory Header Validation Check
        const missingMandatoryHeaders = TEMPLATE_HEADER_DEFINITIONS
          .filter(d => d.mandatory && colIndexMap[d.key] === undefined)
          .map(d => d.label);

        if (missingMandatoryHeaders.length > 0) {
          setManifestMissingHeaders(missingMandatoryHeaders);
          setFormErrors(prev => ({
            ...prev,
            manifestFile: `Missing mandatory column header(s) in '${targetSheetName}' sheet: ${missingMandatoryHeaders.join(', ')}. Required headers: ${MANDATORY_EXCEL_FIELDS.join(', ')}.`
          }));
          setManifestFile(null);
          setManifestData([]);
          return;
        }

        // Collect all non-empty data rows below the header row with their true Excel row number
        const dataRowsWithIndex: Array<{ excelRowNum: number; row: any[] }> = [];
        for (let i = headerRowIdx + 1; i < rawRows.length; i++) {
          const row = rawRows[i];
          if (Array.isArray(row) && row.some(cell => String(cell ?? '').trim() !== '')) {
            dataRowsWithIndex.push({ excelRowNum: i + 1, row });
          }
        }

        if (dataRowsWithIndex.length === 0) {
          setFormErrors(prev => ({
            ...prev,
            manifestFile: `The '${targetSheetName}' sheet must contain at least 1 item data row below the header row.`
          }));
          setManifestFile(null);
          setManifestData([]);
          return;
        }

        // 3. Strict Row-Level Mandatory Field Data Validation Check
        const parseNumericCell = (val: any): number => {
          const cleaned = String(val ?? '').replace(/[$,\s]/g, '').trim();
          if (!cleaned) return NaN;
          return Number(cleaned);
        };

        const rowIssues: Array<{ row: number; missingFields: string[] }> = [];
        const parsedItems: any[] = [];
        const brandSet = new Set<string>();
        const categoryCountMap: Record<string, number> = {};
        let totalQtySum = 0;
        let totalRetailSum = 0;
        let totalAskSum = 0;

        for (let idx = 0; idx < dataRowsWithIndex.length; idx++) {
          const { excelRowNum, row } = dataRowsWithIndex[idx];

          const snoVal = String(row[colIndexMap['sno']] ?? '').trim();
          const nameVal = String(row[colIndexMap['productName']] ?? '').trim();
          const descVal = String(row[colIndexMap['productDescription']] ?? '').trim();
          const catVal = String(row[colIndexMap['productCategory']] ?? '').trim();
          const subcatVal = String(row[colIndexMap['subcategory']] ?? '').trim();
          const qtyRaw = String(row[colIndexMap['quantity']] ?? '').trim();
          const qtyVal = parseNumericCell(qtyRaw);

          const missingInThisRow: string[] = [];
          if (!snoVal) missingInThisRow.push('S.No*');
          if (!nameVal) missingInThisRow.push('Product Name*');
          if (!descVal) missingInThisRow.push('Product Description*');
          if (!catVal) missingInThisRow.push('Product Category*');
          if (!subcatVal) missingInThisRow.push('Subcategory*');
          if (!qtyRaw) {
            missingInThisRow.push('Available Quantity*');
          } else if (isNaN(qtyVal) || !isFinite(qtyVal) || qtyVal <= 0) {
            missingInThisRow.push('Available Quantity* (must be a number > 0)');
          }

          if (missingInThisRow.length > 0) {
            rowIssues.push({ row: excelRowNum, missingFields: missingInThisRow });
          } else {
            const brandVal = colIndexMap['brand'] !== undefined ? String(row[colIndexMap['brand']] ?? '').trim() : '';
            if (brandVal) brandSet.add(brandVal);

            categoryCountMap[catVal] = (categoryCountMap[catVal] || 0) + qtyVal;
            totalQtySum += qtyVal;

            const rawMsrpVal = colIndexMap['msrp'] !== undefined ? parseNumericCell(row[colIndexMap['msrp']]) : 0;
            const msrpVal = !isNaN(rawMsrpVal) && isFinite(rawMsrpVal) ? Math.max(0, rawMsrpVal) : 0;

            const rawAskVal = colIndexMap['askPrice'] !== undefined ? parseNumericCell(row[colIndexMap['askPrice']]) : 0;
            const askVal = !isNaN(rawAskVal) && isFinite(rawAskVal) ? Math.max(0, rawAskVal) : 0;

            totalRetailSum += qtyVal * msrpVal;
            totalAskSum += qtyVal * askVal;

            const modelVal = colIndexMap['model'] !== undefined ? String(row[colIndexMap['model']] ?? '').trim() : '';
            const countryVal = colIndexMap['country'] !== undefined ? String(row[colIndexMap['country']] ?? '').trim() : '';
            const yearVal = colIndexMap['year'] !== undefined ? String(row[colIndexMap['year']] ?? '').trim() : '';
            const weightVal = colIndexMap['weight'] !== undefined ? String(row[colIndexMap['weight']] ?? '').trim() : '';
            const lengthVal = colIndexMap['length'] !== undefined ? String(row[colIndexMap['length']] ?? '').trim() : '';
            const widthVal = colIndexMap['width'] !== undefined ? String(row[colIndexMap['width']] ?? '').trim() : '';
            const heightVal = colIndexMap['height'] !== undefined ? String(row[colIndexMap['height']] ?? '').trim() : '';
            const unitVal = colIndexMap['measurementUnit'] !== undefined ? String(row[colIndexMap['measurementUnit']] ?? '').trim() : 'cm';
            const stockAgeVal = colIndexMap['stockAge'] !== undefined ? String(row[colIndexMap['stockAge']] ?? '').trim() : '';
            const testedVal = colIndexMap['tested'] !== undefined ? String(row[colIndexMap['tested']] ?? '').trim() : '';
            const functionalVal = colIndexMap['functionalStatus'] !== undefined ? String(row[colIndexMap['functionalStatus']] ?? '').trim() : '';
            const visibleDamageVal = colIndexMap['visibleDamage'] !== undefined ? String(row[colIndexMap['visibleDamage']] ?? '').trim() : '';
            const missingPartsVal = colIndexMap['missingParts'] !== undefined ? String(row[colIndexMap['missingParts']] ?? '').trim() : '';
            const warrantyVal = colIndexMap['warranty'] !== undefined ? String(row[colIndexMap['warranty']] ?? '').trim() : '';
            const safetyVal = colIndexMap['safetyCert'] !== undefined ? String(row[colIndexMap['safetyCert']] ?? '').trim() : '';
            const certTypeVal = colIndexMap['certificateType'] !== undefined ? String(row[colIndexMap['certificateType']] ?? '').trim() : '';
            const regApprovalVal = colIndexMap['regulatoryApproval'] !== undefined ? String(row[colIndexMap['regulatoryApproval']] ?? '').trim() : '';
            const hazardousVal = colIndexMap['hazardousMaterial'] !== undefined ? String(row[colIndexMap['hazardousMaterial']] ?? '').trim() : '';
            const recyclableVal = colIndexMap['recyclable'] !== undefined ? String(row[colIndexMap['recyclable']] ?? '').trim() : '';
            const lifeRemainingVal = colIndexMap['lifeRemaining'] !== undefined ? String(row[colIndexMap['lifeRemaining']] ?? '').trim() : '';
            const custom1Val = colIndexMap['sellerCustom1'] !== undefined ? String(row[colIndexMap['sellerCustom1']] ?? '').trim() : '';
            const custom2Val = colIndexMap['sellerCustom2'] !== undefined ? String(row[colIndexMap['sellerCustom2']] ?? '').trim() : '';
            const datasheetVal = colIndexMap['datasheet'] !== undefined ? String(row[colIndexMap['datasheet']] ?? '').trim() : '';

            parsedItems.push({
              id: idx + 1,
              excelRowNum,
              // SKU & Identifiers
              sku: snoVal,
              s_no: snoVal,
              // Title / Name
              title: nameVal,
              product_name: nameVal,
              name: nameVal,
              // Description
              description: descVal,
              product_description: descVal,
              notes: descVal,
              // Category & Hierarchy
              category: catVal,
              product_category: catVal,
              subcategory: subcatVal,
              // Brand & Model
              brand: brandVal,
              manufacturer: brandVal,
              model: modelVal,
              model_part_number: modelVal,
              // Quantity
              qty: qtyVal,
              available_quantity: qtyVal,
              quantity: qtyVal,
              // Pricing
              msrp: msrpVal,
              original_price: msrpVal,
              askPrice: askVal,
              asking_price: askVal,
              price: askVal,
              // Country & Year
              country_of_origin: countryVal,
              country: countryVal,
              year_of_manufacture: yearVal,
              year: yearVal,
              // Dimensions & Weight
              gross_weight_per_unit: weightVal,
              weight: weightVal,
              length: lengthVal,
              width: widthVal,
              height: heightVal,
              measurement_unit: unitVal,
              // Testing & Condition
              stock_age: stockAgeVal,
              tested_and_verified: testedVal,
              functional_status: functionalVal,
              visible_damage: visibleDamageVal,
              missing_parts: missingPartsVal,
              condition: 'New',
              // Compliance & Warranty
              warranty_available: warrantyVal,
              safety_certificate_available: safetyVal,
              certificate_type: certTypeVal,
              regulatory_approval: regApprovalVal,
              hazardous_material: hazardousVal,
              recyclable: recyclableVal,
              estimated_product_life_remaining: lifeRemainingVal,
              // Custom fields & Datasheet
              seller_custom_field_1: custom1Val,
              seller_custom_field_2: custom2Val,
              datasheet_certificate_link: datasheetVal,
            });
          }
        }

        if (rowIssues.length > 0) {
          setManifestRowErrors(rowIssues);
          setFormErrors(prev => ({
            ...prev,
            manifestFile: `Mandatory field data is missing or invalid in ${rowIssues.length} row(s) of '${targetSheetName}'. Fill all required (*) fields and re-upload your spreadsheet.`
          }));
          setManifestFile(null);
          setManifestData([]);
          return;
        }

        if (parsedItems.length === 0) {
          setFormErrors(prev => ({
            ...prev,
            manifestFile: `No valid inventory items found in '${targetSheetName}' sheet. Please ensure your sheet contains at least 1 valid product row below the header.`
          }));
          setManifestFile(null);
          setManifestData([]);
          return;
        }

        // Validation Passed cleanly!
        setManifestFile(selectedFile);
        setManifestData(parsedItems);
        setManifestPage(1);

        // Set primary Category Allocation from manifest top category
        const categoriesList = Object.keys(categoryCountMap);
        let topCategory = '';
        if (categoriesList.length > 0 && totalQtySum > 0) {
          topCategory = categoriesList.reduce((maxCat, cat) =>
            categoryCountMap[cat] > (categoryCountMap[maxCat] || 0) ? cat : maxCat, categoriesList[0]);

          const matchedCategory = CATEGORY_OPTIONS.find(c => c.toLowerCase() === topCategory.toLowerCase())
            || CATEGORY_OPTIONS.find(c => c.toLowerCase().includes(topCategory.toLowerCase()))
            || topCategory;

          setFormData(prev => ({ ...prev, category: matchedCategory }));
          setCategoryAllocations([{ id: '1', category: matchedCategory, allocation: 100 }]);
        }

        // Auto-fill Lot Form fields with 60% liquidation discount validation
        const maxAllowedAsk = totalRetailSum > 0 ? (totalRetailSum * 0.40) : 0;
        let initialAsk = '';
        if (totalAskSum > 0 && totalAskSum <= maxAllowedAsk) {
          initialAsk = totalAskSum.toFixed(2);
        } else if (maxAllowedAsk > 0) {
          initialAsk = maxAllowedAsk.toFixed(2);
        }

        setFormData(prev => ({
          ...prev,
          title: prev.title || (topCategory ? `${topCategory} Wholesale Surplus Lot (${totalQtySum} Units)` : prev.title),
          description: prev.description || `Wholesale lot inventory consisting of ${totalQtySum.toLocaleString()} total units across ${parsedItems.length} distinct SKUs in ${topCategory || 'Surplus Inventory'}. Featuring top brands: ${Array.from(brandSet).slice(0, 5).join(', ') || 'Various'}. Verified itemized manifest attached with complete product descriptions and specifications.`,
          distinctSkus: String(parsedItems.length),
          manualUnits: String(totalQtySum),
          msrp: totalRetailSum > 0 ? String(totalRetailSum.toFixed(2)) : prev.msrp,
          askPrice: prev.openForOffers ? '0' : (initialAsk || (totalAskSum > 0 ? String(totalAskSum.toFixed(2)) : prev.askPrice)),
          keyBrands: Array.from(brandSet).join(', ') || prev.keyBrands
        }));

        setFormErrors(prev => {
          const copy = { ...prev };
          delete copy['manifestFile'];
          return copy;
        });

      } catch (err: any) {
        setFormErrors(prev => ({
          ...prev,
          manifestFile: `Failed to process Excel file: ${err?.message || 'Invalid or corrupted file format.'}`
        }));
        setManifestFile(null);
        setManifestData([]);
      }
    };

    reader.readAsArrayBuffer(selectedFile);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      processManifestFile(e.target.files[0]);
    }
  };

  const handleManifestDrop = (e: React.DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDraggingManifest(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      processManifestFile(e.dataTransfer.files[0]);
    }
  };

  const handleMediaUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const selectedFiles = Array.from(e.target.files);
      const validFiles: File[] = [];
      let errMessage = '';

      for (const file of selectedFiles) {
        const isImage = file.type.startsWith('image/');
        const isVideo = file.type.startsWith('video/');
        if (!isImage && !isVideo) {
          errMessage = 'Only image and video files are supported.';
          continue;
        }
        if (file.size > 50 * 1024 * 1024) {
          errMessage = 'File size must be under 50MB per file.';
          continue;
        }
        validFiles.push(file);
      }

      if (errMessage && validFiles.length === 0) {
        setFormErrors(prev => ({ ...prev, mediaFiles: errMessage }));
        return;
      }

      setMediaFiles(prev => [...prev, ...validFiles]);
      if (formErrors['mediaFiles']) {
        setFormErrors(prev => {
          const newErrs = { ...prev };
          delete newErrs['mediaFiles'];
          return newErrs;
        });
      }
      e.target.value = '';
    }
  };

  const removeMediaFile = (index: number) => {
    setMediaFiles(prev => prev.filter((_, i) => i !== index));
  };

  const renderError = (field: string) => {
    return formErrors[field] ? <p className="text-red-500 text-xs font-medium mt-1">{formErrors[field]}</p> : null;
  };

  const updateManifestRow = (id: number, field: string, value: string | number) => {
    setManifestData(prev => prev.map(row => row.id === id ? { ...row, [field]: value } : row));
  };
  
  const removeRow = (id: number) => {
    setManifestData(prev => prev.filter(row => row.id !== id));
  };

  // Auto-fill distinct SKUs, total units, and total retail MSRP when manifest is uploaded
  useEffect(() => {
    if (manifestData.length > 0) {
      setFormData(prev => ({
        ...prev,
        distinctSkus: prev.distinctSkus || String(manifestData.length),
        manualUnits: prev.manualUnits || String(totalUnits),
        msrp: prev.msrp || (totalRetail > 0 ? String(totalRetail) : '')
      }));
    }
  }, [manifestData, totalUnits, totalRetail]);

  // Prevent background scrolling when modal is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      setIsSuccess(false);
      setCurrentStep(1);
      setFormErrors({});
      setManifestMissingHeaders([]);
      setManifestRowErrors([]);
      setSubmitError('');
      setMediaFiles([]);
    } else {
      document.body.style.overflow = '';
      document.documentElement.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
      document.documentElement.style.overflow = '';
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const validateStep = (step: number) => {
    try {
      if (step === 1) {
        if (!manifestFile) {
          setFormErrors({ manifestFile: "Please upload an inventory manifest file (.xlsx or .csv) to continue" });
          return false;
        }
        if (formErrors.manifestFile) {
          // If manifest upload has an active error, strictly do not continue to details
          return false;
        }
        if (manifestData.length === 0) {
          setFormErrors({ manifestFile: "No valid inventory items found in manifest. Please upload a valid manifest file using our standard template to continue" });
          return false;
        }
        const invalidRows: Array<{ row: number; missingFields: string[] }> = [];
        manifestData.forEach((item, idx) => {
          const missing: string[] = [];
          if (!String(item.s_no ?? item.sku ?? '').trim()) missing.push('S.No*');
          if (!String(item.product_name ?? item.title ?? '').trim()) missing.push('Product Name*');
          if (!String(item.product_description ?? item.description ?? '').trim()) missing.push('Product Description*');
          if (!String(item.product_category ?? item.category ?? '').trim()) missing.push('Product Category*');
          if (!String(item.subcategory ?? '').trim()) missing.push('Subcategory*');
          const qtyNum = Number(item.available_quantity ?? item.qty);
          if (!qtyNum || isNaN(qtyNum) || qtyNum <= 0) missing.push('Available Quantity* (must be a number > 0)');
          if (missing.length > 0) {
            invalidRows.push({ row: item.excelRowNum || idx + 2, missingFields: missing });
          }
        });
        if (invalidRows.length > 0) {
          setManifestRowErrors(invalidRows);
          setFormErrors({
            manifestFile: `Mandatory field data is missing or invalid in ${invalidRows.length} row(s). Please fix the spreadsheet and re-upload.`
          });
          return false;
        }
        step1Schema.parse({ manifestFile });
      } else if (step === 2) {
        step3Schema.parse({ ...formData, mediaFiles, totalRetail });
      }
      setFormErrors({});
      return true;
    } catch (error) {
      if (error instanceof z.ZodError) {
        const errors: Record<string, string> = {};
        error.issues.forEach((err: z.ZodIssue) => {
          if (err.path[0]) {
            errors[err.path[0].toString()] = err.message;
          }
        });
        setFormErrors(errors);
      }
      return false;
    }
  };

  const nextStep = () => {
    if (currentStep === 2) {
      if (!session?.user) {
        setSubmitError('You must be signed in as a registered vendor to submit a lot listing. Please sign in to continue.');
        setAuthModalStep(1);
        setIsAuthMandatory(false);
        setShowAuthModal(true);
        return;
      }
      if (!isProfileComplete(session.user)) {
        setSubmitError('Profile completion is mandatory before submitting a lot inventory listing. Please complete your profile to continue.');
        setAuthModalStep(3);
        setIsAuthMandatory(true);
        setShowAuthModal(true);
        return;
      }
    }
    if (validateStep(currentStep)) {
      setCurrentStep(prev => Math.min(prev + 1, 3));
    }
  };
  const prevStep = () => setCurrentStep(prev => Math.max(prev - 1, 1));

  const submitListing = async () => {
    if (!validateStep(1)) { setCurrentStep(1); return; }
    if (!validateStep(2)) { setCurrentStep(2); return; }

    if (!session?.user) {
      setSubmitError('You must be signed in as a registered vendor to submit a lot listing. Please sign in to continue.');
      setAuthModalStep(1);
      setIsAuthMandatory(false);
      setShowAuthModal(true);
      return;
    }

    if (!isProfileComplete(session.user)) {
      setSubmitError('Profile completion is mandatory before submitting a lot inventory listing. Please complete your profile to continue.');
      setAuthModalStep(3);
      setIsAuthMandatory(true);
      setShowAuthModal(true);
      return;
    }

    setIsSubmitting(true);
    setSubmitError('');
    try {
      const data = new FormData();
      
      const currentVendorId = activeVendorId || (typeof window !== 'undefined' ? localStorage.getItem('vendor_id') : '') || (session?.user as any)?.vendor_id;
      if (currentVendorId) {
        data.append('vendor_id', String(currentVendorId));
      }
      const userEmail = session?.user?.email || formData.email;
      if (userEmail) {
        data.append('email', String(userEmail));
        data.append('user_email', String(userEmail));
      }
      const userName = session?.user?.name || formData.fullName;
      if (userName) {
        data.append('name', String(userName));
        data.append('seller_name', String(userName));
      }
      const userPhone = (session?.user as any)?.mobile || (session?.user as any)?.phone || formData.mobile;
      if (userPhone) {
        data.append('mobile', String(userPhone));
        data.append('seller_phone', String(userPhone));
      }
      
      // --- 1-3. Basic Info ---
      data.append('title', sanitizeInput(String(formData.title || '')));
      data.append('description', sanitizeInput(String(formData.description || '')));
      data.append('key_brands_included', sanitizeInput(String(formData.keyBrands || '')));

      // --- 4. Warehouse Images & Media ---
      // Send raw binary files via FormData without duplicate keys to avoid inflating upload size
      if (Array.isArray(mediaFiles) && mediaFiles.length > 0) {
        mediaFiles.forEach((file) => {
          if (file) {
            data.append('warehouse_images', file, file.name);
          }
        });
      }

      // --- 5. Category Allocations ---
      data.append('category_allocations', JSON.stringify(categoryAllocations.map(c => ({
        category_name: c.category,
        alocation: `${Number(c.allocation) || 0}%`
      }))));

      // --- 6-8. Condition & Age ---
      data.append('condition', sanitizeInput(String(formData.condition || '')));
      data.append('source_type', sanitizeInput(String(formData.sourceType || '')));
      data.append('inventory_stock_age', sanitizeInput(String(formData.stockAge || '')));

      // --- 9-10. Certificates ---
      data.append('third_party_certificate_available', formData.certificate ? 'true' : 'false');
      if (formData.certificate && formData.certificateDocument) {
        data.append('third_party_documents', formData.certificateDocument);
      }

      // --- 11-15. Location, Units, & Metrics ---
      const resolvedLocation = formData.location || (formData.inventoryCity && formData.inventoryCountry
        ? `${formData.inventoryCity}, ${formData.inventoryCountry}`
        : (formData.inventoryCity || formData.inventoryCountry || ''));

      data.append('inventory_location', sanitizeInput(resolvedLocation));
      data.append('location', sanitizeInput(resolvedLocation));
      data.append('inventory_country', sanitizeInput(String(formData.inventoryCountry || '')));
      data.append('country', sanitizeInput(String(formData.inventoryCountry || '')));
      data.append('inventory_city', sanitizeInput(String(formData.inventoryCity || formData.location || '')));
      data.append('city', sanitizeInput(String(formData.inventoryCity || formData.location || '')));
      data.append('number_of_distinct_skus', String(formData.distinctSkus || manifestData.length || 0));
      data.append('total_units_quantity', String(totalUnits || formData.manualUnits || 0));
      data.append('primary_unit_type', sanitizeInput(String(formData.unitType || '')));
      data.append('total_weight', sanitizeInput(String(formData.weight || '')));

      // --- 17-21. Shipping & Logistics ---
      data.append('load_type', sanitizeInput(String(formData.loadType || '')));
      data.append('shipping_size', sanitizeInput(String(formData.shippingSize || '')));
      data.append('lot_size', sanitizeInput(String(formData.lotSize || '')));
      data.append('pallet_count', String(formData.palletCount || 1));
      data.append('shipping_terms', sanitizeInput(String(formData.shippingTerms || '')));

      // --- 22-26. Pricing & Sales Method ---
      const effectiveRetail = Number(formData.msrp) || totalRetail || 0;
      const askVal = formData.openForOffers ? 0 : (Number(formData.askPrice) || 0);
      const discountVal = !formData.openForOffers && effectiveRetail > 0 && askVal > 0 
        ? Math.round(((effectiveRetail - askVal) / effectiveRetail) * 100)
        : 0;
      data.append('currency', sanitizeInput(String(formData.currency || 'USD')));
      data.append('total_est_retail_value_msrp', String(effectiveRetail));
      data.append('total_retail', String(effectiveRetail));
      data.append('msrp', String(effectiveRetail));
      data.append('open_for_offers', formData.openForOffers ? 'true' : 'false');
      data.append('ask_price_surplus_payout', formData.openForOffers ? '0' : String(askVal));
      data.append('liquidation_price', formData.openForOffers ? '0' : String(askVal));
      data.append('liquidating_price', formData.openForOffers ? '0' : String(askVal));
      data.append('asking_price', formData.openForOffers ? '0' : String(askVal));
      data.append('price', formData.openForOffers ? '0' : String(askVal));
      data.append('offer', formData.openForOffers ? 'Open for Offers' : (discountVal > 0 ? `${discountVal}% Off MSRP` : ''));
      data.append('excluded_export_countries', JSON.stringify(formData.excludedCountries || []));
      data.append('sale_method', sanitizeInput(String(formData.openForOffers ? 'offer' : (formData.saleMethod || 'offer'))));

      // --- 27. Manifest Data ---
      if (manifestFile) {
        data.append('manifest_file', manifestFile);
      }

      // Compact manifest items: strip empty values and duplicate aliases to minimize request body size
      const compactManifestItems = (manifestData || []).map((item, idx) => {
        const compact: Record<string, any> = {
          id: item.id || idx + 1,
          sku: item.sku || item.s_no || `SKU-${idx + 1}`,
          title: item.title || item.product_name || item.name || '',
          qty: Number(item.qty ?? item.quantity ?? item.available_quantity) || 0,
        };

        const desc = item.description || item.product_description || item.notes;
        if (desc && typeof desc === 'string' && desc.trim()) compact.description = desc.trim();

        const cat = item.category || item.product_category;
        if (cat && typeof cat === 'string' && cat.trim()) compact.category = cat.trim();

        if (item.subcategory && typeof item.subcategory === 'string' && item.subcategory.trim()) {
          compact.subcategory = item.subcategory.trim();
        }

        const brand = item.brand || item.manufacturer;
        if (brand && typeof brand === 'string' && brand.trim()) compact.brand = brand.trim();

        const model = item.model || item.model_part_number;
        if (model && typeof model === 'string' && model.trim()) compact.model = model.trim();

        const msrp = item.msrp ?? item.original_price;
        if (msrp !== undefined && msrp !== null && Number(msrp) > 0) compact.msrp = Number(msrp);

        const price = item.askPrice ?? item.asking_price ?? item.price;
        if (formData.openForOffers) {
          compact.price = 0;
        } else if (price !== undefined && price !== null && Number(price) > 0) {
          compact.price = Number(price);
        }

        const country = item.country_of_origin || item.country;
        if (country && typeof country === 'string' && country.trim()) compact.country = country.trim();

        const year = item.year_of_manufacture || item.year;
        if (year && String(year).trim()) compact.year = String(year).trim();

        const weight = item.gross_weight_per_unit || item.weight;
        if (weight && String(weight).trim()) compact.weight = String(weight).trim();

        if (item.condition && typeof item.condition === 'string' && item.condition.trim() && item.condition !== 'New') {
          compact.condition = item.condition.trim();
        }

        return compact;
      });

      data.append('manifest_items', JSON.stringify(compactManifestItems));
      
      const endpoint = '/api/submit-lot-request/';

      const response = await fetch(endpoint, {
        method: 'POST',
        body: data,
      });

      if (response.ok) {
        trackListingSubmitted('lot');
        setIsSubmitting(false);
        setIsSuccess(true);

        if (typeof window !== 'undefined') {
          try {
            const stored = localStorage.getItem('surplus_product_submissions');
            const existing = stored ? JSON.parse(stored) : [];
            const newRecord = {
              id: `LOT-SUB-${Date.now()}`,
              reference: `LOT-${Date.now().toString().slice(-6)}`,
              title: formData.title || 'Wholesale Lot Import Batch',
              type: 'lot',
              category: formData.category || 'Wholesale Lots & Batches',
              units: parseInt(formData.manualUnits || String(totalUnits), 10) || totalUnits || 1,
              distinctSkus: parseInt(formData.distinctSkus || String(manifestData.length), 10) || manifestData.length || 1,
              liquidatingPrice: formData.openForOffers ? 0 : (parseFloat(formData.askPrice) || 0),
              openForOffers: formData.openForOffers,
              saleMethod: formData.openForOffers ? 'offer' : formData.saleMethod,
              msrp: parseFloat(formData.msrp) || 0,
              currency: 'USD',
              condition: formData.condition || 'Factory Sealed Wholesale',
              status: 'Under Verification',
              submittedAt: new Date().toISOString(),
              inventoryCountry: formData.inventoryCountry,
              inventoryCity: formData.inventoryCity,
              inventory_country: formData.inventoryCountry,
              inventory_city: formData.inventoryCity,
              country: formData.inventoryCountry,
              city: formData.inventoryCity,
              location: resolvedLocation || 'Regional Liquidation Center',
              inventory_location: resolvedLocation || 'Regional Liquidation Center',
              manifestFileName: manifestFile?.name || 'manifest.xlsx',
              manifestItemsCount: manifestData.length,
              description: formData.description,
              vendor_id: session?.user ? (session.user as any).vendor_id : undefined,
              user_email: session?.user?.email || formData.email
            };
            localStorage.setItem('surplus_product_submissions', JSON.stringify([newRecord, ...existing]));
          } catch (e) {
            console.warn('Could not save lot submission to history', e);
          }
        }
      } else {
        let errorMessage = 'Failed to submit lot. Please try again.';
        try {
          const errData = await response.json();
          if (typeof errData === 'string') {
            errorMessage = errData;
          } else if (errData.message) {
            errorMessage = errData.message;
          } else if (errData.error) {
            errorMessage = errData.error;
          } else {
            errorMessage = JSON.stringify(errData);
          }
        } catch (e) {
          if (response.status === 413) {
            errorMessage = 'Payload Too Large (413): The manifest or media files exceed the server upload limit.';
          } else {
            errorMessage = `Server Error (${response.status}): ${response.statusText}`;
          }
        }

        if (errorMessage.includes('DATA_UPLOAD_MAX_MEMORY_SIZE') || errorMessage.includes('RequestDataTooBig')) {
          errorMessage = 'The manifest request body exceeded the server limit. Please ensure DATA_UPLOAD_MAX_MEMORY_SIZE is configured in the backend settings.py.';
        }

        setSubmitError(errorMessage);
        setIsSubmitting(false);
      }
    } catch (error) {
      setSubmitError('Network error. Make sure the backend is running.');
      setIsSubmitting(false);
    }
  };

  if (!mounted || !isOpen) return null;

  return createPortal(
    <div data-lenis-prevent className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/60">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-5xl flex flex-col overflow-hidden max-h-[90vh]">
        {isSuccess ? (
          <div className="flex flex-col items-center justify-center p-12 text-center h-[500px]">
            <div className="w-24 h-24 bg-[#e0f0e9] rounded-full flex items-center justify-center mb-6">
              <CheckCircle2 className="w-12 h-12 text-[#0a5c48]" />
            </div>
            <h3 className="text-3xl font-bold !text-black !text-black text-black mb-4">Listing Submitted Successfully!</h3>
            <p className="text-gray-500 text-lg mb-8 max-w-md">
              Your lot import request has been received. Our team will review the details and publish it shortly.
            </p>
            <button
              onClick={onClose}
              className="px-8 py-3 bg-[#0a5c48] text-white rounded-full font-semibold hover:bg-[#084838] transition-colors shadow-sm"
            >
              Done
            </button>
          </div>
        ) : (
          <>
            {/* Header & Stepper */}
            <div className="flex items-center justify-between px-6 py-5 border-b border-gray-100 bg-white sticky top-0 z-20 shrink-0">
              <div>
                <h3 className="text-xl font-bold !text-black !text-black text-black">Lot Inventory Listing</h3>
                <p className="text-sm text-gray-500 mt-1">Step {currentStep} of {STEPS.length} • {STEPS[currentStep - 1]?.title || 'Complete'}</p>
              </div>
              <button
                onClick={onClose}
                className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-full transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="w-full h-1 bg-gray-100 shrink-0">
              <div 
                className="h-full bg-[#0a5c48] transition-all duration-500 ease-out"
                style={{ width: `${(currentStep / STEPS.length) * 100}%` }}
              />
            </div>

        {/* Scrollable Body */}
        <div data-lenis-prevent className="flex-1 overflow-y-auto min-h-0 p-8 bg-gray-50/30">

          {submitError && (
            <div className="max-w-4xl mx-auto mb-6 p-4 bg-red-50 border border-red-200 rounded-xl text-red-600 text-sm font-medium flex items-center justify-between">
              <span>{submitError}</span>
              <button onClick={() => setSubmitError('')} className="text-red-400 hover:text-red-600">
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* STEP 1: Upload */}
          {currentStep === 1 && (
            <div className="max-w-4xl mx-auto flex flex-col items-center justify-center py-6">
              <h3 className="text-2xl font-bold !text-black !text-black text-black mb-2 text-center">Upload your inventory manifest</h3>
              <p className="text-gray-500 text-center mb-4 max-w-xl">
                Upload your .xlsx or .csv file. Our system automatically validates all mandatory fields before continuing.
              </p>

              {/* Mandatory Excel Columns Strip */}
              <div className="w-full max-w-2xl mb-5 p-3 bg-emerald-50/70 border border-emerald-200/80 rounded-xl">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#0a5c48] mb-2 text-center">
                  Mandatory Spreadsheet Columns (Required for Every Row)
                </p>
                <div className="flex flex-wrap items-center justify-center gap-1.5">
                  {MANDATORY_EXCEL_FIELDS.map((field) => (
                    <span
                      key={field}
                      className="px-2.5 py-1 rounded-full bg-white border border-emerald-200 text-[11px] font-semibold text-gray-800 shadow-2xs"
                    >
                      {field}
                    </span>
                  ))}
                </div>
              </div>

              <label
                onDragOver={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  if (!isDraggingManifest) setIsDraggingManifest(true);
                }}
                onDragLeave={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setIsDraggingManifest(false);
                }}
                onDrop={handleManifestDrop}
                className={`w-full max-w-2xl border-2 border-dashed rounded-2xl p-10 flex flex-col items-center justify-center text-gray-500 transition-colors cursor-pointer bg-white shadow-sm mb-2 ${
                  isDraggingManifest
                    ? 'border-[#0a5c48] bg-[#0a5c48]/10'
                    : 'border-gray-300 hover:bg-[#0a5c48]/5 hover:border-[#0a5c48]/30'
                }`}
              >
                <input 
                  type="file" 
                  accept=".csv, application/vnd.openxmlformats-officedocument.spreadsheetml.sheet, application/vnd.ms-excel" 
                  className="hidden" 
                  onClick={(e) => { (e.target as HTMLInputElement).value = ''; }}
                  onChange={handleFileChange}
                />
                <UploadCloud className={`w-12 h-12 mb-3 ${manifestFile ? 'text-[#0a5c48]' : 'text-[#0a5c48]/60'}`} />
                <span className="font-semibold text-gray-700 text-lg text-center">
                  {manifestFile ? manifestFile.name : 'Click to browse or drag & drop'}
                </span>
                <span className="text-sm mt-1 text-gray-500">
                  {manifestFile ? 'File verified and ready' : 'Supports .XLSX and .CSV (any file size)'}
                </span>
              </label>
              
              {/* Prominent Manifest Validation Error Banner */}
              {formErrors.manifestFile && (
                <div className="w-full max-w-2xl mt-4 p-4 bg-red-50 border border-red-200 rounded-xl flex items-start gap-3 text-red-800 text-xs sm:text-sm animate-in fade-in duration-200">
                  <X className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
                  <div className="space-y-2 flex-1 min-w-0">
                    <strong className="font-bold text-red-900 block">Manifest Validation Failed</strong>
                    <p className="text-red-700 leading-relaxed">{formErrors.manifestFile}</p>

                    {manifestMissingHeaders.length > 0 && (
                      <div className="pt-1">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-red-900 block mb-1.5">
                          Missing Mandatory Column Header(s):
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {manifestMissingHeaders.map((hdr) => (
                            <span
                              key={hdr}
                              className="px-2 py-0.5 rounded-md bg-red-100 border border-red-300 text-red-900 font-semibold text-[11px]"
                            >
                              {hdr}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {manifestRowErrors.length > 0 && (
                      <div className="pt-1">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-red-900 block mb-1.5">
                          Rows Missing Mandatory Data ({manifestRowErrors.length}):
                        </span>
                        <div className="max-h-48 overflow-y-auto bg-white/80 border border-red-200 rounded-lg divide-y divide-red-100">
                          {manifestRowErrors.slice(0, 50).map((issue) => (
                            <div key={issue.row} className="px-3 py-2 flex flex-wrap items-center gap-1.5 text-xs">
                              <span className="font-mono font-bold text-red-900 bg-red-100 px-2 py-0.5 rounded shrink-0">
                                Row {issue.row}
                              </span>
                              <span className="text-red-700">Missing / Invalid:</span>
                              {issue.missingFields.map((field) => (
                                <span
                                  key={field}
                                  className="px-2 py-0.5 rounded bg-red-50 border border-red-200 text-red-800 font-semibold text-[11px]"
                                >
                                  {field}
                                </span>
                              ))}
                            </div>
                          ))}
                          {manifestRowErrors.length > 50 && (
                            <div className="px-3 py-2 text-xs font-semibold text-red-700 bg-red-50/70">
                              + {manifestRowErrors.length - 50} more row(s) with missing mandatory fields.
                            </div>
                          )}
                        </div>
                      </div>
                    )}

                    <div className="pt-2">
                      <button
                        type="button"
                        onClick={downloadStandardTemplate}
                        className="inline-flex items-center gap-1.5 text-xs font-bold text-red-800 bg-red-100 hover:bg-red-200 px-3 py-1.5 rounded-lg transition-colors cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" /> Download Standard Template (.xlsx)
                      </button>
                    </div>
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-center gap-3 mt-3">
                <a 
                  href={encodeURI('/Surplus Market XLSX Format.xlsx')}
                  download="Surplus Market XLSX Format.xlsx"
                  onClick={(e) => {
                    e.preventDefault();
                    downloadStandardTemplate();
                  }}
                  className="flex items-center text-sm font-semibold text-[#0a5c48] hover:underline cursor-pointer"
                >
                  <Download className="w-4 h-4 mr-1.5" />
                  Download blank template
                </a>
                <span className="text-gray-300 hidden sm:inline">•</span>
                <button
                  type="button"
                  onClick={() => setShowUploadVideoModal(true)}
                  className="flex items-center text-sm font-semibold text-[#0a5c48] hover:underline cursor-pointer"
                >
                  <PlayCircle className="w-4 h-4 mr-1.5" />
                  Video on how to upload
                </button>
              </div>

              {/* Parsed Excel Inventory Sheet Data Preview Table */}
              {manifestData.length > 0 && (
                <div className="w-full mt-8">
                  <div className="bg-white border border-gray-200 rounded-2xl shadow-sm overflow-hidden">
                    <div className="p-4 bg-gray-50 border-b border-gray-200 flex flex-wrap justify-between items-center gap-3">
                      <div>
                        <h4 className="text-base font-bold !text-black !text-black text-black">Parsed Excel Data Preview ('Inventory' Sheet)</h4>
                        <p className="text-xs text-gray-500">{manifestData.length} valid item(s) parsed and validated</p>
                      </div>
                      <div className="flex gap-3 text-xs">
                        <div className="bg-white px-3 py-1.5 rounded-lg border border-gray-200">
                          <span className="text-gray-500 font-medium">Total Units: </span>
                          <span className="font-bold text-gray-900">{totalUnits.toLocaleString()}</span>
                        </div>
                        <div className="bg-white px-3 py-1.5 rounded-lg border border-gray-200">
                          <span className="text-gray-500 font-medium">Est. Retail Value: </span>
                          <span className="font-bold text-[#0a5c48]">${totalRetail.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}</span>
                        </div>
                      </div>
                    </div>

                    <div className="overflow-x-auto max-h-[400px] overflow-y-auto">
                      <table className="w-full text-left text-xs whitespace-nowrap">
                        <thead className="bg-gray-100/90 border-b border-gray-200 text-gray-600 font-bold uppercase tracking-wider text-[11px] sticky top-0 bg-gray-100 z-10">
                          <tr>
                            <th className="px-4 py-3">S.No*</th>
                            <th className="px-4 py-3 min-w-[200px]">Product Name*</th>
                            <th className="px-4 py-3 min-w-[240px] text-[#0a5c48]">Product Description*</th>
                            <th className="px-4 py-3">Category*</th>
                            <th className="px-4 py-3">Subcategory*</th>
                            <th className="px-4 py-3">Brand</th>
                            <th className="px-4 py-3">Model</th>
                            <th className="px-4 py-3 text-right">Available Qty*</th>
                            <th className="px-4 py-3 text-right">Original MSRP</th>
                            <th className="px-4 py-3 text-right">Asking Price</th>
                            <th className="px-4 py-3">Origin</th>
                            <th className="px-4 py-3">Mfg Year</th>
                            <th className="px-4 py-3">Weight</th>
                            <th className="px-4 py-3 text-center">Inspect</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                          {paginatedManifestItems.map((item) => (
                            <tr key={item.id} className="hover:bg-gray-50/70 transition-colors group">
                              <td className="px-4 py-2.5 font-mono text-gray-600">{item.sku}</td>
                              <td className="px-4 py-2.5 font-bold text-gray-900 max-w-[200px] truncate" title={item.title}>{item.title}</td>
                              <td className="px-4 py-2.5 text-gray-700 max-w-[240px] truncate" title={item.description || item.product_description}>
                                {item.description || item.product_description || '-'}
                              </td>
                              <td className="px-4 py-2.5 text-gray-700">{item.category}</td>
                              <td className="px-4 py-2.5 text-gray-600">{item.subcategory || '-'}</td>
                              <td className="px-4 py-2.5 text-gray-700 font-medium">{item.brand || '-'}</td>
                              <td className="px-4 py-2.5 text-gray-600 font-mono text-[11px]">{item.model || '-'}</td>
                              <td className="px-4 py-2.5 text-right font-bold text-gray-900">
                                <span className="bg-emerald-50 text-[#0a5c48] px-2 py-0.5 rounded-full border border-emerald-200/60 font-semibold">
                                  {Number(item.qty).toLocaleString()}
                                </span>
                              </td>
                              <td className="px-4 py-2.5 text-right text-gray-600">
                                {item.msrp ? `$${Number(item.msrp).toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}` : '-'}
                              </td>
                              <td className="px-4 py-2.5 text-right font-semibold text-[#0a5c48]">
                                {item.askPrice ? `$${Number(item.askPrice).toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}` : '-'}
                              </td>
                              <td className="px-4 py-2.5 text-gray-600">{item.country_of_origin || item.country || '-'}</td>
                              <td className="px-4 py-2.5 text-gray-600">{item.year_of_manufacture || item.year || '-'}</td>
                              <td className="px-4 py-2.5 text-gray-600">{item.gross_weight_per_unit ? `${item.gross_weight_per_unit} kg` : (item.weight ? `${item.weight} kg` : '-')}</td>
                              <td className="px-4 py-2.5 text-center">
                                <button
                                  type="button"
                                  onClick={() => setSelectedPreviewItem(item)}
                                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0a5c48] hover:text-[#084838] bg-emerald-50 hover:bg-emerald-100 border border-emerald-200/80 px-2 py-1 rounded-md transition-colors cursor-pointer"
                                  title="View all parsed fields for this item"
                                >
                                  <Eye className="w-3.5 h-3.5" />
                                  <span>View</span>
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    {/* Pagination controls for large manifests */}
                    {manifestData.length > ITEMS_PER_PAGE && (
                      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-4 py-3 bg-gray-50 border-t border-gray-200">
                        <span className="text-xs text-gray-600 font-medium">
                          Showing <strong className="text-gray-900">{((manifestPage - 1) * ITEMS_PER_PAGE) + 1}</strong> to <strong className="text-gray-900">{Math.min(manifestPage * ITEMS_PER_PAGE, manifestData.length)}</strong> of <strong className="text-[#0a5c48]">{manifestData.length.toLocaleString()}</strong> parsed SKUs
                        </span>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setManifestPage(p => Math.max(1, p - 1))}
                            disabled={manifestPage === 1}
                            className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-gray-200 bg-white text-gray-700 hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors shadow-xs"
                          >
                            Previous
                          </button>
                          <span className="text-xs text-gray-600 px-2 font-mono">
                            Page {manifestPage} of {totalManifestPages}
                          </span>
                          <button
                            type="button"
                            onClick={() => setManifestPage(p => Math.min(totalManifestPages, p + 1))}
                            disabled={manifestPage === totalManifestPages}
                            className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-gray-200 bg-white text-gray-700 hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors shadow-xs"
                          >
                            Next
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* STEP 2: All Lot Details */}
          {currentStep === 2 && (
            <div className="w-full max-w-5xl mx-auto space-y-10 pb-6 pt-4">
              
              {/* Core Listing Details */}
              <section className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm">
                <h4 className="text-lg font-bold !text-black !text-black text-black border-b border-gray-100 pb-3 mb-6">Listing Details</h4>
                <div className="space-y-5">
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1.5">Listing Title <span className="text-red-500">*</span></label>
                    <FastInput 
                      type="text" 
                      className="w-full bg-white border border-gray-300 rounded-lg px-4 py-2.5 text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#0a5c48] focus:border-transparent transition-shadow shadow-sm placeholder-gray-400" 
                      placeholder="e.g. 1 Pallet - 50 Pcs - Electronics - Returns - Target" 
                      value={formData.title}
                      onValueChange={val => handleInputChange('title', val)}
                    />
                    {renderError('title')}
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="block text-sm font-semibold text-gray-700">Lot Description & Notes <span className="text-red-500">*</span></label>
                      {manifestData.length > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            const desc = `Wholesale lot inventory consisting of ${totalUnits.toLocaleString()} total units across ${manifestData.length} distinct SKUs in ${formData.category || 'Surplus Inventory'}. Prominent brands include: ${formData.keyBrands || 'Various'}. Est. Retail MSRP: $${totalRetail.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}. Verified inventory manifest with itemized SKUs, model numbers, and product descriptions attached.`;
                            handleInputChange('description', desc);
                          }}
                          className="text-xs font-semibold text-[#0a5c48] hover:text-[#084838] flex items-center gap-1 hover:underline cursor-pointer"
                        >
                          <Sparkles className="w-3.5 h-3.5" />
                          <span>Generate from manifest</span>
                        </button>
                      )}
                    </div>
                    <FastTextarea 
                      rows={4} 
                      className="w-full bg-white border border-gray-300 rounded-lg px-4 py-3 text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#0a5c48] focus:border-transparent transition-shadow shadow-sm placeholder-gray-400 resize-y" 
                      placeholder="Describe the lot context, packaging condition, and any 'sold as-is' terms..." 
                      value={formData.description}
                      onValueChange={val => handleInputChange('description', val)}
                    ></FastTextarea>
                    {renderError('description')}
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1.5">Key Brands Included <span className="text-red-500">*</span></label>
                    <FastInput 
                      type="text" 
                      className="w-full bg-white border border-gray-300 rounded-lg px-4 py-2.5 text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#0a5c48] focus:border-transparent transition-shadow shadow-sm placeholder-gray-400" 
                      placeholder="e.g. DeWalt, Milwaukee, Bosch, Schneider, Siemens" 
                      value={formData.keyBrands}
                      onValueChange={val => handleInputChange('keyBrands', val)}
                    />
                    {renderError('keyBrands')}
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                      Product & Warehouse Images / Videos <span className="text-red-500">*</span>
                    </label>
                    <label className="w-full border-2 border-dashed border-gray-300 rounded-xl p-6 flex flex-col items-center justify-center text-gray-500 hover:bg-[#0a5c48]/5 hover:border-[#0a5c48]/40 transition-colors cursor-pointer bg-white shadow-xs">
                      <input 
                        type="file" 
                        accept="image/*,video/*" 
                        multiple 
                        className="hidden" 
                        onChange={handleMediaUpload}
                      />
                      <div className="flex items-center gap-2 mb-2 text-[#0a5c48]">
                        <ImageIcon className="w-6 h-6" />
                        <Film className="w-6 h-6" />
                      </div>
                      <span className="font-semibold text-gray-800 text-sm">
                        Click to upload product photos or warehouse lot videos
                      </span>
                      <span className="text-xs text-gray-400 mt-1">
                        Upload multiple files • PNG, JPG, WEBP, MP4, MOV (Max 50MB per file)
                      </span>
                    </label>
                    {renderError('mediaFiles')}

                    {/* Media Previews */}
                    {mediaPreviews.length > 0 && (
                      <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-3">
                        {mediaPreviews.map(({ file, url }, idx) => (
                          <div key={idx} className="relative group rounded-xl border border-gray-200 overflow-hidden bg-gray-50 p-2 flex flex-col items-center justify-center text-center">
                            {file.type.startsWith('video/') ? (
                              <div className="w-full h-20 bg-gray-900 rounded-lg flex flex-col items-center justify-center text-white">
                                <Film className="w-6 h-6 text-emerald-400 mb-1" />
                                <span className="text-[10px] truncate max-w-[90%] px-1">{file.name}</span>
                              </div>
                            ) : (
                              <div className="w-full h-20 rounded-lg overflow-hidden relative bg-gray-200">
                                <img 
                                  src={url} 
                                  alt={file.name} 
                                  className="w-full h-full object-cover" 
                                />
                              </div>
                            )}
                            <span className="text-[11px] font-medium text-gray-700 truncate w-full mt-1.5 px-1">{file.name}</span>
                            <span className="text-[10px] text-gray-400">{(file.size / (1024 * 1024)).toFixed(1)} MB</span>
                            <button 
                              type="button"
                              onClick={() => removeMediaFile(idx)}
                              className="absolute top-1 right-1 p-1 bg-red-500 text-white rounded-full opacity-90 hover:opacity-100 transition-opacity shadow-sm"
                              title="Remove media"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </section>

              {/* Category & Percentage Breakdown */}
              <section className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm">
                <h4 className="text-lg font-bold !text-black !text-black text-black border-b border-gray-100 pb-3 mb-6 flex items-center gap-2">
                  <Tag className="w-5 h-5 text-[#0a5c48]" /> Category & Percentage Breakdown
                </h4>
                <p className="text-[15px] text-gray-500 mb-4">Select categories with their inventory percentage allocations</p>

                {/* Column Headers (Shown Once) */}
                <div className="grid grid-cols-12 gap-3 mb-2 px-1 text-xs font-bold text-gray-700 uppercase tracking-wider">
                  <div className="col-span-7">Category <span className="text-red-500">*</span></div>
                  <div className="col-span-4">Allocation <span className="text-red-500">*</span></div>
                  <div className="col-span-1"></div>
                </div>

                <div className="space-y-3 mb-5">
                  {categoryAllocations.map((item) => (
                    <div key={item.id} className="grid grid-cols-12 gap-3 items-center">
                      <div className="col-span-7">
                        <Select
                          options={categorySelectOptions}
                          styles={customSelectStyles}
                          value={categorySelectOptions.find(opt => opt.value === item.category) || (item.category ? { value: item.category, label: item.category } : null)}
                          onChange={(option: any) => {
                            const val = option ? option.value : '';
                            updateCategoryAllocation(item.id, 'category', val);
                            if (item.id === categoryAllocations[0].id) {
                              setFormData(prev => ({ ...prev, category: val }));
                            }
                          }}
                          placeholder="Select Category"
                        />
                      </div>

                      <div className="col-span-4 relative">
                        <FastInput 
                          type="number" 
                          min="0"
                          max="100"
                          className="w-full bg-white border border-gray-300 rounded-lg pl-3 pr-8 py-2 text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#0a5c48] focus:border-transparent transition-shadow shadow-xs text-sm" 
                          value={item.allocation}
                          onValueChange={val => updateCategoryAllocation(item.id, 'allocation', Math.max(0, Math.min(100, Number(val) || 0)))}
                        />
                        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 font-bold text-xs">%</span>
                      </div>

                      <div className="col-span-1 flex items-center justify-center">
                        {categoryAllocations.length > 1 && (
                          <button 
                            type="button"
                            onClick={() => removeCategoryAllocation(item.id)}
                            className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                            title="Remove category"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="flex justify-between items-center flex-wrap gap-3 pt-2">
                  <button 
                    type="button" 
                    onClick={addCategoryAllocation}
                    className="flex items-center text-[13px] font-bold text-[#0a5c48] bg-[#0a5c48]/10 px-5 py-2.5 rounded-full hover:bg-[#0a5c48]/20 transition-colors cursor-pointer"
                  >
                    <Plus className="w-4 h-4 mr-1.5" /> Add Another Category
                  </button>
                  
                  <div className={`flex items-center text-[13px] font-bold px-5 py-2.5 rounded-full transition-colors ${
                    totalAllocationPercentage === 100 
                      ? 'text-[#0a5c48] bg-[#e0f0e9]' 
                      : 'text-amber-800 bg-amber-100'
                  }`}>
                    <Percent className="w-4 h-4 mr-1.5" /> Total Allocation: {totalAllocationPercentage}%
                    {totalAllocationPercentage === 100 ? (
                      <Check className="w-4 h-4 ml-1.5 text-[#0a5c48]" />
                    ) : (
                      <span className="ml-2 font-normal text-xs text-amber-700">(Target: 100%)</span>
                    )}
                  </div>
                </div>
              </section>

              {/* Source & Condition */}
              <section className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm">
                <h4 className="text-lg font-bold !text-black !text-black text-black border-b border-gray-100 pb-3 mb-6 flex items-center gap-2">
                  <Check className="w-5 h-5 text-[#0a5c48]" /> Condition & Source
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1.5">Condition <span className="text-red-500">*</span></label>
                    <Select
                      options={conditionOptions}
                      styles={customSelectStyles}
                      value={conditionOptions.find(opt => opt.value === formData.condition) || null}
                      onChange={(option: any) => handleInputChange('condition', option ? option.value : '')}
                      placeholder="Select Condition"
                    />
                    {renderError('condition')}
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1.5">Source Type <span className="text-red-500">*</span></label>
                    <Select
                      options={sourceTypeOptions}
                      styles={customSelectStyles}
                      value={sourceTypeOptions.find(opt => opt.value === formData.sourceType) || null}
                      onChange={(option: any) => handleInputChange('sourceType', option ? option.value : '')}
                      placeholder="Select Source Type"
                    />
                    {renderError('sourceType')}
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1.5">Inventory / Stock Age</label>
                    <Select
                      options={stockAgeOptions}
                      styles={customSelectStyles}
                      value={stockAgeOptions.find(opt => opt.value === formData.stockAge) || null}
                      onChange={(option: any) => handleInputChange('stockAge', option ? option.value : '')}
                      placeholder="Select Stock Age"
                    />
                  </div>
                </div>

                {/* 3rd Party Certificate Option */}
                <div className="mt-5 p-4 bg-gray-50 rounded-xl border border-gray-200">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <ShieldCheck className="w-5 h-5 text-[#0a5c48]" />
                      <div>
                        <span className="block font-semibold text-gray-900 text-sm">3rd Party Certificate Available</span>
                        <span className="text-xs text-gray-500">Enable if material test reports or manufacturer calibration certs are available</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2.5">
                      <span className="text-xs font-bold text-gray-600">{formData.certificate ? 'Yes' : 'No'}</span>
                      <label className="relative inline-flex items-center cursor-pointer">
                        <input
                          type="checkbox"
                          className="sr-only peer"
                          checked={formData.certificate}
                          onChange={e => {
                            const checked = e.target.checked;
                            handleInputChange('certificate', checked);
                            if (!checked) {
                              handleInputChange('certificateDocument', null);
                            }
                          }}
                        />
                        <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#0a5c48]"></div>
                      </label>
                    </div>
                  </div>

                  {formData.certificate && (
                    <div className="pt-3 mt-3 border-t border-gray-200/70 space-y-2">
                      <label className="text-xs font-bold text-gray-700 block flex items-center justify-between">
                        <span>Upload Certificate / Test Report Document</span>
                        <span className="text-[11px] font-normal text-gray-400">PDF, JPG, PNG (Max 10MB)</span>
                      </label>

                      {!formData.certificateDocument ? (
                        <label className="border-2 border-dashed border-gray-300 hover:border-[#0a5c48] bg-white hover:bg-emerald-50/30 rounded-xl p-4 flex flex-col items-center justify-center gap-1.5 cursor-pointer transition-colors group">
                          <UploadCloud className="w-5 h-5 text-gray-400 group-hover:text-[#0a5c48]" />
                          <span className="text-xs font-bold text-gray-700 group-hover:text-[#0a5c48]">Click to upload 3rd party certificate / test report</span>
                          <span className="text-[11px] text-gray-400">Calibration certificate, material test report, or compliance doc</span>
                          <input
                            type="file"
                            accept=".pdf,image/png,image/jpeg,image/webp"
                            className="hidden"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) {
                                handleInputChange('certificateDocument', file);
                              }
                            }}
                          />
                        </label>
                      ) : (
                        <div className="flex items-center justify-between p-3 bg-emerald-50/80 border border-emerald-200 rounded-xl text-xs">
                          <div className="flex items-center gap-2 overflow-hidden">
                            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                            <span className="font-semibold text-gray-800 truncate" title={formData.certificateDocument.name}>
                              {formData.certificateDocument.name}
                            </span>
                            <span className="text-gray-400 text-[11px] shrink-0">
                              ({(formData.certificateDocument.size / (1024 * 1024)).toFixed(2)} MB)
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleInputChange('certificateDocument', null)}
                            className="p-1 text-gray-400 hover:text-red-500 rounded-md hover:bg-white transition-colors cursor-pointer"
                            title="Remove certificate"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </section>

              {/* Logistics & Metrics */}
              <section className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm">
                <h4 className="text-lg font-bold !text-black !text-black text-black border-b border-gray-100 pb-3 mb-6 flex items-center gap-2">
                  <svg className="w-5 h-5 text-[#0a5c48]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg>
                  Metrics & Logistics
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                      Inventory Country <span className="text-red-500">*</span>
                    </label>
                    <Select
                      options={countryOptions}
                      styles={customSelectStyles}
                      value={countryOptions.find(c => c.value === formData.inventoryCountry) || (formData.inventoryCountry ? { value: formData.inventoryCountry, label: formData.inventoryCountry } : null)}
                      onChange={(option: any) => {
                        const val = option ? option.value : '';
                        handleInputChange('inventoryCountry', val);
                      }}
                      placeholder="Select Country"
                      isSearchable={true}
                      isClearable={true}
                    />
                    {renderError('inventoryCountry')}
                  </div>
                  <div className={`relative ${showLocationSuggestions ? 'z-30' : ''}`} ref={locationSearchRef}>
                    <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                      Inventory Location <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <input 
                        type="text"
                        className="w-full bg-white border border-gray-300 rounded-lg pl-9 pr-9 py-2.5 text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#0a5c48] focus:border-transparent transition-shadow shadow-sm placeholder-gray-400 text-sm"
                        placeholder={formData.inventoryCountry ? `Search area, town, or city in ${formData.inventoryCountry}...` : "Type real location (e.g. Kakkodi, Jebel Ali)..."}
                        value={formData.location}
                        onChange={handleLocationInputChange}
                        onFocus={() => {
                          if (locationSuggestions.length > 0 || isSearchingLocation) setShowLocationSuggestions(true);
                        }}
                      />
                      <MapPin className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
                      {isSearchingLocation ? (
                        <div className="w-4 h-4 border-2 border-[#0a5c48] border-t-transparent rounded-full animate-spin absolute right-3 top-3"></div>
                      ) : formData.location ? (
                        <button 
                          type="button" 
                          onClick={() => {
                            handleInputChange('location', '');
                            setLocationSuggestions([]);
                            setShowLocationSuggestions(false);
                          }}
                          className="text-gray-400 hover:text-gray-600 absolute right-3 top-2.5 p-0.5"
                          title="Clear location"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      ) : null}
                    </div>

                    {/* Real Location Autocomplete Floating Dropdown */}
                    {showLocationSuggestions && (
                      <div className="absolute z-50 left-0 right-0 mt-1.5 bg-white border border-gray-200 rounded-xl shadow-2xl overflow-hidden max-h-64 overflow-y-auto">
                        <div className="p-2.5 bg-gray-50 border-b border-gray-100 text-[11px] font-semibold text-gray-500 uppercase tracking-wider flex items-center justify-between">
                          <span className="flex items-center gap-1.5">
                            <MapPin className="w-3.5 h-3.5 text-[#0a5c48]" />
                            Location Suggestions
                          </span>
                          {formData.inventoryCountry && (
                            <span className="text-emerald-700 font-bold bg-emerald-50 px-2 py-0.5 rounded text-[10px]">
                              {formData.inventoryCountry}
                            </span>
                          )}
                        </div>

                        {isSearchingLocation && locationSuggestions.length === 0 ? (
                          <div className="p-4 text-center text-sm text-gray-500 flex items-center justify-center gap-2">
                            <div className="w-4 h-4 border-2 border-[#0a5c48] border-t-transparent rounded-full animate-spin"></div>
                            <span>Searching locations for &quot;{formData.location}&quot;...</span>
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
                        ) : !isSearchingLocation && formData.location?.trim().length >= 2 ? (
                          <div className="p-3.5 text-center text-xs text-gray-500">
                            No specific place found. You can keep &quot;{formData.location}&quot; as custom location.
                          </div>
                        ) : null}
                      </div>
                    )}
                    {renderError('location')}
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1.5">Number of Distinct SKUs <span className="text-red-500">*</span></label>
                    <FastInput 
                      type="number" 
                      min="1"
                      className="w-full bg-white border border-gray-300 rounded-lg px-4 py-2.5 text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#0a5c48] focus:border-transparent transition-shadow shadow-sm placeholder-gray-400" 
                      placeholder={manifestData.length ? `${manifestData.length} (from manifest)` : "e.g. 25"} 
                      value={formData.distinctSkus}
                      onValueChange={val => handleInputChange('distinctSkus', val)}
                    />
                    {renderError('distinctSkus')}
                  </div>

                  <div className="col-span-1 sm:col-span-3 border-t border-gray-100 my-1"></div>

                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1.5">Total Units / Quantity <span className="text-red-500">*</span></label>
                    <FastInput 
                      type="text" 
                      className="w-full bg-white border border-gray-300 rounded-lg px-4 py-2.5 text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#0a5c48] focus:border-transparent transition-shadow shadow-sm placeholder-gray-400" 
                      placeholder={totalUnits ? `${totalUnits.toLocaleString()} (from manifest)` : "e.g. 1500"} 
                      value={formData.manualUnits}
                      onValueChange={val => handleInputChange('manualUnits', val)}
                    />
                    {renderError('manualUnits')}
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1.5">Primary Unit Type <span className="text-red-500">*</span></label>
                    <Select
                      options={unitTypeOptions}
                      styles={customSelectStyles}
                      value={unitTypeOptions.find(opt => opt.value === formData.unitType) || null}
                      onChange={(option: any) => handleInputChange('unitType', option ? option.value : '')}
                      placeholder="Select Unit Type"
                    />
                    {renderError('unitType')}
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1.5">Total Weight</label>
                    <FastInput 
                      type="text" 
                      className="w-full bg-white border border-gray-300 rounded-lg px-4 py-2.5 text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#0a5c48] focus:border-transparent transition-shadow shadow-sm placeholder-gray-400" 
                      placeholder="e.g. 500 lbs" 
                      value={formData.weight}
                      onValueChange={val => handleInputChange('weight', val)}
                    />
                  </div>

                  <div className="col-span-1 sm:col-span-3 border-t border-gray-100 my-1"></div>

                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1.5">Load Type <span className="text-red-500">*</span></label>
                    <Select
                      options={loadTypeOptions}
                      styles={customSelectStyles}
                      value={loadTypeOptions.find(opt => opt.value === formData.loadType) || null}
                      onChange={(option: any) => handleInputChange('loadType', option ? option.value : '')}
                      placeholder="Select Load Type"
                    />
                    {renderError('loadType')}
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1.5">Shipping Size <span className="text-red-500">*</span></label>
                    <Select
                      options={shippingSizeOptions}
                      styles={customSelectStyles}
                      value={shippingSizeOptions.find(opt => opt.value === formData.shippingSize) || null}
                      onChange={(option: any) => handleInputChange('shippingSize', option ? option.value : '')}
                      placeholder="Select Shipping Size"
                    />
                    {renderError('shippingSize')}
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1.5">Lot Size <span className="text-red-500">*</span></label>
                    <FastInput 
                      type="text" 
                      className="w-full bg-white border border-gray-300 rounded-lg px-4 py-2.5 text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#0a5c48] focus:border-transparent transition-shadow shadow-sm placeholder-gray-400" 
                      placeholder="e.g. 1 Pallet" 
                      value={formData.lotSize}
                      onValueChange={val => handleInputChange('lotSize', val)}
                    />
                    {renderError('lotSize')}
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1.5">Pallet Count <span className="text-red-500">*</span></label>
                    <FastInput 
                      type="number" 
                      className="w-full bg-white border border-gray-300 rounded-lg px-4 py-2.5 text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#0a5c48] focus:border-transparent transition-shadow shadow-sm" 
                      value={formData.palletCount}
                      onValueChange={val => handleInputChange('palletCount', Number(val))}
                    />
                    {renderError('palletCount')}
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-sm font-semibold text-gray-700 mb-1.5">Shipping Terms</label>
                    <Select
                      options={shippingTermsOptions}
                      styles={customSelectStyles}
                      value={shippingTermsOptions.find(opt => opt.value === formData.shippingTerms) || null}
                      onChange={(option: any) => handleInputChange('shippingTerms', option ? option.value : '')}
                      placeholder="Select Shipping Terms"
                    />
                  </div>
                </div>
              </section>

              {/* Pricing & Terms */}
              <section className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm">
                <h4 className="text-lg font-bold !text-black !text-black text-black border-b border-gray-100 pb-3 mb-5 flex items-center justify-between">
                  <span className="flex items-center gap-2">
                    <DollarSign className="w-5 h-5 text-[#0a5c48]" /> Pricing & Terms
                  </span>
                </h4>

                {/* Open for offers Checkbox */}
                <div className="p-4 bg-emerald-50/60 border border-emerald-200/80 rounded-xl mb-5 flex items-center justify-between transition-all">
                  <label className="flex items-center gap-3 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      id="openForOffersCheckbox"
                      checked={formData.openForOffers}
                      onChange={(e) => {
                        const checked = e.target.checked;
                        handleInputChange('openForOffers', checked);
                        if (checked) {
                          handleInputChange('askPrice', '0');
                          handleInputChange('saleMethod', 'offer');
                          setFormErrors(prev => {
                            const copy = { ...prev };
                            delete copy.askPrice;
                            delete copy.saleMethod;
                            return copy;
                          });
                        } else {
                          handleInputChange('askPrice', '');
                          handleInputChange('saleMethod', '');
                        }
                      }}
                      className="w-5 h-5 text-[#0a5c48] border-gray-300 rounded focus:ring-[#0a5c48] cursor-pointer accent-[#0a5c48]"
                    />
                    <div>
                      <span className="text-sm font-bold text-gray-900 block">Open for offers</span>
                      <span className="text-xs text-gray-500 block">
                        Allow buyers to propose custom offers (Liquidation price not required)
                      </span>
                    </div>
                  </label>
                  {formData.openForOffers && (
                    <span className="text-xs font-bold text-[#0a5c48] bg-[#e0f0e9] px-3 py-1 rounded-full shrink-0">
                      Offers Enabled
                    </span>
                  )}
                </div>

                <div className="space-y-5">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-1.5">Currency <span className="text-red-500">*</span></label>
                      <Select
                        options={currencyOptions}
                        styles={customSelectStyles}
                        value={currencyOptions.find(opt => opt.value === formData.currency) || currencyOptions[0]}
                        onChange={(option: any) => handleInputChange('currency', option ? option.value : 'USD - US Dollar')}
                        placeholder="Select Currency"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-1.5">MSRP <span className="text-red-500">*</span></label>
                      <div className="relative">
                        <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 font-medium">
                          {pricingAnalysis.currSymbol === 'AED' ? 'AED' : pricingAnalysis.currSymbol === 'SAR' ? 'SAR' : '$'}
                        </span>
                        <FastInput
                          type="number"
                          step="0.01"
                          min="0"
                          className="w-full bg-white border border-gray-300 rounded-lg pl-10 pr-4 py-2.5 text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#0a5c48] focus:border-transparent transition-shadow shadow-sm font-medium placeholder-gray-400"
                          placeholder={totalRetail ? `${totalRetail.toFixed(2)} (from manifest)` : "e.g. 50000.00"}
                          value={formData.msrp}
                          onValueChange={val => handleInputChange('msrp', val)}
                        />
                      </div>
                      {renderError('msrp')}
                    </div>

                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                        Liquidation Price (Surplus Payout) {!formData.openForOffers && <span className="text-red-500">*</span>}
                      </label>
                      <div className="relative flex items-center">
                        <span className={`absolute left-4 top-1/2 -translate-y-1/2 font-medium ${formData.openForOffers ? 'text-gray-400' : 'text-gray-500'}`}>
                          {pricingAnalysis.currSymbol === 'AED' ? 'AED' : pricingAnalysis.currSymbol === 'SAR' ? 'SAR' : '$'}
                        </span>
                        <FastInput 
                          type="number" 
                          step="0.01"
                          min="0"
                          disabled={formData.openForOffers}
                          readOnly={formData.openForOffers}
                          className={`w-full rounded-lg pl-10 ${(!formData.openForOffers && pricingAnalysis.hasMsrp) ? 'pr-32' : 'pr-4'} py-2.5 transition-shadow shadow-sm font-medium ${
                            formData.openForOffers 
                              ? 'bg-gray-100 text-gray-400 border border-gray-200 cursor-not-allowed select-none' 
                              : 'bg-white text-gray-900 border border-gray-300 focus:outline-none focus:ring-2 focus:ring-[#0a5c48] focus:border-transparent placeholder-gray-400'
                          }`}
                          placeholder="0.00" 
                          value={formData.openForOffers ? '0' : formData.askPrice}
                          onValueChange={val => {
                            if (!formData.openForOffers) {
                              handleInputChange('askPrice', val);
                            }
                          }}
                        />
                        {!formData.openForOffers && pricingAnalysis.hasMsrp && (
                          <button
                            type="button"
                            onClick={() => handleInputChange('askPrice', pricingAnalysis.maxAllowedPrice)}
                            className="absolute right-2 px-2.5 py-1 text-xs font-semibold rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 transition-all cursor-pointer flex items-center gap-1 shadow-xs"
                            title="Click to apply suggested max price (60% discount)"
                          >
                            <span>Max: {pricingAnalysis.currSymbol} {pricingAnalysis.maxAllowedPrice}</span>
                          </button>
                        )}
                      </div>
                      {!formData.openForOffers && renderError('askPrice')}
                    </div>
                  </div>

                  {/* Real-time Discount & Liquidation Verification Pill */}
                  {!formData.openForOffers && pricingAnalysis.hasMsrp && pricingAnalysis.hasAsk && (
                    <div>
                      {pricingAnalysis.meetsMinDiscount ? (
                        <div className="flex items-center gap-2 p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 text-xs sm:text-sm font-semibold">
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                          <span>
                            Valid Liquidation Price: <strong>{pricingAnalysis.discountPercent}% discount</strong> off MSRP (meets minimum 60% requirement).
                          </span>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2 p-3 bg-amber-50 border border-amber-200 rounded-xl text-amber-800 text-xs sm:text-sm font-medium">
                          <span className="w-2.5 h-2.5 rounded-full bg-amber-500 shrink-0" />
                          <span>
                            {pricingAnalysis.error}
                          </span>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Excluded Export Countries */}
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1.5">Excluded Export Countries (Optional)</label>
                    <Select
                      isMulti
                      options={excludedCountriesOptions}
                      styles={customSelectStyles}
                      value={excludedCountriesOptions.filter(c => formData.excludedCountries.includes(c.value))}
                      onChange={(options: any) => handleInputChange('excludedCountries', options ? options.map((o: any) => o.value) : [])}
                      placeholder="Select countries to exclude from sale..."
                    />
                  </div>

                  {/* Sale Method (Hidden when open for offers is checked; required when unchecked) */}
                  {!formData.openForOffers && (
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                        Sale Method <span className="text-red-500">*</span>
                      </label>
                      <Select
                        options={saleMethodOptions}
                        styles={customSelectStyles}
                        value={saleMethodOptions.find(opt => opt.value === formData.saleMethod) || null}
                        onChange={(option: any) => handleInputChange('saleMethod', option ? option.value : '')}
                        placeholder="Select Sale Method"
                      />
                      {renderError('saleMethod')}
                    </div>
                  )}
                </div>
              </section>

            </div>
          )}

          {/* STEP 3: Review & Submit */}
          {currentStep === 3 && (
            <div className="w-full max-w-5xl mx-auto space-y-6 pb-6 pt-4">
              <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 flex items-center justify-between text-emerald-950 text-sm font-medium shadow-xs">
                <div className="flex items-center gap-3">
                  <Info className="w-5 h-5 text-[#0a5c48] shrink-0" />
                  <span>Please review all details carefully before submitting your lot listing for review and publication.</span>
                </div>
              </div>

              {(!session?.user || !isProfileComplete(session?.user)) && (
                <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-amber-900 text-sm shadow-xs">
                  <div className="flex items-center gap-3">
                    <Info className="w-5 h-5 text-amber-600 shrink-0" />
                    <div>
                      <span className="font-bold block text-gray-900">
                        {!session?.user ? 'Sign In Required' : 'Profile Completion Required'}
                      </span>
                      <span className="text-amber-700 text-xs">
                        {!session?.user
                          ? 'You must be signed in to submit a lot inventory listing.'
                          : 'You must complete your profile (country, business location, category) before submitting a lot inventory listing.'}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      if (!session?.user) {
                        setAuthModalStep(1);
                        setIsAuthMandatory(false);
                      } else {
                        setAuthModalStep(3);
                        setIsAuthMandatory(true);
                      }
                      setShowAuthModal(true);
                    }}
                    className="px-4 py-2 bg-[#0a5c48] hover:bg-[#084838] text-white font-bold rounded-xl text-xs flex items-center justify-center gap-1.5 transition-all shadow-xs cursor-pointer shrink-0"
                  >
                    {!session?.user ? 'Sign In' : 'Complete Profile'}
                  </button>
                </div>
              )}

              {/* Section 1: Manifest File Overview */}
              <section className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm">
                <div className="flex justify-between items-center border-b border-gray-100 pb-3 mb-4">
                  <h4 className="text-lg font-bold !text-black !text-black text-black flex items-center gap-2">
                    <FileSpreadsheet className="w-5 h-5 text-[#0a5c48]" /> Inventory Manifest File
                  </h4>
                  <button
                    type="button"
                    onClick={() => setCurrentStep(1)}
                    className="flex items-center gap-1.5 text-xs font-bold text-[#0a5c48] hover:underline bg-[#0a5c48]/10 px-3.5 py-1.5 rounded-lg transition-colors cursor-pointer"
                  >
                    <Edit2 className="w-3.5 h-3.5" /> Edit Manifest
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 bg-gray-50 p-4 rounded-xl text-xs border border-gray-200/70">
                  <div>
                    <span className="text-gray-500 block font-medium">Uploaded File:</span>
                    <span className="font-bold text-gray-900 truncate block mt-0.5">{manifestFile?.name || 'N/A'}</span>
                  </div>
                  <div>
                    <span className="text-gray-500 block font-medium">Total Manifest SKUs:</span>
                    <span className="font-bold text-gray-900 block mt-0.5">{manifestData.length} items parsed</span>
                  </div>
                  <div>
                    <span className="text-gray-500 block font-medium">Total Units & Est. Retail Value:</span>
                    <span className="font-bold text-[#0a5c48] block mt-0.5">{totalUnits.toLocaleString()} units • ${totalRetail.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}</span>
                  </div>
                </div>
              </section>

              {/* Section 2: Listing Information & Media */}
              <section className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm">
                <div className="flex justify-between items-center border-b border-gray-100 pb-3 mb-4">
                  <h4 className="text-lg font-bold !text-black !text-black text-black flex items-center gap-2">
                    <Tag className="w-5 h-5 text-[#0a5c48]" /> Listing Details & Media
                  </h4>
                  <button
                    type="button"
                    onClick={() => setCurrentStep(2)}
                    className="flex items-center gap-1.5 text-xs font-bold text-[#0a5c48] hover:underline bg-[#0a5c48]/10 px-3.5 py-1.5 rounded-lg transition-colors cursor-pointer"
                  >
                    <Edit2 className="w-3.5 h-3.5" /> Edit Details
                  </button>
                </div>

                <div className="space-y-4 text-xs sm:text-sm">
                  <div>
                    <span className="text-gray-500 font-medium block text-xs">Listing Title:</span>
                    <span className="font-bold text-gray-900 block text-base mt-0.5">{formData.title || 'N/A'}</span>
                  </div>

                  <div>
                    <span className="text-gray-500 font-medium block text-xs">Description & Notes:</span>
                    <p className="text-gray-700 bg-gray-50 p-3.5 rounded-xl whitespace-pre-wrap text-xs font-mono border border-gray-200/80 mt-1">
                      {formData.description || 'N/A'}
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                    <div>
                      <span className="text-gray-500 font-medium block text-xs">Key Brands Included:</span>
                      <span className="font-semibold text-gray-900 block mt-0.5">{formData.keyBrands || 'N/A'}</span>
                    </div>
                    <div>
                      <span className="text-gray-500 font-medium block text-xs">Product / Warehouse Media:</span>
                      <span className="font-semibold text-gray-900 block mt-0.5">{mediaFiles.length} file(s) attached</span>
                    </div>
                  </div>

                  {mediaFiles.length > 0 && (
                    <div className="flex gap-3 overflow-x-auto pt-2">
                      {mediaFiles.map((f, i) => (
                        <div key={i} className="w-20 h-20 rounded-xl border border-gray-200 overflow-hidden bg-gray-100 shrink-0 relative flex items-center justify-center shadow-xs">
                          {f.type.startsWith('video/') ? (
                            <div className="w-full h-full bg-gray-900 flex flex-col items-center justify-center text-white p-1 text-center">
                              <Film className="w-6 h-6 text-emerald-400 mb-1" />
                              <span className="text-[9px] truncate w-full">{f.name}</span>
                            </div>
                          ) : (
                            <img src={mediaPreviews[i]?.url || ""} alt={f.name} className="w-full h-full object-cover" />
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </section>

              {/* Section 3: Breakdown, Condition, Logistics & Pricing */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Category Breakdown & Condition */}
                <section className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm flex flex-col justify-between">
                  <div>
                    <div className="flex justify-between items-center border-b border-gray-100 pb-3 mb-4">
                      <h4 className="text-base font-bold !text-black !text-black text-black flex items-center gap-2">
                        <Check className="w-4 h-4 text-[#0a5c48]" /> Categories & Condition
                      </h4>
                      <button
                        type="button"
                        onClick={() => setCurrentStep(2)}
                        className="text-xs font-bold text-[#0a5c48] hover:underline"
                      >
                        Edit
                      </button>
                    </div>

                    <div className="space-y-4 text-xs">
                      <div>
                        <span className="text-gray-500 block font-medium mb-1.5">Category Breakdown:</span>
                        <div className="space-y-1.5 bg-gray-50 p-3 rounded-xl border border-gray-200/70">
                          {categoryAllocations.map(cat => (
                            <div key={cat.id} className="flex justify-between font-medium text-gray-800">
                              <span>{cat.category}</span>
                              <span className="font-bold text-[#0a5c48]">{cat.allocation}%</span>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-3 pt-3 border-t border-gray-100">
                        <div>
                          <span className="text-gray-500 block">Condition:</span>
                          <span className="font-bold text-gray-900">{formData.condition || 'N/A'}</span>
                        </div>
                        <div>
                          <span className="text-gray-500 block">Source Type:</span>
                          <span className="font-bold text-gray-900">{formData.sourceType || 'N/A'}</span>
                        </div>
                        <div>
                          <span className="text-gray-500 block">Stock Age:</span>
                          <span className="font-bold text-gray-900">{formData.stockAge || 'N/A'}</span>
                        </div>
                        <div>
                          <span className="text-gray-500 block">3rd Party Certificate:</span>
                          <span className="font-bold text-gray-900">{formData.certificate ? 'Available' : 'No'}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </section>

                {/* Logistics & Pricing Summary */}
                <section className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm flex flex-col justify-between">
                  <div>
                    <div className="flex justify-between items-center border-b border-gray-100 pb-3 mb-4">
                      <h4 className="text-base font-bold !text-black !text-black text-black flex items-center gap-2">
                        <DollarSign className="w-4 h-4 text-[#0a5c48]" /> Pricing & Logistics Summary
                      </h4>
                      <button
                        type="button"
                        onClick={() => setCurrentStep(2)}
                        className="text-xs font-bold text-[#0a5c48] hover:underline"
                      >
                        Edit
                      </button>
                    </div>

                    <div className="space-y-3.5 text-xs">
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <span className="text-gray-500 block">Inventory Location:</span>
                          <span className="font-bold text-gray-900">
                            {formData.location || (formData.inventoryCountry ? `${formData.inventoryCountry}` : 'N/A')}
                          </span>
                        </div>
                        <div>
                          <span className="text-gray-500 block">Distinct SKUs / Units:</span>
                          <span className="font-bold text-gray-900">{formData.distinctSkus} SKUs • {formData.manualUnits} Units</span>
                        </div>
                        <div>
                          <span className="text-gray-500 block">Shipping Size / Pallets:</span>
                          <span className="font-bold text-gray-900">{formData.shippingSize} ({formData.palletCount} pallets)</span>
                        </div>
                        <div>
                          <span className="text-gray-500 block">Shipping Terms:</span>
                          <span className="font-bold text-gray-900">{formData.shippingTerms || 'N/A'}</span>
                        </div>
                      </div>

                      <div className="pt-3 border-t border-gray-100 bg-emerald-50/70 p-3.5 rounded-xl space-y-1.5 border border-emerald-100">
                        <div className="flex justify-between items-center">
                          <span className="text-gray-600 font-medium">Currency:</span>
                          <span className="font-bold text-gray-900">{formData.currency}</span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-gray-600 font-medium">MSRP:</span>
                          <span className="font-bold text-gray-900">{pricingAnalysis.currSymbol} {parseFloat(formData.msrp || '0').toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}</span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-gray-600 font-medium">Liquidation Price:</span>
                          <span className="font-bold text-[#0a5c48] text-sm">
                            {formData.openForOffers 
                              ? 'Open for Offers (Negotiable)' 
                              : `${pricingAnalysis.currSymbol} ${parseFloat(formData.askPrice || '0').toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}`}
                          </span>
                        </div>
                        {!formData.openForOffers && pricingAnalysis.hasAsk && (
                          <div className="flex justify-between items-center text-[11px] text-emerald-800 pt-1.5 border-t border-emerald-200/80 font-semibold">
                            <span>Liquidation Discount:</span>
                            <span>{pricingAnalysis.discountPercent}% OFF MSRP</span>
                          </div>
                        )}
                        {!formData.openForOffers && (
                          <div className="flex justify-between items-center text-[11px] text-gray-600 pt-1 border-t border-emerald-200/40">
                            <span className="font-medium">Sale Method:</span>
                            <span className="font-bold text-gray-900">
                              {saleMethodOptions.find(o => o.value === formData.saleMethod)?.label || formData.saleMethod || 'N/A'}
                            </span>
                          </div>
                        )}
                        {formData.openForOffers && (
                          <div className="flex justify-between items-center text-[11px] text-emerald-800 pt-1 border-t border-emerald-200/40 font-semibold">
                            <span>Terms:</span>
                            <span>Open for Offers (Negotiable)</span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </section>
              </div>

            </div>
          )}

        </div>

        {/* Footer Actions */}
        <div className="bg-white border-t border-gray-100 p-6 flex justify-between items-center z-10 shrink-0">
          <button
            type="button"
            onClick={currentStep === 1 ? onClose : prevStep}
            className="flex items-center px-6 py-2.5 text-gray-600 font-semibold hover:bg-gray-100 rounded-full transition-colors cursor-pointer"
          >
            {currentStep === 1 ? 'Cancel' : (
              <>
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back
              </>
            )}
          </button>

          <button
            type="button"
            onClick={currentStep === 3 ? submitListing : nextStep}
            disabled={
              isSubmitting ||
              (currentStep === 1 && (!manifestFile || manifestData.length === 0 || !!formErrors.manifestFile)) ||
              (currentStep === 3 && (!session?.user || !isProfileComplete(session?.user)))
            }
            className="flex items-center px-8 py-2.5 bg-[#0a5c48] text-white rounded-full font-semibold hover:bg-[#084838] transition-colors shadow-sm disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
          >
            {currentStep === 3 ? (
              isSubmitting ? 'Submitting...' : 'Submit Listing'
            ) : currentStep === 2 ? (
              <>
                Review & Submit
                <ChevronRight className="w-4 h-4 ml-2" />
              </>
            ) : (
              <>
                Continue to Details
                <ChevronRight className="w-4 h-4 ml-2" />
              </>
            )}
          </button>
        </div>
          </>
        )}

      </div>

      {/* Item Details Inspection Modal */}
      {selectedPreviewItem && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[85vh] overflow-hidden shadow-2xl flex flex-col border border-gray-200">
            {/* Header */}
            <div className="p-5 bg-gradient-to-r from-gray-50 to-emerald-50/40 border-b border-gray-200 flex items-center justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-bold bg-[#0a5c48] text-white px-2 py-0.5 rounded">
                    #{selectedPreviewItem.sku}
                  </span>
                  <span className="text-xs text-gray-500 font-medium">Parsed Manifest Item Details</span>
                </div>
                <h3 className="text-base font-bold !text-black !text-black text-black mt-1 line-clamp-1">{selectedPreviewItem.title}</h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedPreviewItem(null)}
                className="p-1.5 text-gray-400 hover:text-gray-700 hover:bg-gray-200/60 rounded-full transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Body */}
            <div className="p-6 overflow-y-auto space-y-4 text-xs text-gray-700">
              {/* Product Description */}
              <div className="bg-emerald-50/60 border border-emerald-100 rounded-xl p-4">
                <span className="font-bold text-[#0a5c48] uppercase tracking-wider text-[11px] block mb-1">
                  Product Description* (Excel Column 3)
                </span>
                <p className="text-gray-800 text-sm leading-relaxed whitespace-pre-wrap">
                  {selectedPreviewItem.description || selectedPreviewItem.product_description || 'No description provided'}
                </p>
              </div>

              {/* Categorization & Brand */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-gray-50 p-3.5 rounded-xl border border-gray-200">
                <div>
                  <span className="text-gray-400 block text-[10px] uppercase font-bold">Category</span>
                  <span className="font-semibold text-gray-900">{selectedPreviewItem.category || '—'}</span>
                </div>
                <div>
                  <span className="text-gray-400 block text-[10px] uppercase font-bold">Subcategory</span>
                  <span className="font-semibold text-gray-900">{selectedPreviewItem.subcategory || '—'}</span>
                </div>
                <div>
                  <span className="text-gray-400 block text-[10px] uppercase font-bold">Brand</span>
                  <span className="font-semibold text-gray-900">{selectedPreviewItem.brand || '—'}</span>
                </div>
                <div>
                  <span className="text-gray-400 block text-[10px] uppercase font-bold">Model / Part No</span>
                  <span className="font-semibold text-gray-900 font-mono">{selectedPreviewItem.model || '—'}</span>
                </div>
              </div>

              {/* Quantities & Pricing */}
              <div className="grid grid-cols-3 gap-3 bg-gray-50 p-3.5 rounded-xl border border-gray-200">
                <div>
                  <span className="text-gray-400 block text-[10px] uppercase font-bold">Available Quantity</span>
                  <span className="font-bold text-sm text-gray-900">{Number(selectedPreviewItem.qty).toLocaleString()} units</span>
                </div>
                <div>
                  <span className="text-gray-400 block text-[10px] uppercase font-bold">Original MSRP (unit)</span>
                  <span className="font-bold text-sm text-gray-600">
                    {selectedPreviewItem.msrp ? `$${Number(selectedPreviewItem.msrp).toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}` : '—'}
                  </span>
                </div>
                <div>
                  <span className="text-gray-400 block text-[10px] uppercase font-bold">Asking Price (unit)</span>
                  <span className="font-bold text-sm text-[#0a5c48]">
                    {selectedPreviewItem.askPrice ? `$${Number(selectedPreviewItem.askPrice).toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}` : '—'}
                  </span>
                </div>
              </div>

              {/* Origin, Specs, Dimensions */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-gray-50 p-3.5 rounded-xl border border-gray-200">
                <div>
                  <span className="text-gray-400 block text-[10px] uppercase font-bold">Country of Origin</span>
                  <span className="font-semibold text-gray-900">{selectedPreviewItem.country_of_origin || selectedPreviewItem.country || '—'}</span>
                </div>
                <div>
                  <span className="text-gray-400 block text-[10px] uppercase font-bold">Mfg Year</span>
                  <span className="font-semibold text-gray-900">{selectedPreviewItem.year_of_manufacture || selectedPreviewItem.year || '—'}</span>
                </div>
                <div>
                  <span className="text-gray-400 block text-[10px] uppercase font-bold">Gross Weight</span>
                  <span className="font-semibold text-gray-900">
                    {selectedPreviewItem.gross_weight_per_unit ? `${selectedPreviewItem.gross_weight_per_unit} kg` : (selectedPreviewItem.weight ? `${selectedPreviewItem.weight} kg` : '—')}
                  </span>
                </div>
                <div>
                  <span className="text-gray-400 block text-[10px] uppercase font-bold">Dimensions</span>
                  <span className="font-semibold text-gray-900">
                    {selectedPreviewItem.length && selectedPreviewItem.width && selectedPreviewItem.height
                      ? `${selectedPreviewItem.length} × ${selectedPreviewItem.width} × ${selectedPreviewItem.height} ${selectedPreviewItem.measurement_unit || 'cm'}`
                      : '—'}
                  </span>
                </div>
              </div>

              {/* Status, Inspection & Compliance */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-gray-50 p-3.5 rounded-xl border border-gray-200">
                <div>
                  <span className="text-gray-400 block text-[10px] uppercase font-bold">Tested & Verified</span>
                  <span className="font-semibold text-gray-900">{selectedPreviewItem.tested_and_verified || '—'}</span>
                </div>
                <div>
                  <span className="text-gray-400 block text-[10px] uppercase font-bold">Functional Status</span>
                  <span className="font-semibold text-gray-900">{selectedPreviewItem.functional_status || '—'}</span>
                </div>
                <div>
                  <span className="text-gray-400 block text-[10px] uppercase font-bold">Warranty Available</span>
                  <span className="font-semibold text-gray-900">{selectedPreviewItem.warranty_available || '—'}</span>
                </div>
                <div>
                  <span className="text-gray-400 block text-[10px] uppercase font-bold">Safety Certificate</span>
                  <span className="font-semibold text-gray-900">{selectedPreviewItem.safety_certificate_available || selectedPreviewItem.certificate_type || '—'}</span>
                </div>
              </div>

              {/* Warehouse Location & Datasheet */}
              {(selectedPreviewItem.seller_custom_field_1 || selectedPreviewItem.seller_custom_field_2 || selectedPreviewItem.datasheet_certificate_link) && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-gray-50 p-3.5 rounded-xl border border-gray-200">
                  {selectedPreviewItem.seller_custom_field_1 && (
                    <div>
                      <span className="text-gray-400 block text-[10px] uppercase font-bold">Bay / Location</span>
                      <span className="font-mono font-bold text-gray-900">{selectedPreviewItem.seller_custom_field_1}</span>
                    </div>
                  )}
                  {selectedPreviewItem.seller_custom_field_2 && (
                    <div>
                      <span className="text-gray-400 block text-[10px] uppercase font-bold">Custom Note</span>
                      <span className="font-semibold text-gray-900">{selectedPreviewItem.seller_custom_field_2}</span>
                    </div>
                  )}
                  {selectedPreviewItem.datasheet_certificate_link && (
                    <div>
                      <span className="text-gray-400 block text-[10px] uppercase font-bold">Datasheet Link</span>
                      <a
                        href={selectedPreviewItem.datasheet_certificate_link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[#0a5c48] font-bold underline flex items-center gap-1 mt-0.5 truncate"
                      >
                        <ExternalLink className="w-3 h-3 shrink-0" /> Open Link
                      </a>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="p-4 bg-gray-50 border-t border-gray-200 flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedPreviewItem(null)}
                className="px-5 py-2 bg-gray-800 hover:bg-gray-900 text-white rounded-lg font-semibold transition-colors cursor-pointer text-xs"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
      {/* How To Upload Video Tutorial Modal */}
      {showUploadVideoModal && (
        <div
          className="fixed inset-0 z-[10000] bg-black/75 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-200"
          onClick={() => setShowUploadVideoModal(false)}
        >
          <div
            className="bg-white w-full max-w-3xl rounded-2xl shadow-2xl border border-gray-200 overflow-hidden flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-gray-200 flex items-center justify-between bg-gray-50">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-full bg-[#e0f0e9] text-[#0a5c48] flex items-center justify-center shrink-0">
                  <PlayCircle className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-sm sm:text-base font-bold !text-black text-black">
                    How to Upload Your Inventory Manifest
                  </h4>
                  <p className="text-xs text-gray-500">
                    Step-by-step walkthrough for preparing and uploading your Excel sheet
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowUploadVideoModal(false)}
                aria-label="Close video tutorial"
                className="p-2 text-gray-400 hover:text-gray-700 hover:bg-gray-200/70 rounded-full transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 sm:p-5 bg-black flex items-center justify-center">
              <video
                src={encodeURI('/how to upload your inventory.mp4')}
                controls
                autoPlay
                playsInline
                className="w-full max-h-[70vh] rounded-lg bg-black outline-none"
              >
                Your browser does not support embedded video playback.
              </video>
            </div>

            <div className="px-5 py-3.5 bg-gray-50 border-t border-gray-200 flex justify-end">
              <button
                type="button"
                onClick={() => setShowUploadVideoModal(false)}
                className="px-5 py-2 bg-[#0a5c48] hover:bg-[#084838] text-white rounded-lg font-semibold transition-colors cursor-pointer text-xs sm:text-sm"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Auth & Mandatory Profile Completion Modal */}
      <AuthModal
        isOpen={showAuthModal}
        onClose={() => {
          setShowAuthModal(false);
          setIsAuthMandatory(false);
        }}
        onSuccess={() => {
          setShowAuthModal(false);
          setIsAuthMandatory(false);
          setSubmitError('');
        }}
        initialStep={authModalStep}
        isMandatory={isAuthMandatory}
      />
    </div>,
    document.body
  );
};

export default LotImportModal;
