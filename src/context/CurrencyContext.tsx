"use client";

import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';

export interface CurrencyOption {
  code: string;
  symbol: string;
  name: string;
  rate: number; // Conversion rate relative to USD (1 USD = rate target)
  region: string;
}

export const INITIAL_CURRENCY_OPTIONS: CurrencyOption[] = [
  { code: 'USD', symbol: '$', name: 'US Dollar', rate: 1.0, region: 'United States' },
  { code: 'AED', symbol: 'AED', name: 'UAE Dirham', rate: 3.67, region: 'United Arab Emirates' },
  { code: 'SAR', symbol: 'SAR', name: 'Saudi Riyal', rate: 3.75, region: 'Saudi Arabia' },
  { code: 'QAR', symbol: 'QAR', name: 'Qatari Riyal', rate: 3.64, region: 'Qatar' },
  { code: 'INR', symbol: '₹', name: 'Indian Rupee', rate: 83.5, region: 'India' },
  { code: 'EUR', symbol: '€', name: 'Euro', rate: 0.92, region: 'European Union' },
  { code: 'GBP', symbol: '£', name: 'British Pound', rate: 0.79, region: 'United Kingdom' },
];

export const REGIONS_LIST = [
  'United Arab Emirates',
  'Saudi Arabia',
  'Qatar',
  'India',
  'United Kingdom',
  'United States',
];

export const REGION_SHORT_MAP: Record<string, string> = {
  'United Arab Emirates': 'UAE',
  'Saudi Arabia': 'Saudi',
  'Qatar': 'Qatar',
  'India': 'India',
  'United Kingdom': 'UK',
  'United States': 'USA',
};

export const getShortRegionName = (regionName: string): string => {
  return REGION_SHORT_MAP[regionName] || regionName;
};

interface DetectedRegionProfile {
  region: string;
  currency: string;
  countryCode: string;
}

export const REGION_PROFILES: Record<string, DetectedRegionProfile> = {
  'AE': { region: 'United Arab Emirates', currency: 'USD', countryCode: 'AE' },
  'SA': { region: 'Saudi Arabia', currency: 'USD', countryCode: 'SA' },
  'QA': { region: 'Qatar', currency: 'USD', countryCode: 'QA' },
  'IN': { region: 'India', currency: 'USD', countryCode: 'IN' },
  'GB': { region: 'United Kingdom', currency: 'USD', countryCode: 'GB' },
  'US': { region: 'United States', currency: 'USD', countryCode: 'US' },
  'KW': { region: 'Kuwait', currency: 'USD', countryCode: 'KW' },
  'OM': { region: 'Oman', currency: 'USD', countryCode: 'OM' },
  'BH': { region: 'Bahrain', currency: 'USD', countryCode: 'BH' },
  'DE': { region: 'Germany', currency: 'USD', countryCode: 'DE' },
  'FR': { region: 'France', currency: 'USD', countryCode: 'FR' },
};

export function detectRegionFromBrowserTimezone(): DetectedRegionProfile {
  if (typeof window === 'undefined') {
    return REGION_PROFILES['US'];
  }
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
    if (tz.includes('Dubai') || tz.includes('Muscat')) {
      return REGION_PROFILES['AE'];
    }
    if (tz.includes('Riyadh')) {
      return REGION_PROFILES['SA'];
    }
    if (tz.includes('Qatar')) {
      return REGION_PROFILES['QA'];
    }
    if (tz.includes('Kolkata') || tz.includes('Calcutta')) {
      return REGION_PROFILES['IN'];
    }
    if (tz.includes('London') || tz.includes('Belfast')) {
      return REGION_PROFILES['GB'];
    }
    if (tz.startsWith('America/')) {
      return REGION_PROFILES['US'];
    }
    if (tz.startsWith('Europe/')) {
      return REGION_PROFILES['DE'];
    }
  } catch {}
  return REGION_PROFILES['US'];
}

