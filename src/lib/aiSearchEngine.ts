import type { SurplusItem } from '../data/surplusInventory';
import { convertToUsd, ensureLiveExchangeRates } from './currency';

export interface ParsedAiIntent {
  rawQuery: string;
  cleanedQuery: string;
  brand?: string;
  category?: string;
  condition?: string;
  minPrice?: number;
  maxPrice?: number;
  isBulkLot?: boolean;
  location?: string;
  sku?: string;
  confidence: number;
}

export interface AiSearchResultItem extends Omit<SurplusItem, 'condition'> {
  condition: string;
  aiMatchScore: number; // 0 - 100
  matchReasons: string[];
  isLot?: boolean;
  lotNumber?: string;
  totalUnits?: number;
  pallets?: number;
  pallet_count?: number;
  inventory_country?: string;
  inventory_location?: string;
  sourceCurrency?: string;
  sourcePrice?: number;
  sourceOriginalPrice?: number;
  sourceMsrp?: number;
  offer?: string;
  open_for_offers?: boolean;
  openForOffers?: boolean;
  sale_method?: string;
  saleMethod?: string;
  seo?: { url?: string; slug?: string };
}

export interface AiSearchResponse {
  query: string;
  intent: ParsedAiIntent;
  results: AiSearchResultItem[];
  totalCount: number;
  executionMs: number;
  mode: 'ai' | 'sku';
  didYouMean?: string;
  availableCategories: { name: string; count: number }[];
  priceRange: { min: number; max: number };
}

// Known entity dictionaries for ultra-fast NLP token matching
const KNOWN_BRANDS = [
  'Dell', 'Cisco', 'HP', 'HPE', 'Schneider', 'Schneider Electric', 
  'Bosch', 'DeWalt', 'Makita', 'Caterpillar', 'CAT', 'Siemens', 
  '3M', 'Fluke', 'Flowserve', 'Neox', 'InnAIO', 'AcousticPro'
];

const KNOWN_CATEGORIES: Record<string, string> = {
  'server': 'ICT',
  'servers': 'ICT',
  'rack': 'ICT',
  'networking': 'ICT',
  'switch': 'ICT',
  'switches': 'ICT',
  'ict': 'ICT',
  'cable': 'Electricals',
  'cables': 'Electricals',
  'wire': 'Electricals',
  'electrical': 'Electricals',
  'electricals': 'Electricals',
  'panel': 'Electricals',
  'lighting': 'Electricals',
  'plc': 'Electricals',
  'automation': 'Electricals',
  'power tool': 'Power tools',
  'power tools': 'Power tools',
  'drill': 'Power tools',
  'drills': 'Power tools',
  'hammer': 'Power tools',
  'hand tool': 'Hand tools',
  'hand tools': 'Hand tools',
  'multimeter': 'Hand tools',
  'ppe': 'PPE',
  'mask': 'PPE',
  'respirator': 'PPE',
  'safety': 'PPE',
  'valve': 'Building Materials',
  'valves': 'Building Materials',
  'building': 'Building Materials',
  'hydraulic': 'Lifting accessories',
  'pump': 'Lifting accessories',
  'excavator': 'Lifting accessories',
  'earbuds': 'CONSUMER ELECTRONICS',
  'tws': 'CONSUMER ELECTRONICS',
  'electronics': 'CONSUMER ELECTRONICS',
  'audio': 'CONSUMER ELECTRONICS',
  'translator': 'CONSUMER ELECTRONICS'
};

const KNOWN_CONDITIONS: Record<string, 'Brand New Surplus' | 'Refurbished' | 'Liquidation Lot' | 'Unused Overstock' | 'Used - Good'> = {
  'refurbished': 'Refurbished',
  'refurb': 'Refurbished',
  'renewed': 'Refurbished',
  'brand new': 'Brand New Surplus',
  'new surplus': 'Brand New Surplus',
  'sealed': 'Brand New Surplus',
  'unopened': 'Brand New Surplus',
  'liquidation': 'Liquidation Lot',
  'lot': 'Liquidation Lot',
  'overstock': 'Unused Overstock',
  'unused': 'Unused Overstock',
  'surplus': 'Unused Overstock',
  'used': 'Used - Good',
  'pre-owned': 'Used - Good'
};

const KNOWN_LOCATIONS = [
  'Texas', 'California', 'USA', 'Germany', 'UAE', 'Dubai', 
  'Netherlands', 'Singapore', 'Saudi Arabia', 'Riyadh', 'UK', 'London'
];

// In-Memory Fast LRU Cache
const searchCache = new Map<string, AiSearchResponse>();
const MAX_CACHE_SIZE = 150;

/**
 * High-performance Natural Language Query Parser
 * Decomposes natural language queries into structured parameters in sub-1ms
 */
