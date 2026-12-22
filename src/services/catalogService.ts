import { apiClient, ApiResponse } from './apiClient';
import { slugify } from '../lib/slugs';
import { convertToUsd, ensureLiveExchangeRates } from '../lib/currency';

export interface ProductCategoryOption {
  id?: number | string;
  name: string;
  slug: string;
  count?: number;
}

export interface ProductSeo {
  meta_title?: string;
  meta_description?: string;
  url?: string;
  slug?: string;
  h1?: string;
  product_title?: string;
  short_description?: string;
  product_description?: string;
}

export interface ProductItem {
  id: string | number;
  product_id?: string;
  title: string;
  category: string;
  subCategory?: string;
  brand?: string;
  model?: string;
  condition?: string;
  price: number;
  liquidating_price?: number;
  liquidation_price?: number;
  liquidatingPrice?: number;
  currentPrice?: number;
  originalPrice?: number;
  previousPrice?: number;
  msrp?: number;
  moq: number;
  estQty: number;
  quantity?: number;
  currency?: string;
  sourceCurrency?: string;
  sourcePrice?: number;
  sourceOriginalPrice?: number;
  image: string;
  images?: string[];
  isCertified?: boolean;
  isNew?: boolean;
  isFeatured?: boolean;
  isBestSelling?: boolean;
  isNewArrival?: boolean;
  offer?: string;
  sku?: string;
  location?: string;
  inventory_location?: string;
  inventory_country?: string;
  inventory_city?: string;
  country?: string;
  manufacturing_country?: string;
  manufacturing_year?: string | number;
  dimensions?: string;
  expiry_date?: string | null;
  excluded_countries?: string[];
  reason_to_sell?: string;
  warranty?: string;
  third_party_certificate?: string | boolean;
  warranty_document?: string;
  third_party_documents?: string;
  views_count?: number;
  type?: 'single' | 'lot';
  description?: string;
  dateApproved?: string;
  createdAt?: string;
  updatedAt?: string;
  displayOrder?: number;
  seo?: ProductSeo;
}

export interface LotItem {
  id: string | number;
  lot_number?: string;
  vendor_id?: string;
  title: string;
  listing_title?: string;
  description?: string;
  lot_description_and_notes?: string;
  condition: string;
  source_type?: string;
  inventory_stock_age?: string;
  units: number;
  total_units_quantity?: number;
  primary_unit_type?: string;
  pallets: number;
  pallet_count?: number;
  number_of_distinct_skus?: number;
  msrp: number;
  total_est_retail_value_msrp?: number;
  price: number;
  liquidation_price?: number;
  liquidating_price?: number;
  ask_price_surplus_payout?: number;
  offer?: string;
  location: string;
  inventory_location?: string;
  inventory_country?: string;
  inventory_city?: string;
  country?: string;
  city?: string;
  image: string;
  warehouse_images?: string[];
  category?: string;
  category_allocations?: Array<{ alocation?: string; allocation?: string; category_name: string }>;
  key_brands_included?: string;
  total_weight?: string;
  load_type?: string;
  shipping_size?: string;
  lot_size?: string;
  shipping_terms?: string;
  currency?: string;
  sourceCurrency?: string;
  sourcePrice?: number;
  sourceMsrp?: number;
  excluded_export_countries?: string[];
  sale_method?: string;
  saleMethod?: string;
  sales_method?: string;
  salesMethod?: string;
  open_for_offers?: boolean;
  openForOffers?: boolean;
  is_open_for_offers?: boolean;
  file?: string;
  file_url?: string;
  manifest_items?: any[];
  products: any[];
  manifest_data: any[];
  enquiry_status?: string;
  active_status?: string;
  is_active?: boolean;
  is_featured?: boolean;
  is_best_selling?: boolean;
  is_new_arrival?: boolean;
  isFeatured?: boolean;
  isBestSelling?: boolean;
  isNewArrival?: boolean;
  third_party_certificate_available?: boolean;
  third_party_documents?: string[];
  created_at?: string;
  created_at_formatted?: string;
  type?: 'lot';
  seo?: ProductSeo;
}

export interface ProductRequestPayload {
  category: string;
  title: string;
  brand: string;
  model: string;
  condition: string;
  country: string;
  year: string;
  dimensions: string;
  expiry: string;
  quantity: string;
  moq?: string | number;
  min_order_quantity?: string | number;
  currency: string;
  liquidatingPrice: string;
  msrp?: string;
  previousPrice?: string;
  offer?: string | number;
  excludedCountries: string[];
  description: string;
  reasonToSell: string;
  warranty: string;
  certificate: boolean;
  imagesUploaded: boolean;
}

export interface LotRequestPayload {
  manifest_items: Array<{
    title: string;
    sku?: string;
    qty: number;
    msrp: number;
    category?: string;
    condition?: string;
  }>;
  total_units: number;
  total_retail: number;
  lot_title: string;
  asking_price: number;
  price?: number;
  msrp?: number;
  offer?: string | number;
  currency?: string;
  pallet_count?: number;
  condition?: string;
  category?: string;
  location?: string;
  inventory_location?: string;
  inventory_country?: string;
  inventory_city?: string;
  country?: string;
  city?: string;
  notes?: string;
  open_for_offers?: boolean | string;
  openForOffers?: boolean | string;
  is_open_for_offers?: boolean | string;
  sale_method?: string;
}

export function extractStringValue(val: any, fallback: string = ''): string {
  if (!val) return fallback;
  if (typeof val === 'string') return val;
  if (typeof val === 'object') {
    return val.name || val.title || val.label || val.slug || fallback;
  }
  return String(val);
}

export function sanitizeImageUrl(url: any): string {
  if (!url || typeof url !== 'string') return '';
  let cleaned = url.trim();
  const mdMatch = cleaned.match(/\[.*?\]\((https?:\/\/[^\)]+)\)/i);
  if (mdMatch && mdMatch[1]) {
    return mdMatch[1];
  }
  if (cleaned.startsWith('[') && cleaned.endsWith(']')) {
    cleaned = cleaned.slice(1, -1);
  }
  return cleaned;
}

export function detectCountryFromLocation(text?: string): string {
  if (!text || typeof text !== 'string') return '';
  const lower = text.toLowerCase();
  if (/\bindia\b|\bmaharashtra\b|\bmumbai\b|\bvasai\b|\bdelhi\b|\bbangalore\b|\bbengaluru\b|\bchennai\b|\bkolkata\b|\bhyderabad\b|\bpune\b|\bahmedabad\b|\bgujarat\b|\bkerala\b/i.test(lower)) {
    return 'India';
  }
  if (/\bunited arab emirates\b|\buae\b|\bdubai\b|\babu dhabi\b|\bsharjah\b|\bajman\b/i.test(lower)) {
    return 'United Arab Emirates';
  }
  if (/\bsaudi arabia\b|\bksa\b|\briyadh\b|\bjeddah\b|\bdammam\b|\bmecca\b|\bmedina\b/i.test(lower)) {
    return 'Saudi Arabia';
  }
  if (/\bqatar\b|\bdoha\b/i.test(lower)) {
    return 'Qatar';
  }
  if (/\bunited states\b|\busa\b|\bcalifornia\b|\btexas\b|\bnew york\b|\bflorida\b/i.test(lower)) {
    return 'United States';
  }
  if (/\bunited kingdom\b|\buk\b|\blondon\b/i.test(lower)) {
    return 'United Kingdom';
  }
  if (/\bgermany\b|\bberlin\b|\bmunich\b/i.test(lower)) {
    return 'Germany';
  }
  if (/\bchina\b|\bbeijing\b|\bshanghai\b|\bshenzhen\b/i.test(lower)) {
    return 'China';
  }
  if (/\bcanada\b/i.test(lower)) return 'Canada';
  if (/\bkuwait\b/i.test(lower)) return 'Kuwait';
  if (/\boman\b|\bmuscat\b/i.test(lower)) return 'Oman';
  if (/\bbahrain\b|\bmanama\b/i.test(lower)) return 'Bahrain';

  if (text.includes(',')) {
    const parts = text.split(',').map(p => p.trim()).filter(Boolean);
    const lastPart = parts[parts.length - 1];
    if (lastPart && !/\d{3,}/.test(lastPart) && lastPart.length < 35) {
      return lastPart;
    }
  }
  return '';
}