import {
  DEFAULT_EXCHANGE_RATES,
  updateGlobalExchangeRates,
  getGlobalExchangeRates,
  ensureLiveExchangeRates,
  convertToUsd,
  formatUsdPrice
} from '../lib/currency';

export {
  DEFAULT_EXCHANGE_RATES,
  updateGlobalExchangeRates,
  getGlobalExchangeRates,
  convertToUsd
};

interface CurrencyContextType {
  currency: string;
  selectedRegion: string;
  detectedCountryCode: string;
  isAutoDetected: boolean;
  currencyOptions: CurrencyOption[];
  isLiveRates: boolean;
  setCurrency: (code: string) => void;
  setSelectedRegion: (region: string) => void;
  setRegionAndCurrency: (region: string, code: string) => void;
  convertToUsd: (amount: number | string | undefined | null, fromCurrency?: string, decimals?: number) => number;
  formatPrice: (amount: number | string | undefined | null, fromCurrency?: string, decimals?: number) => string;
  activeOption: CurrencyOption;
}

const CurrencyContext = createContext<CurrencyContextType | undefined>(undefined);

export const CurrencyProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currency, setCurrencyState] = useState<string>('USD');
  const [selectedRegion, setSelectedRegionState] = useState<string>('United States');
  const [detectedCountryCode, setDetectedCountryCode] = useState<string>('US');
  const [isAutoDetected, setIsAutoDetected] = useState<boolean>(true);
  const [currencyOptions] = useState<CurrencyOption[]>(INITIAL_CURRENCY_OPTIONS);
  const [exchangeRates, setExchangeRates] = useState<Record<string, number>>(DEFAULT_EXCHANGE_RATES);
  const [isLiveRates, setIsLiveRates] = useState<boolean>(false);

  // Restore saved currency/region preference on client mount (avoids SSR hydration mismatch)
  useEffect(() => {
    try {
      const savedCurrency = localStorage.getItem('surplus_currency');
      if (savedCurrency && INITIAL_CURRENCY_OPTIONS.some((c) => c.code === savedCurrency)) {
        setCurrencyState(savedCurrency);
      }
      const savedRegion = localStorage.getItem('surplus_region');
      if (savedRegion) {
        setSelectedRegionState(savedRegion);
        setIsAutoDetected(false);
      }
    } catch {}
  }, []);

  // Sync live forex rates on mount from localStorage and refresh via shared ensureLiveExchangeRates
  useEffect(() => {
    let isCancelled = false;
    const cached = getGlobalExchangeRates();
    React.startTransition(() => {
      setExchangeRates({ ...cached });
    });

    ensureLiveExchangeRates()
      .then((rates) => {
        if (isCancelled) return;
        React.startTransition(() => {
          setExchangeRates({ ...rates });
          setIsLiveRates(true);
        });
      })
      .catch((err) => {
        console.warn('Live forex exchange rates unavailable, using cached/default rates.', err);
      });

    return () => {
      isCancelled = true;
    };
  }, []);

  const setCurrency = useCallback((code: string) => {
    const normalized = String(code || 'USD').toUpperCase().trim();
    const matched = INITIAL_CURRENCY_OPTIONS.find((c) => c.code === normalized);
    const nextCode = matched ? matched.code : 'USD';
    setCurrencyState(nextCode);
    if (matched) {
      setSelectedRegionState(matched.region);
      setIsAutoDetected(false);
    }
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem('surplus_currency', nextCode);
        if (matched) localStorage.setItem('surplus_region', matched.region);
      } catch {}
    }
  }, []);

  const setSelectedRegion = useCallback((region: string) => {
    setSelectedRegionState(region);
    setIsAutoDetected(false);
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem('surplus_region', region);
      } catch {}
    }
  }, []);

  const setRegionAndCurrency = useCallback((region: string, code: string) => {
    const normalized = String(code || 'USD').toUpperCase().trim();
    const matched = INITIAL_CURRENCY_OPTIONS.find((c) => c.code === normalized);
    const nextCode = matched ? matched.code : 'USD';
    setSelectedRegionState(region);
    setCurrencyState(nextCode);
    setIsAutoDetected(false);
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem('surplus_region', region);
        localStorage.setItem('surplus_currency', nextCode);
      } catch {}
    }
  }, []);

  const activeOption = useMemo(
    () => INITIAL_CURRENCY_OPTIONS.find((c) => c.code === currency) || INITIAL_CURRENCY_OPTIONS[0],
    [currency]
  );

  const convertPriceToUsd = useCallback((amount: number | string | undefined | null, fromCurrency?: string, decimals: number = 3): number => {
    return convertToUsd(amount, fromCurrency, exchangeRates, decimals);
  }, [exchangeRates]);

  const formatPrice = useCallback((amount: number | string | undefined | null, fromCurrency?: string, decimals?: number): string => {
    const usdAmount = convertToUsd(amount, fromCurrency, exchangeRates, 3);

    if (currency === 'USD') {
      if (typeof decimals === 'number') {
        const rounded = convertToUsd(amount, fromCurrency, exchangeRates, decimals);
        return new Intl.NumberFormat('en-US', {
          style: 'currency',
          currency: 'USD',
          minimumFractionDigits: decimals,
          maximumFractionDigits: decimals,
        }).format(rounded);
      }
      return formatUsdPrice(amount, fromCurrency, exchangeRates);
    }

    const targetRate = exchangeRates[currency] || activeOption.rate || 1.0;
    const converted = usdAmount * targetRate;

    if (typeof decimals === 'number') {
      return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency,
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals,
      }).format(converted);
    }

    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency,
      maximumFractionDigits: converted >= 1000 ? 0 : 2,
    }).format(converted);
  }, [currency, exchangeRates, activeOption]);

  const contextValue = useMemo(() => ({
    currency,
    selectedRegion,
    detectedCountryCode,
    isAutoDetected,
    currencyOptions,
    isLiveRates,
    setCurrency,
    setSelectedRegion,
    setRegionAndCurrency,
    convertToUsd: convertPriceToUsd,
    formatPrice,
    activeOption
  }), [currency, selectedRegion, detectedCountryCode, isAutoDetected, currencyOptions, isLiveRates, setCurrency, setSelectedRegion, setRegionAndCurrency, convertPriceToUsd, formatPrice, activeOption]);

  return (
    <CurrencyContext.Provider value={contextValue}>
      {children}
    </CurrencyContext.Provider>
  );
};