export function parseNaturalLanguageQuery(query: string): ParsedAiIntent {
  const normalized = query.toLowerCase().trim();
  let cleaned = normalized;
  const intent: ParsedAiIntent = {
    rawQuery: query,
    cleanedQuery: query,
    confidence: 0.5
  };

  if (!normalized) {
    return intent;
  }

  // 1. Detect Price constraints (e.g. "under $500", "below 1500", "less than 2000", "< 1000", "between 500 and 2000")
  const underRegex = /(?:under|below|less than|<|up to|max)\s*\$?([0-9,]+)/i;
  const underMatch = query.match(underRegex);
  if (underMatch && underMatch[1]) {
    const val = parseFloat(underMatch[1].replace(/,/g, ''));
    if (!isNaN(val)) {
      intent.maxPrice = val;
      cleaned = cleaned.replace(underMatch[0].toLowerCase(), '');
      intent.confidence += 0.15;
    }
  }

  const betweenRegex = /(?:between|from)\s*\$?([0-9,]+)\s*(?:and|to|-)\s*\$?([0-9,]+)/i;
  const betweenMatch = query.match(betweenRegex);
  if (betweenMatch && betweenMatch[1] && betweenMatch[2]) {
    const minVal = parseFloat(betweenMatch[1].replace(/,/g, ''));
    const maxVal = parseFloat(betweenMatch[2].replace(/,/g, ''));
    if (!isNaN(minVal) && !isNaN(maxVal)) {
      intent.minPrice = minVal;
      intent.maxPrice = maxVal;
      cleaned = cleaned.replace(betweenMatch[0].toLowerCase(), '');
      intent.confidence += 0.2;
    }
  }

  // 2. Detect Brands
  for (const brand of KNOWN_BRANDS) {
    const regex = new RegExp(`\\b${brand}\\b`, 'i');
    if (regex.test(cleaned)) {
      intent.brand = brand;
      cleaned = cleaned.replace(regex, '');
      intent.confidence += 0.2;
      break;
    }
  }

  // 3. Detect Conditions
  for (const [key, cond] of Object.entries(KNOWN_CONDITIONS)) {
    const regex = new RegExp(`\\b${key}\\b`, 'i');
    if (regex.test(cleaned)) {
      intent.condition = cond;
      cleaned = cleaned.replace(regex, '');
      intent.confidence += 0.15;
      break;
    }
  }

  // 4. Detect Categories
  for (const [keyword, cat] of Object.entries(KNOWN_CATEGORIES)) {
    const regex = new RegExp(`\\b${keyword}\\b`, 'i');
    if (regex.test(cleaned)) {
      intent.category = cat;
      intent.confidence += 0.15;
      break;
    }
  }

  // 5. Detect Bulk / Lot intent
  if (/\b(bulk|lot|wholesale|pallet|container|drums|spools|keg)\b/i.test(normalized)) {
    intent.isBulkLot = true;
    intent.confidence += 0.1;
  }

  // 6. Detect Location
  for (const loc of KNOWN_LOCATIONS) {
    const regex = new RegExp(`\\b${loc}\\b`, 'i');
    if (regex.test(query)) {
      intent.location = loc;
      intent.confidence += 0.1;
      break;
    }
  }

  // 7. Detect Part Number / SKU pattern (e.g., R740, DL380, C9300, DCD996, S7-1200, 87V)
  const skuRegex = /\b([a-z0-9]+-[a-z0-9-]+|[a-z]{1,4}[0-9]{3,5}[a-z0-9]*)\b/i;
  const skuMatch = query.match(skuRegex);
  if (skuMatch && skuMatch[1] && skuMatch[1].length >= 3) {
    intent.sku = skuMatch[1].toUpperCase();
    intent.confidence += 0.25;
  }

  intent.cleanedQuery = cleaned.replace(/\s+/g, ' ').trim();
  intent.confidence = Math.min(1.0, intent.confidence);

  return intent;
}

export interface SearchOptions {
  mode?: 'ai' | 'sku';
  category?: string;
  subcategory?: string;
  condition?: string;
  brand?: string;
  location?: string;
  country?: string;
  city?: string;
  minPrice?: number;
  maxPrice?: number;
  currency?: string;
  type?: 'all' | 'product' | 'lot';
  isBulkLot?: boolean;
  page?: number;
  limit?: number;
  isCertifiedOnly?: boolean;
  sortBy?: 'relevance' | 'price_asc' | 'price_desc' | 'discount_desc' | 'newest';
}

/**
 * High-Performance Hybrid Search Engine
 * Combines parsed intent, vector semantic weights, and fast token filters
 */