export function mapApiProductToProductItem(item: any, index: number): ProductItem {
  const rawCurrency = (item.currency || 'USD').toUpperCase().trim();
  const rawLiquidatingPrice = Number(item.liquidating_price || item.liquidation_price || item.liquidatingPrice || 0);
  const rawMsrpPrice = Number(item.msrp || item.originalPrice || item.previous_price || 0);
  const rawPrice = Number(item.price || item.current_price || (rawLiquidatingPrice ? Number(rawLiquidatingPrice.toFixed(3)) : 0));

  // Convert from backend country currency (QAR, AED, SAR, etc.) to USD
  const price = convertToUsd(rawPrice, rawCurrency);
  const liquidatingPrice = rawLiquidatingPrice > 0 ? convertToUsd(rawLiquidatingPrice, rawCurrency) : price;
  const msrpPrice = rawMsrpPrice > 0 ? convertToUsd(rawMsrpPrice, rawCurrency) : 0;
  const previousPrice = msrpPrice;
  const currentPrice = price;

  let rawImages: string[] = [];
  if (Array.isArray(item.images) && item.images.length > 0) {
    rawImages = item.images.map((img: any) => sanitizeImageUrl(typeof img === 'string' ? img : img?.url)).filter(Boolean);
  }

  let primaryImage = sanitizeImageUrl(item.image || item.image_url || item.photo || item.thumbnail);
  if (!primaryImage && rawImages.length > 0) {
    primaryImage = rawImages[0];
  }
  if (!primaryImage) {
    primaryImage = '';
  }
  if (rawImages.length === 0 && primaryImage) {
    rawImages = [primaryImage];
  }

  const categoryName = extractStringValue(item.category || item.category_name, '');
  const subCategoryName = extractStringValue(item.subcategory || item.subCategory, '');
  const brandName = extractStringValue(item.brand_name || item.brand || item.manufacturer, '');
  const conditionName = extractStringValue(item.condition || item.stock_condition, '');

  const rawCountry = extractStringValue(item.inventory_country || item.country, '');
  const rawLocation = extractStringValue(item.inventory_location || item.location, '');
  const rawLoc = rawLocation;
  const inventoryCountry = rawCountry || detectCountryFromLocation(rawLocation) || '';
  const inventoryCity = extractStringValue(item.inventory_city || item.city, '');
  let resolvedLocation = '';
  if (inventoryCity && inventoryCountry) {
    resolvedLocation = `${inventoryCity}, ${inventoryCountry}`;
  } else if (inventoryCountry) {
    resolvedLocation = inventoryCountry;
  } else if (inventoryCity) {
    resolvedLocation = inventoryCity;
  } else {
    resolvedLocation = rawLocation;
  }
  const locationName = inventoryCountry || resolvedLocation;

  const rawOffer = item.offer !== undefined && item.offer !== null && String(item.offer).trim() !== '' ? String(item.offer).trim() : undefined;
  const discountTarget = liquidatingPrice > 0 ? liquidatingPrice : price;
  const discountVal = previousPrice > discountTarget ? Math.round(((previousPrice - discountTarget) / previousPrice) * 100) : (msrpPrice > discountTarget ? Math.round(((msrpPrice - discountTarget) / msrpPrice) * 100) : 0);

  const rawApiProductDiscount = Number(
    item.discount_percent ??
    item.discount_percentage ??
    item.drop_percent ??
    item.drop_percentage ??
    item.discount ??
    0
  );

  let offerTag: string | undefined = undefined;
  if (rawOffer && !/open\s*to/i.test(rawOffer) && !/droper/i.test(rawOffer)) {
    const matchPct = rawOffer.match(/(\d+(?:\.\d+)?)\s*%/);
    if (matchPct) {
      offerTag = `${Math.round(parseFloat(matchPct[1]))}% DROP`;
    } else {
      const numOffer = parseFloat(rawOffer);
      if (!isNaN(numOffer) && numOffer > 0 && !rawOffer.includes(' ')) {
        offerTag = `${Math.round(numOffer)}% DROP`;
      } else if (rawOffer.toLowerCase().includes('drop')) {
        offerTag = rawOffer;
      }
    }
  }

  if (!offerTag && rawApiProductDiscount > 0) {
    offerTag = `${Math.round(rawApiProductDiscount)}% DROP`;
  }

  if (!offerTag && discountVal > 0) {
    offerTag = `${discountVal}% DROP`;
  }

  const rawSeo = item.seo && typeof item.seo === 'object' ? item.seo : {};
  const seoData: ProductSeo | undefined = (item.seo || item.meta_title || item.h1 || item.meta_description) ? {
    meta_title: rawSeo.meta_title || item.meta_title,
    meta_description: rawSeo.meta_description || item.meta_description,
    url: rawSeo.url || item.url,
    slug: rawSeo.slug || item.slug,
    h1: rawSeo.h1 || item.h1,
    product_title: rawSeo.product_title || item.product_title,
    short_description: rawSeo.short_description || item.short_description,
    product_description: rawSeo.product_description || item.product_description,
  } : undefined;

  return {
    id: item.id || item.product_id || `PROD-${index + 1}`,
    product_id: item.product_id || item.sku || `PRO-${item.id || index + 1}`,
    sku: item.product_id || item.sku || `PRO-${item.id || index + 1}`,
    title: item.product_name || item.title || item.name || 'Surplus Wholesale Product',
    category: categoryName,
    subCategory: subCategoryName,
    brand: brandName,
    model: item.model_no || item.model || item.part_no || '',
    condition: conditionName,
    price: price,
    liquidating_price: liquidatingPrice || price,
    liquidation_price: liquidatingPrice || price,
    liquidatingPrice: liquidatingPrice || price,
    currentPrice: price,
    originalPrice: previousPrice > price ? previousPrice : (msrpPrice > price ? msrpPrice : undefined),
    previousPrice: previousPrice > 0 ? previousPrice : (msrpPrice > 0 ? msrpPrice : undefined),
    msrp: msrpPrice > 0 ? msrpPrice : undefined,
    currency: 'USD',
    sourceCurrency: rawCurrency,
    sourcePrice: rawPrice,
    sourceOriginalPrice: rawMsrpPrice > rawPrice ? rawMsrpPrice : undefined,
    moq: Number(item.moq ?? item.minimum_order_quantity ?? item.min_qty ?? 0),
    estQty: Number(item.quantity ?? item.estQty ?? item.available_qty ?? item.stock ?? 0),
    quantity: Number(item.quantity ?? item.estQty ?? item.available_qty ?? item.stock ?? 0),
    image: primaryImage,
    images: rawImages,
    isCertified: Boolean(item.third_party_certificate ?? item.certificate ?? item.isCertified ?? item.is_certified ?? false),
    isNew: item.is_new_arrival || item.isNew || false,
    isFeatured: Boolean(item.is_featured),
    isBestSelling: Boolean(item.is_best_selling),
    isNewArrival: Boolean(item.is_new_arrival),
    offer: offerTag,
    location: inventoryCountry || locationName,
    inventory_location: rawLoc || locationName,
    inventory_country: inventoryCountry,
    inventory_city: inventoryCity,
    country: inventoryCountry,
    manufacturing_country: item.manufacturing_country || '',
    manufacturing_year: item.manufacturing_year || item.mfg_year || item.year || '',
    dimensions: item.dimensions || '',
    expiry_date: item.expiry_date || item.expiry || null,
    excluded_countries: Array.isArray(item.excluded_countries) ? item.excluded_countries : [],
    reason_to_sell: item.reason_to_sell || item.reasonToSell || '',
    warranty: item.warranty || item.warranty_period || '',
    third_party_certificate: item.third_party_certificate ?? item.certificate ?? item.third_party_docs ?? undefined,
    warranty_document: item.warranty_document || item.warranty_attachment || item.warranty_doc || '',
    third_party_documents: item.third_party_documents || item.certificate_document || item.third_party_docs || '',
    views_count: typeof item.views_count === 'number' ? item.views_count : undefined,
    type: 'single',
    description: item.description || item.product_name || '',
    dateApproved: item.date_approved || item.dateApproved || item.created_at || '',
    createdAt: item.created_at || '',
    updatedAt: item.updated_at || '',
    displayOrder: item.display_order || 0,
    seo: seoData,
  };
}


