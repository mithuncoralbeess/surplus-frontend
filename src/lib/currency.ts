export const DEFAULT_EXCHANGE_RATES: Record<string, number> = {
  USD: 1.0,
  AED: 3.6725,
  SAR: 3.75,
  QAR: 3.64,
  INR: 83.5,
  EUR: 0.92,
  GBP: 0.79,
  KWD: 0.307,
  OMR: 0.385,
  BHD: 0.376,
};

let globalExchangeRates: Record<string, number> = { ...DEFAULT_EXCHANGE_RATES };
let serverRatesLastFetchedAt = 0;
let inFlightRatesFetch: Promise<Record<string, number>> | null = null;

// Initialize cached rates from localStorage in browser (if in browser)
if (typeof window !== 'undefined') {
  try {
    const saved = localStorage.getItem('surplus_live_exchange_rates');
    if (saved) {
      const parsed = JSON.parse(saved);
      if (parsed && typeof parsed === 'object') {
        globalExchangeRates = { ...globalExchangeRates, ...parsed };
      }
    }
  } catch {}
}

export function updateGlobalExchangeRates(rates: Record<string, number>) {
  globalExchangeRates = { ...globalExchangeRates, ...rates };
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem('surplus_live_exchange_rates', JSON.stringify(globalExchangeRates));
      localStorage.setItem('surplus_live_exchange_rates_ts', String(Date.now()));
    } catch {}
  } else {
    serverRatesLastFetchedAt = Date.now();
  }
}

export function getGlobalExchangeRates(): Record<string, number> {
  return globalExchangeRates;
}

/**
 * Ensures live forex exchange rates are loaded identically on both server (SSR)
 * and client (browser), using cached rates within the TTL window.
 */
export async function ensureLiveExchangeRates(): Promise<Record<string, number>> {
  const isBrowser = typeof window !== 'undefined';
  const ttlMs = isBrowser ? 6 * 60 * 60 * 1000 : 60 * 60 * 1000;

  if (isBrowser) {
    try {
      const lastFetched = Number(localStorage.getItem('surplus_live_exchange_rates_ts') || 0);
      const saved = localStorage.getItem('surplus_live_exchange_rates');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed === 'object') {
          globalExchangeRates = { ...globalExchangeRates, ...parsed };
        }
      }
      if (lastFetched > 0 && Date.now() - lastFetched < ttlMs && saved) {
        return globalExchangeRates;
      }
    } catch {}
  } else if (serverRatesLastFetchedAt > 0 && Date.now() - serverRatesLastFetchedAt < ttlMs) {
    return globalExchangeRates;
  }

  if (!inFlightRatesFetch) {
    inFlightRatesFetch = (async () => {
      const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
      const timer = controller
        ? setTimeout(() => controller.abort(), isBrowser ? 2500 : 1000)
        : null;

      try {
        const response = await fetch('https://open.er-api.com/v6/latest/USD', {
          signal: controller?.signal,
          ...(isBrowser ? {} : ({ next: { revalidate: 3600 } } as any)),
        });
        if (response.ok) {
          const data = await response.json();
          if (data && data.rates && typeof data.rates === 'object') {
            updateGlobalExchangeRates(data.rates);
          }
        }
      } catch {
        // Keep existing rates if external forex API is unreachable or timed out
      } finally {
        if (timer) clearTimeout(timer);
        inFlightRatesFetch = null;
      }
      return globalExchangeRates;
    })();
  }

  // Never block SSR or catalog requests waiting on external forex API:
  // return current cached/default rates immediately while live rates refresh in the background.
  return globalExchangeRates;
}

/**
 * Accurately converts any currency amount to USD based on exchange rate.
 * Example: 92.40 QAR / 3.64 = $25.38 USD
 */
export function convertToUsd(
  amount: number | string | undefined | null,
  fromCurrency?: string,
  customRates?: Record<string, number>,
  decimals: number = 3
): number {
  const num = typeof amount === 'number' ? amount : parseFloat(String(amount || 0));
  if (isNaN(num) || !isFinite(num) || num <= 0) return 0;

  const rawCode = String(fromCurrency || 'USD').toUpperCase().trim();
  if (rawCode === 'USD' || rawCode === '$' || rawCode === 'US DOLLAR' || rawCode === 'USD$') {
    return Number(num.toFixed(decimals));
  }

  const rates = customRates || globalExchangeRates;
  const rate = rates[rawCode] || DEFAULT_EXCHANGE_RATES[rawCode] || 1.0;

  // 1 USD = rate in source currency. Therefore, amount / rate = USD amount
  return Number((num / rate).toFixed(decimals));
}

/**
 * Formats an amount as USD currency:
 * - Uses 3 decimal places only when needed (first two decimals after '.' are 00 and 3rd decimal is non-zero).
 * - Otherwise preserves standard formatting (0 decimals for >= $1,000, 2 decimals for < $1,000).
 */
export function formatUsdPrice(
  amount: number | string | undefined | null,
  fromCurrency?: string,
  customRates?: Record<string, number>
): string {
  const usdAmount = convertToUsd(amount, fromCurrency, customRates, 3);
  const thousandths = Math.round(usdAmount * 1000);
  const firstTwoDecimals = Math.floor(thousandths / 10) % 100;
  const thirdDecimal = thousandths % 10;
  const needsThirdDecimal = usdAmount < 1000 && firstTwoDecimals === 0 && thirdDecimal !== 0;

  if (needsThirdDecimal) {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 3,
      maximumFractionDigits: 3,
    }).format(usdAmount);
  }

  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: usdAmount >= 1000 ? 0 : 2,
  }).format(usdAmount);
}