export function performAiSearch(query: string, options: SearchOptions = {}): AiSearchResponse {
  const startTime = performance.now();
  const intent = parseNaturalLanguageQuery(query);
  const effectiveMode = options.mode || (intent.sku ? 'sku' : 'ai');

  return {
    query,
    intent,
    results: [],
    totalCount: 0,
    executionMs: Math.round((performance.now() - startTime) * 10) / 10,
    mode: effectiveMode,
    availableCategories: [],
    priceRange: { min: 0, max: 0 }
  };
}

/**
 * Instant Typeahead / Autosuggest
 * Live suggestions are fetched from backend search/database endpoints.
 */
export function getInstantSuggestions(_query: string, _limit = 5) {
  return {
    products: [] as SurplusItem[],
    categories: [] as string[],
    suggestions: [] as string[]
  };
}

const suggestionsCache = new Map<string, { data: any; expiresAt: number }>();

/**
 * Asynchronous Instant Typeahead Autocomplete using Typesense GET /api/search/suggestions/
 * Cached with in-memory TTL to avoid duplicate keystroke fetches.
 */
export async function fetchInstantSuggestions(query: string, limit = 5): Promise<{
  products: any[];
  categories: string[];
  suggestions: string[];
}> {
  const trimmed = query.trim().toLowerCase();
  if (trimmed.length < 2) {
    return { products: [], categories: [], suggestions: [] };
  }

  const cacheKey = `${trimmed}_${limit}`;
  const cached = suggestionsCache.get(cacheKey);
  if (cached && Date.now() < cached.expiresAt) {
    return cached.data;
  }

  await ensureLiveExchangeRates();

  // 1. Try Typesense suggestions endpoint
  try {
    const res = await fetch(`/api/search/suggestions/?q=${encodeURIComponent(trimmed)}&limit=${limit}`, {
      headers: { 'Accept': 'application/json' },
    });
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data.suggestions) && data.suggestions.length > 0) {
        const matchedProducts = data.suggestions.map((s: any) => {
          const rawPrice = Number(s.price || s.liquidation_price || s.liquidating_price || 0);
          const rawMsrp = Number(s.msrp || s.original_price || s.retail_price || 0);
          const pUsd = convertToUsd(rawPrice, s.currency || 'USD');
          const msrpUsd = convertToUsd(rawMsrp, s.currency || 'USD');
          const discount = msrpUsd > pUsd && msrpUsd > 0 ? Math.round(((msrpUsd - pUsd) / msrpUsd) * 100) : 0;
          return {
            id: String(s.id),
            title: s.title || s.product_name || '',
            category: typeof s.category === 'object' ? (s.category?.name || '') : (s.category || ''),
            brand: typeof s.brand === 'object' ? (s.brand?.name || '') : (s.brand || ''),
            price: pUsd,
            retailPrice: msrpUsd,
            discountPercent: discount,
            currency: s.currency || 'USD',
            image: s.image || '',
            url: s.url || '',
            sku: s.sku || s.model_no || s.title || '',
            isLot: Boolean(s.is_lot || s.isLot)
          };
        });

        const matchedCategories = Array.from(
          new Set(matchedProducts.map((p: any) => p.category).filter(Boolean))
        ) as string[];

        const suggestions = matchedProducts.map((p: any) => p.title).filter(Boolean).slice(0, 3);

        const result = {
          products: matchedProducts,
          categories: matchedCategories,
          suggestions
        };
        suggestionsCache.set(cacheKey, { data: result, expiresAt: Date.now() + 60000 });
        return result;
      }
    }
  } catch (err) {
    console.debug('Typesense suggestions note:', err);
  }

  // 2. Query live database products & lots in parallel
  try {
    const [prodRes, lotRes] = await Promise.allSettled([
      fetch(`/api/products/?search=${encodeURIComponent(trimmed)}&page_size=${limit}`, {
        headers: { 'Accept': 'application/json' },
      }),
      fetch(`/api/lots/?search=${encodeURIComponent(trimmed)}&page_size=${limit}`, {
        headers: { 'Accept': 'application/json' },
      })
    ]);

    const liveItems: any[] = [];

    if (prodRes.status === 'fulfilled' && prodRes.value.ok) {
      try {
        const prodData = await prodRes.value.json();
        const prods = Array.isArray(prodData.products) ? prodData.products : (Array.isArray(prodData.results) ? prodData.results : []);
        prods.forEach((p: any) => {
          const rawPrice = Number(p.price || p.liquidation_price || p.liquidating_price || p.current_price || 0);
          const rawMsrp = Number(p.msrp || p.original_price || p.previous_price || 0);
          const pUsd = convertToUsd(rawPrice, p.currency || 'USD');
          const msrpUsd = convertToUsd(rawMsrp, p.currency || 'USD');
          const discount = Number(p.offer) || (msrpUsd > pUsd && msrpUsd > 0 ? Math.round(((msrpUsd - pUsd) / msrpUsd) * 100) : 0);

          let catName = '';
          if (typeof p.category === 'object' && p.category) catName = p.category.name || p.category.title || '';
          else if (p.category) catName = String(p.category);

          let brandName = '';
          if (typeof p.brand === 'object' && p.brand) brandName = p.brand.name || '';
          else if (p.brand) brandName = String(p.brand);

          let img = p.image || (Array.isArray(p.images) && p.images[0]) || '';
          if (typeof img === 'object' && img?.url) img = img.url;

          const prodInvCountry = typeof p.inventory_country === 'object' && p.inventory_country ? (p.inventory_country.name || '') : String(p.inventory_country || p.country || '').trim();
          const prodInvLoc = typeof p.inventory_location === 'object' && p.inventory_location ? (p.inventory_location.name || p.inventory_location.city || '') : String(p.inventory_location || p.location || '').trim();

          liveItems.push({
            id: String(p.id || p.product_id),
            title: p.product_name || p.title || '',
            category: catName,
            brand: brandName,
            price: pUsd,
            retailPrice: msrpUsd,
            discountPercent: discount,
            currency: p.currency || 'USD',
            location: prodInvLoc || prodInvCountry,
            inventory_location: prodInvLoc,
            country: prodInvCountry,
            inventory_country: prodInvCountry,
            image: img,
            sku: p.sku || p.model_no || (p.id ? `PRO-${p.id}` : ''),
            isLot: false
          });
        });
      } catch (e) {
        // ignore
      }
    }

    if (lotRes.status === 'fulfilled' && lotRes.value.ok) {
      try {
        const lotData = await lotRes.value.json();
        const lots = Array.isArray(lotData.lots) ? lotData.lots : (Array.isArray(lotData.results) ? lotData.results : []);
        lots.forEach((l: any) => {
          const rawPrice = Number(l.price || l.asking_price || l.ask_price_surplus_payout || l.liquidating_price || 0);
          const rawMsrp = Number(l.msrp || l.total_est_retail_value_msrp || l.retail_price || 0);
          const pUsd = convertToUsd(rawPrice, l.currency || 'USD');
          const msrpUsd = convertToUsd(rawMsrp, l.currency || 'USD');
          const discount = msrpUsd > pUsd && msrpUsd > 0 ? Math.round(((msrpUsd - pUsd) / msrpUsd) * 100) : 0;

          let catName = '';
          if (Array.isArray(l.category_allocations) && l.category_allocations.length > 0) {
            catName = l.category_allocations[0]?.category_name || l.category_allocations[0]?.category || l.category_allocations[0]?.name || '';
          } else if (typeof l.category === 'object' && l.category) {
            catName = l.category.name || l.category.title || '';
          } else if (l.category) {
            catName = String(l.category);
          }

          let brandName = l.key_brands_included || '';
          if (typeof l.brand === 'object' && l.brand) brandName = l.brand.name || brandName;

          let img = l.image || (Array.isArray(l.warehouse_images) && l.warehouse_images[0]) || (Array.isArray(l.images) && l.images[0]) || '';
          if (typeof img === 'object' && img?.url) img = img.url;

          const lotInvCountry = typeof l.inventory_country === 'object' && l.inventory_country ? (l.inventory_country.name || '') : String(l.inventory_country || l.country || '').trim();
          const lotInvLoc = typeof l.inventory_location === 'object' && l.inventory_location ? (l.inventory_location.name || l.inventory_location.city || '') : String(l.inventory_location || l.location || '').trim();

          liveItems.push({
            id: String(l.id),
            title: l.listing_title || l.title || '',
            category: catName,
            brand: brandName,
            price: pUsd,
            retailPrice: msrpUsd,
            discountPercent: discount,
            currency: l.currency || 'USD',
            location: lotInvLoc || lotInvCountry,
            inventory_location: lotInvLoc,
            country: lotInvCountry,
            inventory_country: lotInvCountry,
            pallets: Number(l.pallets || l.pallet_count || 0) || undefined,
            pallet_count: Number(l.pallet_count || l.pallets || 0) || undefined,
            image: img,
            sku: l.lot_number || l.sku || (l.id ? `LOT-${l.id}` : ''),
            isLot: true,
            totalUnits: Number(l.total_units_quantity || l.quantity || 0)
          });
        });
      } catch (e) {
        // ignore
      }
    }

    if (liveItems.length > 0) {
      const topProducts = liveItems.slice(0, limit);
      const matchedCategories = Array.from(
        new Set(topProducts.map(p => p.category).filter(Boolean))
      ) as string[];
      const suggestions = Array.from(
        new Set(topProducts.map(p => p.title).filter(Boolean))
      ).slice(0, 4);

      const result = {
        products: topProducts,
        categories: matchedCategories,
        suggestions
      };
      suggestionsCache.set(cacheKey, { data: result, expiresAt: Date.now() + 60000 });
      return result;
    }
  } catch (err) {
    console.debug('Live database suggestions note:', err);
  }

  return { products: [], categories: [], suggestions: [] };
}