export function mapApiLotToLotItem(raw: any, index: number): LotItem {
  const item = raw?.lot || raw?.data || raw || {};
  const rawCurrency = (item.currency || 'USD').toUpperCase().trim();

  const rawLiquidationPrice = Number(
    item.liquidation_price ||
    item.liquidating_price ||
    item.ask_price_surplus_payout ||
    item.asking_price ||
    0
  );

  const rawMsrp = Number(
    item.msrp ||
    item.total_est_retail_value_msrp ||
    item.total_retail ||
    item.retail_price ||
    0
  );

  const rawPrice = Number(
    item.price ||
    item.total_price ||
    item.priceUsd ||
    (rawLiquidationPrice ? Number(rawLiquidationPrice.toFixed(3)) : 0)
  );

  // Convert raw lot prices to USD
  const price = convertToUsd(rawPrice, rawCurrency);
  const liquidationPrice = rawLiquidationPrice > 0 ? convertToUsd(rawLiquidationPrice, rawCurrency) : price;
  const msrp = rawMsrp > 0 ? convertToUsd(rawMsrp, rawCurrency) : 0;

  let image = item.image || item.image_url || item.photo || item.thumbnail || '';
  if (Array.isArray(item.images) && item.images.length > 0) {
    image = item.images[0]?.url || item.images[0] || image;
  }
  if (!image && Array.isArray(item.warehouse_images) && item.warehouse_images.length > 0) {
    const firstWh = item.warehouse_images[0];
    if (typeof firstWh === 'string') {
      if (firstWh.startsWith('http://') || firstWh.startsWith('https://')) {
        image = firstWh;
      } else if (firstWh.startsWith('/')) {
        image = firstWh;
      }
    }
  }
  if (!image || (!image.startsWith('http://') && !image.startsWith('https://') && !image.startsWith('/'))) {
    image = '';
  }

  const isOpenForOffers = Boolean(
    item.open_for_offers === true ||
    item.open_for_offers === 'true' ||
    item.openForOffers === true ||
    item.openForOffers === 'true' ||
    item.is_open_for_offers === true ||
    item.is_open_for_offers === 'true' ||
    (typeof item.offer === 'string' && /open\s*for\s*offer/i.test(item.offer))
  );

  const discountTarget = liquidationPrice > 0 ? liquidationPrice : price;
  const discount = !isOpenForOffers && msrp > discountTarget && msrp > 0 ? Math.round(((msrp - discountTarget) / msrp) * 100) : 0;

  let categoryName = '';
  if (Array.isArray(item.category_allocations) && item.category_allocations.length > 0) {
    categoryName = item.category_allocations[0]?.category_name || categoryName;
  } else if (item.category) {
    categoryName = extractStringValue(item.category, '');
  }

  const conditionName = extractStringValue(item.condition, '');

  const rawCountry = extractStringValue(item.inventory_country || item.country, '');
  const rawLoc = extractStringValue(item.inventory_location || item.location, '');
  const inventoryCountry = rawCountry || detectCountryFromLocation(rawLoc) || '';
  const inventoryCity = extractStringValue(item.inventory_city || item.city, '');
  let resolvedLocation = '';
  if (inventoryCity && inventoryCountry) {
    resolvedLocation = `${inventoryCity}, ${inventoryCountry}`;
  } else if (inventoryCountry) {
    resolvedLocation = inventoryCountry;
  } else if (inventoryCity) {
    resolvedLocation = inventoryCity;
  } else {
    resolvedLocation = rawLoc;
  }
  const locationName = resolvedLocation;

  const rawLotOffer = item.offer !== undefined && item.offer !== null && String(item.offer).trim() !== '' ? String(item.offer).trim() : undefined;
  const rawApiLotDiscount = Number(
    item.discount_percent ??
    item.discount_percentage ??
    item.drop_percent ??
    item.drop_percentage ??
    item.blended_discount_pct ??
    item.discount ??
    0
  );

  let lotOfferTag: string | undefined = undefined;
  if (!isOpenForOffers) {
    if (rawLotOffer && !/open\s*to/i.test(rawLotOffer) && !/droper/i.test(rawLotOffer)) {
      const matchPct = rawLotOffer.match(/(\d+(?:\.\d+)?)\s*%/);
      if (matchPct) {
        lotOfferTag = `${Math.round(parseFloat(matchPct[1]))}% DROP`;
      } else {
        const numLotOffer = parseFloat(rawLotOffer);
        if (!isNaN(numLotOffer) && numLotOffer > 0 && !rawLotOffer.includes(' ')) {
          lotOfferTag = `${Math.round(numLotOffer)}% DROP`;
        } else if (rawLotOffer.toLowerCase().includes('drop')) {
          lotOfferTag = rawLotOffer;
        }
      }
    }

    if (!lotOfferTag && rawApiLotDiscount > 0) {
      lotOfferTag = `${Math.round(rawApiLotDiscount)}% DROP`;
    }

    if (!lotOfferTag && discount > 0) {
      lotOfferTag = `${discount}% DROP`;
    }
  }

  const productsList = Array.isArray(item.products) && item.products.length > 0
    ? item.products
    : (Array.isArray(item.manifest_data) && item.manifest_data.length > 0
      ? item.manifest_data
      : (Array.isArray(item.manifest_items) ? item.manifest_items : []));

  const unitsCount = Number(
    item.units ??
    item.total_units_quantity ??
    item.total_units ??
    item.quantity ??
    (productsList.length > 0
      ? productsList.reduce((acc: number, p: any) => acc + Number(p.available_quantity || p.quantity || 0), 0)
      : 0)
  );

  const palletsCount = Number(item.pallets ?? item.pallet_count ?? 0);
  const distinctSkus = Number(item.number_of_distinct_skus || productsList.length);

  let manifestUrl = item.file_url || item.file || '';
  if (typeof manifestUrl === 'string') {
    manifestUrl = sanitizeImageUrl(manifestUrl);
  }

  return {
    id: item.id || item.lot_number || item.lot_id || `LOT-${index + 1}`,
    lot_number: item.lot_number || item.lot_id || `LOT-${item.id || index + 1}`,
    vendor_id: item.vendor_id || '',
    title: item.title || item.listing_title || item.lot_title || item.name || 'Wholesale Liquidation Lot',
    listing_title: item.listing_title || item.title || '',
    description: item.description || item.lot_description_and_notes || '',
    lot_description_and_notes: item.lot_description_and_notes || item.description || '',
    condition: conditionName,
    source_type: item.source_type || 'Overstock',
    inventory_stock_age: item.inventory_stock_age || '',
    units: unitsCount,
    total_units_quantity: unitsCount,
    primary_unit_type: item.primary_unit_type || 'Pieces / Units',
    pallets: palletsCount,
    pallet_count: palletsCount,
    number_of_distinct_skus: distinctSkus,
    msrp: msrp,
    total_est_retail_value_msrp: msrp,
    price: isOpenForOffers ? 0 : (price || liquidationPrice),
    liquidation_price: isOpenForOffers ? 0 : (liquidationPrice || price),
    liquidating_price: isOpenForOffers ? 0 : (liquidationPrice || price),
    ask_price_surplus_payout: isOpenForOffers ? 0 : (liquidationPrice || price),
    offer: isOpenForOffers ? 'Open for Offers' : lotOfferTag,
    location: inventoryCountry || locationName,
    inventory_location: rawLoc || locationName,
    inventory_country: inventoryCountry,
    inventory_city: inventoryCity,
    country: inventoryCountry,
    city: inventoryCity,
    image: image,
    warehouse_images: Array.isArray(item.warehouse_images)
      ? item.warehouse_images.map((wh: string) => {
        if (typeof wh === 'string' && wh.startsWith('/')) {
          return wh;
        }
        return wh;
      })
      : [],
    category: categoryName,
    category_allocations: Array.isArray(item.category_allocations) ? item.category_allocations : [],
    key_brands_included: item.key_brands_included || '',
    total_weight: item.total_weight || '',
    load_type: item.load_type || 'Pallet',
    shipping_size: item.shipping_size || 'Multi-Pallet / LTL',
    lot_size: item.lot_size || `${palletsCount} Pallets`,
    shipping_terms: item.shipping_terms || 'Buyer Arranges Freight',
    currency: 'USD',
    sourceCurrency: rawCurrency,
    sourcePrice: isOpenForOffers ? 0 : (rawPrice || rawLiquidationPrice),
    sourceMsrp: rawMsrp > 0 ? rawMsrp : 0,
    excluded_export_countries: Array.isArray(item.excluded_export_countries) ? item.excluded_export_countries : [],
    sale_method: item.sale_method || item.saleMethod || (isOpenForOffers ? 'offer' : ''),
    saleMethod: item.sale_method || item.saleMethod || (isOpenForOffers ? 'offer' : ''),
    sales_method: item.sale_method || item.saleMethod || (isOpenForOffers ? 'offer' : ''),
    salesMethod: item.sale_method || item.saleMethod || (isOpenForOffers ? 'offer' : ''),
    open_for_offers: isOpenForOffers,
    openForOffers: isOpenForOffers,
    is_open_for_offers: isOpenForOffers,
    file: manifestUrl,
    file_url: manifestUrl,
    manifest_items: productsList,
    products: productsList,
    manifest_data: productsList,
    enquiry_status: item.enquiry_status || 'approved',
    active_status: item.active_status || 'active',
    is_active: Boolean(item.is_active ?? true),
    is_featured: Boolean(item.is_featured || item.featured),
    is_best_selling: Boolean(item.is_best_selling || item.best_selling),
    is_new_arrival: Boolean(item.is_new_arrival || item.new_arrival),
    isFeatured: Boolean(item.is_featured || item.featured),
    isBestSelling: Boolean(item.is_best_selling || item.best_selling),
    isNewArrival: Boolean(item.is_new_arrival || item.new_arrival),
    third_party_certificate_available: Boolean(item.third_party_certificate_available || item.third_party_certificate),
    third_party_documents: Array.isArray(item.third_party_documents)
      ? item.third_party_documents.filter(Boolean)
      : (item.third_party_documents ? [String(item.third_party_documents)] : []),
    created_at: item.created_at || '',
    created_at_formatted: item.created_at_formatted || (item.created_at ? new Date(item.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : ''),
    type: 'lot',
  };
}


const productCache = new Map<string, ProductItem>();
let allProductsCache: ProductItem[] | null = null;
let lastProductsFetchTime = 0;

const lotCache = new Map<string, LotItem>();
let allLotsCache: LotItem[] | null = null;
let lastLotsFetchTime = 0;

const CACHE_TTL_MS = 60_000; // 60s in-memory TTL prevents redundant backend roundtrips and delivers 0ms instant page transitions
const PRIMED_PRODUCT_STORAGE_PREFIX = 'surplus_primed_prod_v1:';
const PRIMED_LOT_STORAGE_PREFIX = 'surplus_primed_lot_v1:';
const queryProductsCache = new Map<string, { data: ProductItem[]; timestamp: number }>();
const productCategoriesCache = new Map<string, { data: ProductCategoryOption[]; timestamp: number }>();
const queryLotsCache = new Map<string, { data: LotItem[]; timestamp: number }>();
const pendingProductFetches = new Map<string, Promise<ProductItem | null>>();
const pendingLotFetches = new Map<string, Promise<LotItem | null>>();

/**
 * Resolves as soon as ANY promise returns a non-null truthy match,
 * instead of blocking until the slowest fallback query finishes.
 */
function resolveFirstMatch<T>(promises: Promise<T | null>[]): Promise<T | null> {
  if (promises.length === 0) return Promise.resolve(null);
  return new Promise((resolve) => {
    let remaining = promises.length;
    let settled = false;

    for (const p of promises) {
      Promise.resolve(p)
        .then((val) => {
          if (!settled && val) {
            settled = true;
            resolve(val);
            return;
          }
          remaining -= 1;
          if (!settled && remaining === 0) {
            settled = true;
            resolve(null);
          }
        })
        .catch(() => {
          remaining -= 1;
          if (!settled && remaining === 0) {
            settled = true;
            resolve(null);
          }
        });
    }
  });
}

function indexProductInMemory(p: ProductItem, extraKeys: string[] = []): void {
  if (!p) return;
  for (const k of extraKeys) {
    if (k) productCache.set(k, p);
  }
  if (p.id !== undefined && p.id !== null) {
    productCache.set(String(p.id), p);
  }
  if (p.sku) {
    productCache.set(String(p.sku), p);
    productCache.set(String(p.sku).toLowerCase(), p);
    const slugSku = slugify(p.sku);
    if (slugSku) productCache.set(slugSku, p);
  }
  if (p.product_id) {
    productCache.set(String(p.product_id), p);
    productCache.set(String(p.product_id).toLowerCase(), p);
    const slugProdId = slugify(p.product_id);
    if (slugProdId) productCache.set(slugProdId, p);
  }
  if (p.model) {
    productCache.set(String(p.model).toLowerCase(), p);
    const slugModel = slugify(p.model);
    if (slugModel) productCache.set(slugModel, p);
  }
  if (p.title) {
    const s = slugify(p.title);
    if (s) productCache.set(s, p);
    productCache.set(p.title.toLowerCase().trim(), p);
  }
  if (p.seo?.slug) {
    productCache.set(p.seo.slug.toLowerCase().trim(), p);
    const sSlug = slugify(p.seo.slug);
    if (sSlug) productCache.set(sSlug, p);
  }
  if (p.seo?.h1) {
    productCache.set(p.seo.h1.toLowerCase().trim(), p);
    const sH1 = slugify(p.seo.h1);
    if (sH1) productCache.set(sH1, p);
  }
  if (p.seo?.product_title) {
    productCache.set(p.seo.product_title.toLowerCase().trim(), p);
    const sPt = slugify(p.seo.product_title);
    if (sPt) productCache.set(sPt, p);
  }
  if (p.seo?.url) {
    const lastSeg = p.seo.url.split('/').filter(Boolean).pop();
    if (lastSeg) {
      productCache.set(lastSeg.toLowerCase(), p);
      const sLast = slugify(lastSeg);
      if (sLast) productCache.set(sLast, p);
    }
  }
}

function indexLotInMemory(l: LotItem, extraKeys: string[] = []): void {
  if (!l) return;
  for (const k of extraKeys) {
    if (k) lotCache.set(k, l);
  }
  if (l.id !== undefined && l.id !== null) {
    lotCache.set(String(l.id), l);
  }
  if (l.lot_number) {
    lotCache.set(String(l.lot_number), l);
    lotCache.set(String(l.lot_number).toLowerCase(), l);
    const slugLot = slugify(l.lot_number);
    if (slugLot) lotCache.set(slugLot, l);
  }
  if (l.title) {
    const slug = slugify(l.title);
    if (slug) lotCache.set(slug, l);
    lotCache.set(l.title.toLowerCase().trim(), l);
  }
  if (l.listing_title && l.listing_title !== l.title) {
    const listSlug = slugify(l.listing_title);
    if (listSlug) lotCache.set(listSlug, l);
    lotCache.set(l.listing_title.toLowerCase().trim(), l);
  }
}

export const catalogService = {
  /**
   * Connect to GET /api/products/ to fetch single product items (NOT lots).
   * Uses in-memory cache to prevent redundant backend roundtrips.
   * Default limit is set to 24 so catalog requests are lightweight and fast.
   */
  async getProducts(params?: { category?: string; search?: string; vendor_id?: string; collection?: string; limit?: number; page?: number }): Promise<ProductItem[]> {
    const isDefaultQuery = (!params?.category || params.category === 'All' || params.category === 'all') && !params?.search && !params?.vendor_id && !params?.collection && !params?.limit && !params?.page;

    if (isDefaultQuery && allProductsCache && (Date.now() - lastProductsFetchTime < CACHE_TTL_MS)) {
      return allProductsCache;
    }

    const queryKey = JSON.stringify(params || {});
    const cachedQuery = queryProductsCache.get(queryKey);
    if (cachedQuery && cachedQuery.data.length > 0 && (Date.now() - cachedQuery.timestamp < CACHE_TTL_MS)) {
      return cachedQuery.data;
    }

    try {
      let endpoint = '/api/products/';
      const queryParts: string[] = [];
      if (params?.category && params.category !== 'All' && params.category !== 'all') {
        queryParts.push(`category=${encodeURIComponent(params.category)}`);
      }
      if (params?.search) {
        queryParts.push(`search=${encodeURIComponent(params.search)}`);
      }
      if (params?.vendor_id) {
        queryParts.push(`vendor_id=${encodeURIComponent(params.vendor_id)}`);
      }
      const isNewArrivalsByApprovedDate =
        params?.collection &&
        ['new_arrivals', 'new-arrivals', 'new_arrival', 'new'].includes(params.collection.toLowerCase());

      if (params?.collection && !isNewArrivalsByApprovedDate) {
        queryParts.push(`collection=${encodeURIComponent(params.collection)}`);
      }
      if (params?.page) {
        queryParts.push(`page=${encodeURIComponent(params.page)}`);
      }
      // Sensible default limit of 24 for catalog queries (prevents slow 5,000 item downloads)
      const limit = isNewArrivalsByApprovedDate ? Math.max(params?.limit ?? 24, 48) : (params?.limit ?? 24);
      queryParts.push(`limit=${encodeURIComponent(limit)}`);

      if (queryParts.length > 0) {
        endpoint += `?${queryParts.join('&')}`;
      }

      const [response] = await Promise.all([
        apiClient(endpoint, { silent: true, cacheTtl: CACHE_TTL_MS, staleWhileRevalidate: true }),
        ensureLiveExchangeRates(),
      ]);
      if (!response.success || !response.data) {
        return isDefaultQuery ? (allProductsCache || []) : [];
      }

      let rawList: any[] = [];
      const data = response.data;
      if (Array.isArray(data)) {
        rawList = data;
      } else if (Array.isArray(data.results)) {
        rawList = data.results;
      } else if (Array.isArray(data.products)) {
        rawList = data.products;
      } else if (Array.isArray(data.data)) {
        rawList = data.data;
      }

      if (data && Array.isArray(data.available_categories) && data.available_categories.length > 0) {
        const colKey = (params?.collection || 'all').toLowerCase();
        const normalizedCats: ProductCategoryOption[] = data.available_categories
          .filter((c: any) => c && c.name)
          .map((c: any) => ({
            id: c.id,
            name: String(c.name).trim(),
            slug: String(c.slug || c.name).trim(),
            count: typeof c.count === 'number' ? c.count : undefined,
          }));
        if (normalizedCats.length > 0) {
          productCategoriesCache.set(colKey, { data: normalizedCats, timestamp: Date.now() });
          if (!params?.collection || isNewArrivalsByApprovedDate) {
            productCategoriesCache.set('all', { data: normalizedCats, timestamp: Date.now() });
            productCategoriesCache.set('new_arrivals', { data: normalizedCats, timestamp: Date.now() });
          }
        }
      }

      // Filter to include products ONLY (exclude lots)
      const productsOnly = rawList.filter((item: any) => {
        if (item.type === 'lot' || item.is_lot === true || item.isLot === true) {
          return false;
        }
        return true;
      });

      let mappedList = productsOnly.map(mapApiProductToProductItem);

      if (isNewArrivalsByApprovedDate) {
        mappedList = [...mappedList].sort((a, b) => {
          const tA = a.dateApproved ? new Date(a.dateApproved).getTime() : (a.createdAt ? new Date(a.createdAt).getTime() : 0);
          const tB = b.dateApproved ? new Date(b.dateApproved).getTime() : (b.createdAt ? new Date(b.createdAt).getTime() : 0);
          return (isNaN(tB) ? 0 : tB) - (isNaN(tA) ? 0 : tA);
        });
        if (params?.limit) {
          mappedList = mappedList.slice(0, params.limit);
        }
      }

      // Index every product into productCache for instant lookup
      mappedList.forEach((p) => {
        productCache.set(String(p.id), p);
        if (p.sku) {
          productCache.set(String(p.sku), p);
          productCache.set(String(p.sku).toLowerCase(), p);
          const slugSku = slugify(p.sku);
          if (slugSku) productCache.set(slugSku, p);
        }
        if (p.product_id) {
          productCache.set(String(p.product_id), p);
          productCache.set(String(p.product_id).toLowerCase(), p);
          const slugProdId = slugify(p.product_id);
          if (slugProdId) productCache.set(slugProdId, p);
        }
        if (p.model) {
          productCache.set(String(p.model).toLowerCase(), p);
          const slugModel = slugify(p.model);
          if (slugModel) productCache.set(slugModel, p);
        }
        const s = slugify(p.title);
        if (s) {
          productCache.set(s, p);
        }
        productCache.set(p.title.toLowerCase().trim(), p);
        if (p.seo?.slug) {
          productCache.set(p.seo.slug.toLowerCase().trim(), p);
          const sSlug = slugify(p.seo.slug);
          if (sSlug) productCache.set(sSlug, p);
        }
        if (p.seo?.h1) {
          productCache.set(p.seo.h1.toLowerCase().trim(), p);
          const sH1 = slugify(p.seo.h1);
          if (sH1) productCache.set(sH1, p);
        }
        if (p.seo?.product_title) {
          productCache.set(p.seo.product_title.toLowerCase().trim(), p);
          const sPt = slugify(p.seo.product_title);
          if (sPt) productCache.set(sPt, p);
        }
      });

      if (mappedList.length > 0) {
        queryProductsCache.set(queryKey, { data: mappedList, timestamp: Date.now() });

        if (isDefaultQuery || (!params?.category && !params?.search && !params?.vendor_id && !params?.collection && (params?.limit ?? 0) >= 200)) {
          allProductsCache = mappedList;
          lastProductsFetchTime = Date.now();
        }
      }

      return mappedList;
    } catch (error) {
      console.warn('[catalogService] Error fetching /api/products/:', error);
      return isDefaultQuery ? (allProductsCache || []) : [];
    }
  },

  /**
   * Connect to GET /api/lots/ to fetch wholesale lot batch items.
   * If no lot data is returned from the API, returns an empty array.
   */
  async getLots(params?: { category?: string; search?: string; vendor_id?: string; collection?: string; limit?: number; page?: number }): Promise<LotItem[]> {
    const isDefaultQuery = (!params?.category || params.category === 'All' || params.category === 'View All') && !params?.search && !params?.vendor_id && (!params?.collection || params.collection === 'all') && !params?.limit && !params?.page;

    if (isDefaultQuery && allLotsCache && (Date.now() - lastLotsFetchTime < CACHE_TTL_MS)) {
      return allLotsCache;
    }

    const lotQueryKey = JSON.stringify(params || {});
    const cachedLotQuery = queryLotsCache.get(lotQueryKey);
    if (cachedLotQuery && (Date.now() - cachedLotQuery.timestamp < CACHE_TTL_MS)) {
      return cachedLotQuery.data;
    }

    try {
      let endpoint = '/api/lots/';
      const queryParts: string[] = [];
      if (params?.category && params.category !== 'All' && params.category !== 'View All') {
        queryParts.push(`category=${encodeURIComponent(params.category)}`);
      }
      if (params?.search) {
        queryParts.push(`search=${encodeURIComponent(params.search)}`);
      }
      if (params?.vendor_id) {
        queryParts.push(`vendor_id=${encodeURIComponent(params.vendor_id)}`);
      }
      if (params?.collection && params.collection !== 'all') {
        queryParts.push(`collection=${encodeURIComponent(params.collection)}`);
      }
      if (params?.page) {
        queryParts.push(`page=${encodeURIComponent(params.page)}`);
      }
      const limit = params?.limit ?? 24;
      queryParts.push(`limit=${encodeURIComponent(limit)}`);

      if (queryParts.length > 0) {
        endpoint += `?${queryParts.join('&')}`;
      }

      const [response] = await Promise.all([
        apiClient(endpoint, {
          silent: true,
          timeout: 30000,
          cacheTtl: CACHE_TTL_MS,
          staleWhileRevalidate: true,
        }),
        ensureLiveExchangeRates(),
      ]);
      if (!response.success || !response.data) {
        return isDefaultQuery ? (allLotsCache || []) : [];
      }

      let rawList: any[] = [];
      const data = response.data;
      if (Array.isArray(data)) {
        rawList = data;
      } else if (Array.isArray(data.results)) {
        rawList = data.results;
      } else if (Array.isArray(data.lots)) {
        rawList = data.lots;
      } else if (Array.isArray(data.data)) {
        rawList = data.data;
      }

      const mappedLots = rawList.map(mapApiLotToLotItem);

      mappedLots.forEach((l) => indexLotInMemory(l));

      if (mappedLots.length > 0) {
        queryLotsCache.set(lotQueryKey, { data: mappedLots, timestamp: Date.now() });

        if (isDefaultQuery || (!params?.category && !params?.search && !params?.vendor_id && (!params?.collection || params.collection === 'all') && (params?.limit ?? 0) >= 48)) {
          allLotsCache = mappedLots;
          lastLotsFetchTime = Date.now();
        }
      }

      return mappedLots;
    } catch (error) {
      console.warn('[catalogService] Error fetching /api/lots/:', error);
      return isDefaultQuery ? (allLotsCache || []) : [];
    }
  },

  async submitProductRequest(payload: ProductRequestPayload): Promise<ApiResponse> {
    const res = await apiClient('/api/submit-product-request/', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    if (res.success) {
      this.clearProductCache();
    }
    return res;
  },

  /**
   * Indexes a batch of products (e.g., from SSR homepage/listing pages) into the
   * in-memory productCache so subsequent Product Detail lookups resolve in <1ms.
   */
  primeProductsBatch(list: ProductItem[] | null | undefined): void {
    if (!Array.isArray(list) || list.length === 0) return;
    list.forEach((p) => indexProductInMemory(p));
  },

  /**
   * Indexes a batch of lots (e.g., from SSR homepage/listing pages) into the
   * in-memory lotCache so subsequent Lot Detail lookups resolve in <1ms.
   */
  primeLotsBatch(list: LotItem[] | null | undefined): void {
    if (!Array.isArray(list) || list.length === 0) return;
    list.forEach((l) => indexLotInMemory(l));
  },

  /**
   * Primes a product into in-memory + sessionStorage cache for 0ms Product Detail transitions.
   */
  primeProduct(p: ProductItem | null | undefined, slugOrUrl?: string): void {
    if (!p) return;
    const extra: string[] = [];
    if (slugOrUrl) {
      const seg = slugOrUrl.split('/').filter(Boolean).pop() || slugOrUrl;
      extra.push(seg, seg.toLowerCase(), slugify(seg));
    }
    indexProductInMemory(p, extra);
    if (typeof window !== 'undefined') {
      try {
        const storageKey = slugOrUrl
          ? (slugOrUrl.split('/').filter(Boolean).pop() || String(p.id)).toLowerCase()
          : String(p.seo?.slug || slugify(p.title) || p.id).toLowerCase();
        sessionStorage.setItem(
          `${PRIMED_PRODUCT_STORAGE_PREFIX}${storageKey}`,
          JSON.stringify({ data: p, ts: Date.now() })
        );
      } catch {
        // Ignore storage quota errors
      }
    }
  },

  /**
   * Synchronously checks in-memory & sessionStorage for a cached product (0ms hydration).
   */
  getCachedProductSync(id: string | number): ProductItem | null {
    if (!id) return null;
    const key = String(id).trim();
    if (!key) return null;
    const keyLower = key.toLowerCase();
    const targetSlug = slugify(key);

    if (productCache.has(key)) return productCache.get(key)!;
    if (productCache.has(keyLower)) return productCache.get(keyLower)!;
    if (targetSlug && productCache.has(targetSlug)) return productCache.get(targetSlug)!;

    if (typeof window !== 'undefined') {
      try {
        const raw =
          sessionStorage.getItem(`${PRIMED_PRODUCT_STORAGE_PREFIX}${keyLower}`) ||
          (targetSlug ? sessionStorage.getItem(`${PRIMED_PRODUCT_STORAGE_PREFIX}${targetSlug}`) : null);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed?.data && Date.now() - Number(parsed.ts || 0) < 5 * 60 * 1000) {
            indexProductInMemory(parsed.data, [key, keyLower, targetSlug]);
            return parsed.data as ProductItem;
          }
        }
      } catch {
        // Ignore parse errors
      }
    }
    return null;
  },

  /**
   * Primes a lot into in-memory + sessionStorage cache for 0ms Lot Detail transitions.
   */
  primeLot(l: LotItem | null | undefined, slugOrUrl?: string): void {
    if (!l) return;
    const extra: string[] = [];
    if (slugOrUrl) {
      const seg = slugOrUrl.split('/').filter(Boolean).pop() || slugOrUrl;
      extra.push(seg, seg.toLowerCase(), slugify(seg));
    }
    indexLotInMemory(l, extra);
    if (typeof window !== 'undefined') {
      try {
        const storageKey = slugOrUrl
          ? (slugOrUrl.split('/').filter(Boolean).pop() || String(l.id)).toLowerCase()
          : String(slugify(l.title) || l.id).toLowerCase();
        sessionStorage.setItem(
          `${PRIMED_LOT_STORAGE_PREFIX}${storageKey}`,
          JSON.stringify({ data: l, ts: Date.now() })
        );
      } catch {
        // Ignore storage quota errors
      }
    }
  },

  /**
   * Synchronously checks in-memory & sessionStorage for a cached lot (0ms hydration).
   */
  getCachedLotSync(id: string | number): LotItem | null {
    if (!id) return null;
    const key = String(id).trim();
    if (!key) return null;
    const keyLower = key.toLowerCase();
    const targetSlug = slugify(key);

    if (lotCache.has(key)) return lotCache.get(key)!;
    if (lotCache.has(keyLower)) return lotCache.get(keyLower)!;
    if (targetSlug && lotCache.has(targetSlug)) return lotCache.get(targetSlug)!;

    if (typeof window !== 'undefined') {
      try {
        const raw =
          sessionStorage.getItem(`${PRIMED_LOT_STORAGE_PREFIX}${keyLower}`) ||
          (targetSlug ? sessionStorage.getItem(`${PRIMED_LOT_STORAGE_PREFIX}${targetSlug}`) : null);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed?.data && Date.now() - Number(parsed.ts || 0) < 5 * 60 * 1000) {
            indexLotInMemory(parsed.data, [key, keyLower, targetSlug]);
            return parsed.data as LotItem;
          }
        }
      } catch {
        // Ignore parse errors
      }
    }
    return null;
  },

  /**
   * Fetch single product by ID, SKU, model number, or slugified title.
   * Fast-first parallel resolution: resolves the instant the first query matches
   * instead of blocking on full-catalog limit=1000 downloads.
   */
  async getProductById(id: string | number, categoryHint?: string): Promise<ProductItem | null> {
    if (!id) return null;
    const key = String(id).trim();
    if (!key) return null;
    const keyLower = key.toLowerCase();
    const targetSlug = slugify(key);

    const matchesProduct = (p: ProductItem): boolean => {
      if (!p) return false;
      // 1. Direct ID match
      if (String(p.id) === key) return true;
      // 2. SKU / Product ID match
      const pSku = String(p.sku || '').toLowerCase().trim();
      const pProdId = String(p.product_id || '').toLowerCase().trim();
      if (pSku && (pSku === keyLower || (targetSlug && slugify(pSku) === targetSlug))) return true;
      if (pProdId && (pProdId === keyLower || (targetSlug && slugify(pProdId) === targetSlug))) return true;
      // 3. Model number match
      const pModel = String(p.model || '').toLowerCase().trim();
      if (pModel && (pModel === keyLower || (targetSlug && slugify(pModel) === targetSlug))) return true;
      // 4. Title slug match
      const pSlug = slugify(p.title);
      if (targetSlug && pSlug && pSlug === targetSlug) return true;
      // 5. Title lowercase match
      if (p.title.toLowerCase().trim() === keyLower) return true;
      // 6. Model number suffix in slug (e.g. key ends with model number)
      if (pModel && pModel.length >= 4 && (keyLower.endsWith(pModel) || (targetSlug && targetSlug.endsWith(slugify(pModel))))) return true;
      // 7. SEO match (slug, h1, product_title, url)
      if (p.seo?.slug) {
        const seoSlugLower = p.seo.slug.toLowerCase().trim();
        if (seoSlugLower === keyLower || (targetSlug && slugify(p.seo.slug) === targetSlug)) return true;
      }
      if (p.seo?.h1) {
        const h1Lower = p.seo.h1.toLowerCase().trim();
        if (h1Lower === keyLower || (targetSlug && slugify(p.seo.h1) === targetSlug)) return true;
      }
      if (p.seo?.product_title) {
        const ptLower = p.seo.product_title.toLowerCase().trim();
        if (ptLower === keyLower || (targetSlug && slugify(p.seo.product_title) === targetSlug)) return true;
      }
      if (p.seo?.url) {
        const u = p.seo.url.toLowerCase().trim();
        if (u.endsWith(`/${keyLower}`) || u.endsWith(`/${targetSlug}`) || u === keyLower) return true;
      }
      return false;
    };

    const cacheProduct = (p: ProductItem) => {
      indexProductInMemory(p, [key, keyLower, targetSlug]);
    };

    // 1. Instant Cache Lookup (in-memory + sessionStorage)
    if (CACHE_TTL_MS > 0) {
      const syncHit = this.getCachedProductSync(key);
      if (syncHit) return syncHit;

      if (allProductsCache && allProductsCache.length > 0) {
        const match = allProductsCache.find(matchesProduct);
        if (match) {
          cacheProduct(match);
          return match;
        }
      }
    }

    // 2. Fast-first parallel API execution with in-flight deduplication
    const inFlightKey = `${key}:${categoryHint || ''}`;
    if (pendingProductFetches.has(inFlightKey)) {
      return pendingProductFetches.get(inFlightKey)!;
    }

    const extractFromSearch = (res: ApiResponse): ProductItem | null => {
      if (res.success && res.data) {
        const raw = Array.isArray(res.data) ? res.data : (res.data.products || res.data.results || []);
        const mapped = raw.map(mapApiProductToProductItem);
        mapped.forEach((item: ProductItem) => indexProductInMemory(item));
        return mapped.find(matchesProduct) || null;
      }
      return null;
    };

    const fetchPromise = (async (): Promise<ProductItem | null> => {
      try {
        // Trigger non-blocking forex rate refresh
        void ensureLiveExchangeRates();

        const fastPromises: Promise<ProductItem | null>[] = [];
        const tokens = key.split(/[-_\s]+/).filter(Boolean);
        const spaceQuery = tokens.join(' ').trim();
        // Identify high-signal model/SKU/part tokens (alphanumeric with digits, length >= 3)
        const modelToken = tokens.find((t) => /\d/.test(t) && t.length >= 3) || '';
        // Short 2-3 word phrase using spaces (matches backend icontains title search)
        const shortPhrase = tokens.slice(0, Math.min(3, tokens.length)).join(' ').trim();
        const tailPhrase = tokens.length >= 2 ? tokens.slice(-2).join(' ').trim() : '';

        // A) Direct numeric ID lookup if applicable
        if (/^\d+$/.test(key)) {
          fastPromises.push(
            apiClient(`/api/products/${encodeURIComponent(key)}/`, {
              silent: true,
              timeout: 3000,
              cacheTtl: CACHE_TTL_MS,
              staleWhileRevalidate: true,
            })
              .then((res) => {
                if (res.success && res.data) {
                  const payload = res.data?.product || res.data?.data || res.data;
                  if (payload && (payload.id || payload.title)) {
                    return mapApiProductToProductItem(payload, 0);
                  }
                }
                return null;
              })
              .catch(() => null)
          );
        }

        // B) Space-separated full title search (fixes hyphenated URL slug mismatch against backend search)
        if (spaceQuery) {
          fastPromises.push(
            apiClient(`/api/products/?search=${encodeURIComponent(spaceQuery)}&limit=15`, {
              silent: true,
              timeout: 3500,
              cacheTtl: CACHE_TTL_MS,
              staleWhileRevalidate: true,
            })
              .then(extractFromSearch)
              .catch(() => null)
          );
        }

        // C) Distinctive model/SKU/part-number token search (highest hit rate & smallest payload)
        if (modelToken && modelToken.toLowerCase() !== spaceQuery.toLowerCase()) {
          fastPromises.push(
            apiClient(`/api/products/?search=${encodeURIComponent(modelToken)}&limit=15`, {
              silent: true,
              timeout: 3500,
              cacheTtl: CACHE_TTL_MS,
              staleWhileRevalidate: true,
            })
              .then(extractFromSearch)
              .catch(() => null)
          );
        }

        // D) First 2-3 words phrase search (handles slugs with appended brand/model/suffixes)
        if (shortPhrase && shortPhrase.toLowerCase() !== spaceQuery.toLowerCase()) {
          fastPromises.push(
            apiClient(`/api/products/?search=${encodeURIComponent(shortPhrase)}&limit=20`, {
              silent: true,
              timeout: 3500,
              cacheTtl: CACHE_TTL_MS,
              staleWhileRevalidate: true,
            })
              .then(extractFromSearch)
              .catch(() => null)
          );
        }

        // E) Tail phrase search if slug ends with specific model/product words
        if (tailPhrase && tailPhrase.toLowerCase() !== spaceQuery.toLowerCase() && tailPhrase.toLowerCase() !== shortPhrase.toLowerCase()) {
          fastPromises.push(
            apiClient(`/api/products/?search=${encodeURIComponent(tailPhrase)}&limit=20`, {
              silent: true,
              timeout: 3500,
              cacheTtl: CACHE_TTL_MS,
              staleWhileRevalidate: true,
            })
              .then(extractFromSearch)
              .catch(() => null)
          );
        }

        // Resolve IMMEDIATELY as soon as the fastest matching query returns
        const fastMatch = await resolveFirstMatch(fastPromises);
        if (fastMatch) {
          cacheProduct(fastMatch);
          return fastMatch;
        }

        // Tier 2 Fallback: only executed if all targeted searches missed;
        // caches the full catalog index so all future lookups resolve in <1ms.
        const fallbackPromises: Promise<ProductItem | null>[] = [];
        const longestWord = [...tokens].sort((a, b) => b.length - a.length)[0] || '';
        if (longestWord.length >= 4 && longestWord.toLowerCase() !== modelToken.toLowerCase()) {
          fallbackPromises.push(
            apiClient(`/api/products/?search=${encodeURIComponent(longestWord)}&limit=40`, {
              silent: true,
              timeout: 4000,
              cacheTtl: CACHE_TTL_MS,
              staleWhileRevalidate: true,
            })
              .then(extractFromSearch)
              .catch(() => null)
          );
        }

        if (!allProductsCache || allProductsCache.length === 0 || (Date.now() - lastProductsFetchTime >= CACHE_TTL_MS)) {
          fallbackPromises.push(
            this.getProducts({ limit: 500 })
              .then((fullList) => fullList.find(matchesProduct) || null)
              .catch(() => null)
          );
        }

        const fallbackMatch = await resolveFirstMatch(fallbackPromises);
        if (fallbackMatch) {
          cacheProduct(fallbackMatch);
          return fallbackMatch;
        }

        if (allProductsCache && allProductsCache.length > 0) {
          const finalMatch = allProductsCache.find(matchesProduct);
          if (finalMatch) {
            cacheProduct(finalMatch);
            return finalMatch;
          }
        }
      } catch (err) {
        console.warn(`[catalogService] Error fetching product ${id}:`, err);
      }

      return null;
    })().finally(() => {
      pendingProductFetches.delete(inFlightKey);
    });

    pendingProductFetches.set(inFlightKey, fetchPromise);
    return fetchPromise;
  },

  /**
   * Fetch single lot by ID, lot_id, or slugified title.
   * Fast-first parallel execution: tries lightweight targeted searches before
   * falling back to a broader lot list download.
   */
  async getLotById(id: string | number): Promise<LotItem | null> {
    if (!id) return null;
    const key = String(id).trim();
    if (!key) return null;
    const keyLower = key.toLowerCase();
    const targetSlug = slugify(key);

    const matchesLot = (l: LotItem): boolean =>
      String(l.id).toLowerCase() === keyLower ||
      String(l.lot_number || '').toLowerCase() === keyLower ||
      (Boolean(targetSlug) && slugify(l.lot_number) === targetSlug) ||
      (Boolean(targetSlug) && slugify(l.title) === targetSlug) ||
      (Boolean(targetSlug) && Boolean(l.listing_title) && slugify(l.listing_title) === targetSlug) ||
      l.title.toLowerCase().trim() === keyLower ||
      (Boolean(l.listing_title) && l.listing_title!.toLowerCase().trim() === keyLower) ||
      encodeURIComponent(l.title) === key;

    // 1. Instant Cache Lookup (in-memory + sessionStorage)
    if (CACHE_TTL_MS > 0) {
      const syncHit = this.getCachedLotSync(key);
      if (syncHit) return syncHit;

      if (allLotsCache && allLotsCache.length > 0) {
        const match = allLotsCache.find(matchesLot);
        if (match) {
          indexLotInMemory(match, [key, keyLower, targetSlug]);
          return match;
        }
      }
    }

    const inFlightLotKey = key;
    if (pendingLotFetches.has(inFlightLotKey)) {
      return pendingLotFetches.get(inFlightLotKey)!;
    }

    const extractLotFromSearch = (res: ApiResponse): LotItem | null => {
      if (res.success && res.data) {
        const raw = Array.isArray(res.data)
          ? res.data
          : (res.data.lots || res.data.results || res.data.data || []);
        const mapped = raw.map(mapApiLotToLotItem);
        mapped.forEach((item: LotItem) => indexLotInMemory(item));
        return mapped.find(matchesLot) || null;
      }
      return null;
    };

    const fetchPromise = (async (): Promise<LotItem | null> => {
      try {
        // Non-blocking forex rate refresh
        void ensureLiveExchangeRates();

        const isNumericId = /^\d+$/.test(key);
        const isLotNum = /^lot-?\d+/i.test(key);
        const tokens = key.split(/[-_\s]+/).filter(Boolean);
        const spaceQuery = tokens.join(' ').trim();
        const shortPhrase = tokens.slice(0, Math.min(3, tokens.length)).join(' ').trim();
        const tailPhrase = tokens.length >= 2 ? tokens.slice(-2).join(' ').trim() : '';

        const fastPromises: Promise<LotItem | null>[] = [];

        // A) Direct lot ID / lot_number endpoint
        if (isNumericId || isLotNum) {
          fastPromises.push(
            apiClient(`/api/lots/${encodeURIComponent(key)}/`, {
              silent: true,
              timeout: 3000,
              cacheTtl: CACHE_TTL_MS,
              staleWhileRevalidate: true,
            })
              .then((res) => {
                if (res.success && res.data) {
                  const payload = res.data?.lot || res.data?.data || res.data;
                  if (payload && (payload.id || payload.title || payload.lot_number)) {
                    const mapped = mapApiLotToLotItem(payload, 0);
                    indexLotInMemory(mapped, [key, keyLower, targetSlug]);
                    return mapped;
                  }
                }
                return null;
              })
              .catch(() => null)
          );
        }

        // B) Space-separated full title search (lightweight payload vs downloading 48+ manifests)
        if (spaceQuery) {
          fastPromises.push(
            apiClient(`/api/lots/?search=${encodeURIComponent(spaceQuery)}&limit=10`, {
              silent: true,
              timeout: 3500,
              cacheTtl: CACHE_TTL_MS,
              staleWhileRevalidate: true,
            })
              .then(extractLotFromSearch)
              .catch(() => null)
          );
        }

        // C) First 2-3 words phrase search
        if (shortPhrase && shortPhrase.toLowerCase() !== spaceQuery.toLowerCase()) {
          fastPromises.push(
            apiClient(`/api/lots/?search=${encodeURIComponent(shortPhrase)}&limit=15`, {
              silent: true,
              timeout: 3500,
              cacheTtl: CACHE_TTL_MS,
              staleWhileRevalidate: true,
            })
              .then(extractLotFromSearch)
              .catch(() => null)
          );
        }

        // D) Tail phrase search
        if (tailPhrase && tailPhrase.toLowerCase() !== spaceQuery.toLowerCase() && tailPhrase.toLowerCase() !== shortPhrase.toLowerCase()) {
          fastPromises.push(
            apiClient(`/api/lots/?search=${encodeURIComponent(tailPhrase)}&limit=15`, {
              silent: true,
              timeout: 3500,
              cacheTtl: CACHE_TTL_MS,
              staleWhileRevalidate: true,
            })
              .then(extractLotFromSearch)
              .catch(() => null)
          );
        }

        const fastMatch = await resolveFirstMatch(fastPromises);
        if (fastMatch) {
          indexLotInMemory(fastMatch, [key, keyLower, targetSlug]);
          return fastMatch;
        }

        // Tier 2 Fallback: fetch & cache broader lot list only if targeted searches missed
        const fallbackList = await this.getLots({ limit: 100 });
        const fallbackMatch = fallbackList.find(matchesLot) || null;
        if (fallbackMatch) {
          indexLotInMemory(fallbackMatch, [key, keyLower, targetSlug]);
          return fallbackMatch;
        }
      } catch (err) {
        console.warn(`[catalogService] Error fetching lot ${id}:`, err);
      }

      return null;
    })().finally(() => {
      pendingLotFetches.delete(inFlightLotKey);
    });

    pendingLotFetches.set(inFlightLotKey, fetchPromise);
    return fetchPromise;
  },

  async submitLotRequest(payload: LotRequestPayload): Promise<ApiResponse> {
    const isOpenForOffers = Boolean(
      payload.open_for_offers === true ||
      (payload.open_for_offers as any) === 'true' ||
      (typeof payload.offer === 'string' && /open\s*for\s*offer/i.test(payload.offer))
    );
    const askingPrice = isOpenForOffers ? 0 : Number(payload.asking_price || payload.price || 0);
    const retailMsrp = Number(payload.total_retail || payload.msrp || 0);
    const discount = !isOpenForOffers && retailMsrp > askingPrice && retailMsrp > 0
      ? Math.round(((retailMsrp - askingPrice) / retailMsrp) * 100)
      : 0;
    const computedOffer = isOpenForOffers
      ? 'Open for Offers'
      : (payload.offer !== undefined ? payload.offer : (discount > 0 ? `${discount}% DROP` : ''));

    const resolvedLoc = payload.inventory_city && payload.inventory_country
      ? `${payload.inventory_city}, ${payload.inventory_country}`
      : (payload.inventory_city || payload.inventory_country || payload.location || payload.inventory_location || '');

    const enrichedPayload = {
      ...payload,
      title: payload.lot_title,
      price: askingPrice,
      liquidation_price: askingPrice,
      liquidating_price: askingPrice,
      asking_price: askingPrice,
      ask_price_surplus_payout: askingPrice,
      msrp: retailMsrp,
      total_retail: retailMsrp,
      total_est_retail_value_msrp: retailMsrp,
      open_for_offers: isOpenForOffers,
      total_units: payload.total_units,
      total_units_quantity: payload.total_units,
      inventory_country: payload.inventory_country || payload.country || '',
      inventory_city: payload.inventory_city || payload.city || '',
      country: payload.inventory_country || payload.country || '',
      city: payload.inventory_city || payload.city || '',
      inventory_location: resolvedLoc,
      location: resolvedLoc,
      offer: computedOffer,
      currency: payload.currency || 'USD',
    };

    const res = await apiClient('/api/submit-lot-request/', {
      method: 'POST',
      body: JSON.stringify(enrichedPayload),
    });
    if (res.success) {
      this.clearLotCache();
    }
    return res;
  },

  async getUserProductSubmissions(email?: string, vendorId?: string): Promise<ApiResponse> {
    try {
      const params = new URLSearchParams();
      if (email) params.append('email', email);
      if (vendorId) params.append('vendor_id', vendorId);
      const query = params.toString() ? `?${params.toString()}` : '';
      return await apiClient(`/api/submit-product-request/${query}`, { method: 'GET' });
    } catch (err: any) {
      return { success: false, data: [] };
    }
  },

  async getUserLotSubmissions(email?: string, vendorId?: string): Promise<ApiResponse> {
    try {
      const params = new URLSearchParams();
      if (email) params.append('email', email);
      if (vendorId) params.append('vendor_id', vendorId);
      const query = params.toString() ? `?${params.toString()}` : '';
      return await apiClient(`/api/submit-lot-request/${query}`, { method: 'GET' });
    } catch (err: any) {
      return { success: false, data: [] };
    }
  },

  /**
   * Returns active product categories for a collection (from cached /api/products/ metadata
   * or a lightweight /api/categories/ fallback).
   */
  async getProductCategories(collection?: string): Promise<ProductCategoryOption[]> {
    const colKey = (collection || 'all').toLowerCase();
    const cached = productCategoriesCache.get(colKey);
    if (cached && cached.data.length > 0 && (Date.now() - cached.timestamp < CACHE_TTL_MS)) {
      return cached.data;
    }

    try {
      const isNewArrivals = ['new_arrivals', 'new-arrivals', 'new_arrival', 'new'].includes(colKey);
      const q = !isNewArrivals && colKey !== 'all'
        ? `?collection=${encodeURIComponent(colKey)}&limit=1`
        : '?limit=1';
      const prodRes = await apiClient(`/api/products/${q}`, {
        silent: true,
        cacheTtl: CACHE_TTL_MS,
        staleWhileRevalidate: true,
      });
      if (prodRes.success && prodRes.data && Array.isArray(prodRes.data.available_categories) && prodRes.data.available_categories.length > 0) {
        const list: ProductCategoryOption[] = prodRes.data.available_categories
          .filter((c: any) => c && c.name)
          .map((c: any) => ({
            id: c.id,
            name: String(c.name).trim(),
            slug: String(c.slug || c.name).trim(),
            count: typeof c.count === 'number' ? c.count : undefined,
          }));
        productCategoriesCache.set(colKey, { data: list, timestamp: Date.now() });
        return list;
      }

      const catRes = await apiClient('/api/categories/', {
        silent: true,
        cacheTtl: CACHE_TTL_MS * 5,
        staleWhileRevalidate: true,
      });
      if (catRes.success && catRes.data) {
        const rawCats = Array.isArray(catRes.data)
          ? catRes.data
          : (catRes.data.categories || catRes.data.results || catRes.data.data || []);
        const list: ProductCategoryOption[] = rawCats
          .filter((c: any) => c && c.name)
          .map((c: any) => ({
            id: c.id,
            name: String(c.name).trim(),
            slug: String(c.slug || c.name).trim(),
          }));
        if (list.length > 0) {
          productCategoriesCache.set(colKey, { data: list, timestamp: Date.now() });
        }
        return list;
      }
    } catch {
      // Non-fatal fallback
    }
    return cached?.data || [];
  },

  clearProductCache(): void {
    allProductsCache = null;
    lastProductsFetchTime = 0;
    productCache.clear();
    queryProductsCache.clear();
    productCategoriesCache.clear();
    apiClient.invalidate(/products/i);
  },

  clearLotCache(): void {
    allLotsCache = null;
    lastLotsFetchTime = 0;
    lotCache.clear();
    apiClient.invalidate(/lots/i);
  },

  clearAllCache(): void {
    this.clearProductCache();
    this.clearLotCache();
    apiClient.clearCache();
  },
};