export const useCurrency = () => {
  const context = useContext(CurrencyContext);
  if (!context) {
    return {
      currency: 'USD',
      selectedRegion: 'United States',
      detectedCountryCode: 'US',
      isAutoDetected: true,
      currencyOptions: [INITIAL_CURRENCY_OPTIONS[0]],
      isLiveRates: false,
      setCurrency: () => {},
      setSelectedRegion: () => {},
      setRegionAndCurrency: () => {},
      convertToUsd: (amount: number | string | undefined | null, fromCurrency?: string, decimals: number = 3) => convertToUsd(amount, fromCurrency, undefined, decimals),
      formatPrice: (amount: number | string | undefined | null, fromCurrency?: string, decimals?: number) => {
        if (typeof decimals === 'number') {
          const usdAmount = convertToUsd(amount, fromCurrency, undefined, decimals);
          return new Intl.NumberFormat('en-US', {
            style: 'currency',
            currency: 'USD',
            minimumFractionDigits: decimals,
            maximumFractionDigits: decimals
          }).format(usdAmount);
        }
        return formatUsdPrice(amount, fromCurrency);
      },
      activeOption: INITIAL_CURRENCY_OPTIONS[0]
    };
  }
  return context;
};

// Backwards compatibility export
export const CURRENCY_OPTIONS = [INITIAL_CURRENCY_OPTIONS[0]];