/**
 * Maps raw backend Neon DB product results into frontend AiSearchResultItem format
 */

/**
 * Maps raw backend Neon DB product results into frontend AiSearchResultItem format
 */

/**
 * Maps raw backend Neon DB product results into frontend AiSearchResultItem format
 */
export function mapBackendProductToAiItem(p: any): AiSearchResultItem {
  const rawCurrency = p.currency || 'USD';
  const rawPrice = Number(p.price || p.liquidation_price || p.liquidating_price || p.current_price || 0);
  const rawMsrp = Number(p.msrp || p.original_price || p.previous_price || 0);
  const price = convertToUsd(rawPrice, rawCurrency);
  const retailPrice = convertToUsd(rawMsrp, rawCurrency);
  const discountPercent = Number(p.offer) || (retailPrice > price && retailPrice > 0 ? Math.round(((retailPrice - price) / retailPrice) * 100) : 0);

  let img = p.image || '';
  if (img && !img.startsWith('http')) {
    const prefix = img.startsWith('/') ? '' : '/';
    img = prefix + img;
  }
  if (!img) {
    img = '';
  }

  const sku = p.product_id || p.model_no || (p.id ? 'PRO-' + p.id : '');
  const catName = typeof p.category === 'object' && p.category ? (p.category.name || p.category.title || p.category.slug || '') : String(p.category || '');
  const brandName = typeof p.brand === 'object' && p.brand ? (p.brand.name || p.brand.title || '') : String(p.brand || '');
  const subCatName = typeof p.subcategory === 'object' && p.subcategory ? (p.subcategory.name || p.subcategory.title || '') : String(p.subcategory || '');
  const rawInvCountry = p.inventory_country && typeof p.inventory_country === 'object' ? (p.inventory_country.name || '') : String(p.inventory_country || '').trim();
  const resolvedCountry = rawInvCountry || (p.country && typeof p.country === 'object' ? (p.country.name || '') : String(p.country || '').trim());
  const rawInvLoc = p.inventory_location && typeof p.inventory_location === 'object' ? (p.inventory_location.name || p.inventory_location.city || '') : String(p.inventory_location || '').trim();
  const resolvedLoc = rawInvLoc || (p.location && typeof p.location === 'object' ? (p.location.name || p.location.city || '') : String(p.location || '').trim()) || resolvedCountry;

  return {
    id: String(p.id || p.product_id || sku),
    sku: sku,
    title: p.product_name || p.title || '',
    brand: brandName,
    category: catName,
    subCategory: subCatName,
    condition: p.condition || '',
    price: price,
    retailPrice: retailPrice,
    discountPercent: discountPercent,
    moq: Number(p.moq ?? p.minimum_order_quantity ?? 0),
    estQty: Number(p.quantity ?? p.estQty ?? p.available_qty ?? 0),
    location: resolvedLoc,
    inventory_location: rawInvLoc || resolvedLoc,
    inventory_country: resolvedCountry,
    country: resolvedCountry,
    sourceCurrency: rawCurrency,
    sourcePrice: rawPrice,
    sourceOriginalPrice: rawMsrp > rawPrice ? rawMsrp : undefined,
    offer: typeof p.offer === 'string' && p.offer.trim() ? p.offer.trim() : undefined,
    isCertified: Boolean(p.third_party_certificate ?? p.certificate ?? p.isCertified ?? p.is_certified ?? false),
    isVerifiedSeller: Boolean(p.isVerifiedSeller ?? p.is_verified_seller ?? false),
    sellerRating: Number(p.sellerRating ?? p.seller_rating ?? 0),
    image: img,
    description: p.product_name || p.description || '',
    specs: {
      'Brand': brandName,
      'Model': p.model_no || p.model || '',
      'Location': resolvedLoc,
      'Available Qty': String(p.quantity ?? p.estQty ?? 0),
      'Currency': 'USD'
    },
    tags: [brandName, catName, subCatName].filter(Boolean),
    warranty: p.warranty || '',
    seo: p.seo || undefined,
    aiMatchScore: Math.round(p.similarity_score || 0),
    matchReasons: Array.isArray(p.match_reasons) ? p.match_reasons : []
  };
}

function mapBackendLotToAiItem(lot: any): AiSearchResultItem {
  const isOpenForOffers = Boolean(
    lot.open_for_offers === true ||
    lot.open_for_offers === 'true' ||
    lot.openForOffers === true ||
    lot.openForOffers === 'true' ||
    lot.is_open_for_offers === true ||
    lot.is_open_for_offers === 'true' ||
    (typeof lot.offer === 'string' && /open\s*for\s*offer/i.test(lot.offer))
  );
  const rawLotCurrency = lot.currency || 'USD';
  const rawLotPrice = isOpenForOffers 
    ? 0 
    : (parseFloat(lot.price || lot.liquidation_price || lot.ask_price_surplus_payout || lot.asking_price || lot.liquidating_price || 0) || 0);
  const rawLotMsrp = parseFloat(lot.msrp || lot.total_est_retail_value_msrp || lot.retail_price || 0) || 0;
  const price = isOpenForOffers ? convertToUsd(rawLotMsrp, rawLotCurrency) : convertToUsd(rawLotPrice, rawLotCurrency);
  const retailPrice = convertToUsd(rawLotMsrp, rawLotCurrency);
  const discountPercent = !isOpenForOffers && retailPrice > price && retailPrice > 0 ? Math.round(((retailPrice - price) / retailPrice) * 100) : 0;

  let img = lot.image || (Array.isArray(lot.warehouse_images) && lot.warehouse_images[0]) || (Array.isArray(lot.images) && lot.images[0]) || '';
  if (!img) {
    img = '';
  }

  const sku = lot.lot_number || (lot.id ? `LOT-${lot.id}` : '');
  let catName = '';
  if (Array.isArray(lot.category_allocations) && lot.category_allocations.length > 0) {
    catName = lot.category_allocations[0]?.category_name || lot.category_allocations[0]?.category || lot.category_allocations[0]?.name || '';
  } else if (typeof lot.category === 'object' && lot.category) {
    catName = lot.category.name || lot.category.title || '';
  } else if (lot.category) {
    catName = String(lot.category);
  }

  const brandName = lot.key_brands_included || lot.brand || '';
  const totalUnits = Number(lot.total_units_quantity ?? lot.quantity ?? 0);
  const resolvedCondition = lot.condition && String(lot.condition).trim() ? String(lot.condition).trim() : '';
  const rawInvCountry = lot.inventory_country && typeof lot.inventory_country === 'object' ? (lot.inventory_country.name || '') : String(lot.inventory_country || '').trim();
  const resolvedCountry = rawInvCountry || (lot.country && typeof lot.country === 'object' ? (lot.country.name || '') : String(lot.country || '').trim());
  const rawInvLoc = lot.inventory_location && typeof lot.inventory_location === 'object' ? (lot.inventory_location.name || lot.inventory_location.city || '') : String(lot.inventory_location || '').trim();
  const resolvedLocation = rawInvLoc || String(lot.location || '').trim() || resolvedCountry;
  const resolvedPallets = Number(lot.pallets ?? lot.pallet_count ?? 0) || 0;

  return {
    id: String(lot.id || sku),
    sku: sku,
    title: lot.listing_title || lot.title || lot.product_name || '',
    brand: brandName,
    category: catName,
    subCategory: '',
    condition: resolvedCondition,
    price: price,
    retailPrice: retailPrice,
    discountPercent: discountPercent,
    moq: 1,
    estQty: totalUnits,
    location: resolvedLocation,
    inventory_location: rawInvLoc || resolvedLocation,
    inventory_country: resolvedCountry,
    country: resolvedCountry,
    sourceCurrency: rawLotCurrency,
    sourcePrice: isOpenForOffers ? 0 : rawLotPrice,
    sourceMsrp: rawLotMsrp > 0 ? rawLotMsrp : 0,
    pallets: resolvedPallets,
    pallet_count: resolvedPallets,
    offer: typeof lot.offer === 'string' && lot.offer.trim() ? lot.offer.trim() : undefined,
    isCertified: Boolean(lot.third_party_certificate_available || lot.third_party_certificate),
    isVerifiedSeller: Boolean(lot.isVerifiedSeller ?? lot.is_verified_seller ?? false),
    sellerRating: Number(lot.sellerRating ?? lot.seller_rating ?? 0),
    image: img,
    description: lot.lot_description_and_notes || lot.description || '',
    specs: {
      'Lot Number': sku,
      'Total Units': String(totalUnits),
      'Load Type': lot.load_type || '',
      'Distinct SKUs': String(lot.number_of_distinct_skus ?? 0)
    },
    tags: [catName, brandName].filter(Boolean),
    warranty: lot.warranty || '',
    aiMatchScore: Math.round(lot.similarity_score || 0),
    matchReasons: Array.isArray(lot.match_reasons) ? lot.match_reasons : [],
    isLot: true,
    lotNumber: sku,
    totalUnits: totalUnits,
    open_for_offers: isOpenForOffers,
    openForOffers: isOpenForOffers,
    sale_method: lot.sale_method || lot.saleMethod || (isOpenForOffers ? 'offer' : ''),
    saleMethod: lot.sale_method || lot.saleMethod || (isOpenForOffers ? 'offer' : '')
  };
}

/**
 * Normalizes any backend item into an AiSearchResultItem, detecting whether it is a wholesale lot or a single product.
 */
function normalizeBackendItem(item: any): AiSearchResultItem {
  if (!item) return mapBackendProductToAiItem({});

  const isLot = Boolean(
    item.is_lot === true ||
    item.isLot === true ||
    item.type === 'lot' ||
    item.lot_number ||
    (item.sku && String(item.sku).startsWith('LOT-')) ||
    (item.product_id && String(item.product_id).startsWith('LOT-')) ||
    item.total_units_quantity !== undefined ||
    item.listing_title ||
    item.ask_price_surplus_payout
  );

  return isLot ? mapBackendLotToAiItem(item) : mapBackendProductToAiItem(item);
}

/**
 * Universal extractor for Unified API Responses returning products and lots in one payload.
 * Supports:
 * - { success: true, results: [...] } containing both products and lots
 * - { success: true, products: [...], lots: [...] }
 * - { success: true, results: { products: [...], lots: [...] } }
 * - { success: true, data: [...] }
 */
function parseUnifiedSearchPayload(data: any): AiSearchResultItem[] {
  if (!data) return [];

  // Case 1: results array containing unified items
  if (Array.isArray(data.results)) {
    return data.results.map(normalizeBackendItem);
  }

  // Case 2: separate products and lots arrays
  if (Array.isArray(data.products) || Array.isArray(data.lots)) {
    const prods = Array.isArray(data.products) ? data.products.map(mapBackendProductToAiItem) : [];
    const lots = Array.isArray(data.lots) ? data.lots.map(mapBackendLotToAiItem) : [];
    return [...prods, ...lots];
  }

  // Case 3: results object with products and lots
  if (data.results && typeof data.results === 'object') {
    const prods = Array.isArray(data.results.products) ? data.results.products.map(mapBackendProductToAiItem) : [];
    const lots = Array.isArray(data.results.lots) ? data.results.lots.map(mapBackendLotToAiItem) : [];
    if (prods.length || lots.length) {
      return [...prods, ...lots];
    }
  }

  // Case 4: data array
  if (Array.isArray(data.data)) {
    return data.data.map(normalizeBackendItem);
  }

  // Case 5: Root array
  if (Array.isArray(data)) {
    return data.map(normalizeBackendItem);
  }

  return [];
}

/**
 * Executes a Unified Live Natural Language Search across both Products and Wholesale Lots.
 * Connects to unified endpoints GET /api/search/?q=... and GET /api/products/semantic-search/?q=...
 * If query is empty, returns an empty result set (no products or lots displayed).
 */
export async function fetchSemanticSearchResults(
  query: string,
  options: SearchOptions = {}
): Promise<AiSearchResponse> {
  const startTime = performance.now();
  const trimmed = query.trim();

  // If no search query, return empty response immediately
  if (!trimmed) {
    return {
      query: '',
      intent: { rawQuery: '', cleanedQuery: '', confidence: 1 },
      results: [],
      totalCount: 0,
      executionMs: 0,
      mode: 'ai',
      availableCategories: [],
      priceRange: { min: 0, max: 0 }
    };
  }

  try {
    await ensureLiveExchangeRates();
    let liveResults: AiSearchResultItem[] = [];
    let parsedIntentFromApi: any = null;

    // 1. Primary Unified Typesense Endpoint: GET /api/search/?q=...
    try {
      const searchParams = new URLSearchParams();
      searchParams.set('q', trimmed);
      searchParams.set('limit', String(options.limit || 36));
      if (options.page) searchParams.set('page', String(options.page));
      if (options.type) searchParams.set('type', options.type);
      else if (options.isBulkLot) searchParams.set('type', 'lot');
      if (options.category && options.category !== 'All') searchParams.set('category', options.category);
      if (options.subcategory) searchParams.set('subcategory', options.subcategory);
      if (options.brand) searchParams.set('brand', options.brand);
      if (options.condition && options.condition !== 'All') searchParams.set('condition', options.condition);
      if (options.country) searchParams.set('country', options.country);
      if (options.city) searchParams.set('city', options.city);
      if (options.minPrice !== undefined) searchParams.set('min_price', String(options.minPrice));
      if (options.maxPrice !== undefined) searchParams.set('max_price', String(options.maxPrice));
      if (options.currency) searchParams.set('currency', options.currency);
      if (options.sortBy) {
        if (options.sortBy === 'price_asc') searchParams.set('sort_by', 'price:asc');
        else if (options.sortBy === 'price_desc') searchParams.set('sort_by', 'price:desc');
        else if (options.sortBy === 'discount_desc') searchParams.set('sort_by', 'discount:desc');
        else if (options.sortBy === 'newest') searchParams.set('sort_by', 'created_at:desc');
      }

      const searchRes = await fetch(`/api/search/?${searchParams.toString()}`, {
        headers: { 'Accept': 'application/json' }
      });
      if (searchRes.ok) {
        const searchData = await searchRes.json();
        const extracted = parseUnifiedSearchPayload(searchData);
        if (extracted.length > 0) {
          liveResults = extracted;
          parsedIntentFromApi = searchData.parsed_intent;
        }
      }
    } catch (e) {
      // Continue to next endpoint
    }

    // 2. Unified Semantic Endpoint: GET /api/products/semantic-search/?q=...
    if (liveResults.length === 0) {
      try {
        const semRes = await fetch(`/api/products/semantic-search/?q=${encodeURIComponent(trimmed)}&limit=36`, {
          headers: { 'Accept': 'application/json' }
        });
        if (semRes.ok) {
          const semData = await semRes.json();
          const extracted = parseUnifiedSearchPayload(semData);
          if (extracted.length > 0) {
            liveResults = extracted;
            parsedIntentFromApi = semData.parsed_intent;
          }
        }
      } catch (e) {
        // Continue to fallback
      }
    }

    // 3. Fallback: Concurrently query individual catalog & lot search endpoints
    if (liveResults.length === 0) {
      const [productsSettled, lotsSettled] = await Promise.allSettled([
        fetch(`/api/products/?search=${encodeURIComponent(trimmed)}`, {
          headers: { 'Accept': 'application/json' }
        }).then(r => r.ok ? r.json() : null),
        fetch(`/api/lots/?search=${encodeURIComponent(trimmed)}`, {
          headers: { 'Accept': 'application/json' }
        }).then(r => r.ok ? r.json() : null)
      ]);

      const prodData = productsSettled.status === 'fulfilled' ? productsSettled.value : null;
      const lotData = lotsSettled.status === 'fulfilled' ? lotsSettled.value : null;

      const prods = parseUnifiedSearchPayload(prodData);
      const lots = parseUnifiedSearchPayload(lotData);
      liveResults = [...prods, ...lots];
    }

    if (liveResults.length > 0) {
      // Apply client-side sorting
      const sortBy = options.sortBy || 'relevance';
      liveResults.sort((a, b) => {
        switch (sortBy) {
          case 'price_asc':
            return a.price - b.price;
          case 'price_desc':
            return b.price - a.price;
          case 'discount_desc':
            return b.discountPercent - a.discountPercent;
          case 'relevance':
          default:
            return b.aiMatchScore - a.aiMatchScore;
        }
      });

      const executionMs = Math.round((performance.now() - startTime) * 10) / 10;

      const categoryCounts: Record<string, number> = {};
      liveResults.forEach(item => {
        categoryCounts[item.category] = (categoryCounts[item.category] || 0) + 1;
      });
      const availableCategories = Object.entries(categoryCounts).map(([name, count]) => ({
        name,
        count
      }));

      const prices = liveResults.map(i => i.price);
      const priceRange = {
        min: prices.length ? Math.min(...prices) : 0,
        max: prices.length ? Math.max(...prices) : 10000
      };

      const intent: ParsedAiIntent = {
        rawQuery: query,
        cleanedQuery: parsedIntentFromApi?.semantic_keywords || trimmed,
        brand: parsedIntentFromApi?.brand || undefined,
        location: parsedIntentFromApi?.location || undefined,
        maxPrice: parsedIntentFromApi?.max_price != null ? parsedIntentFromApi.max_price : undefined,
        minPrice: parsedIntentFromApi?.min_price != null ? parsedIntentFromApi.min_price : undefined,
        confidence: 0.98
      };

      return {
        query,
        intent,
        results: liveResults,
        totalCount: liveResults.length,
        executionMs,
        mode: 'ai',
        availableCategories,
        priceRange
      };
    }
  } catch (err) {
    console.warn('Unified search error, checking local fallback:', err);
  }

  return {
    query,
    intent: { rawQuery: query, cleanedQuery: trimmed, confidence: 1 },
    results: [],
    totalCount: 0,
    executionMs: Math.round((performance.now() - startTime) * 10) / 10,
    mode: 'ai',
    availableCategories: [],
    priceRange: { min: 0, max: 0 }
  };
}

