import type { AiSearchResultItem } from './aiSearchEngine';

export const RECENT_QUERIES_STORAGE_KEY = 'surplus_recent_searches';
export const RECENT_CARDS_STORAGE_KEY = 'surplus_browse_recent_cards_v2';
const LEGACY_CARDS_STORAGE_KEY = 'surplus_browse_search_history_v1';
export const SEARCH_HISTORY_UPDATED_EVENT = 'surplus:search-history-updated';

const MAX_RECENT_QUERIES = 10;
const MAX_RECENT_CARDS = 16;

export interface RecentHistoryCardItem {
  id: string;
  sku?: string;
  title: string;
  image: string;
  category: string;
  subCategory?: string;
  condition?: string;
  price: number;
  retailPrice?: number;
  discountPercent?: number;
  moq?: number;
  estQty?: number;
  totalUnits?: number;
  pallets?: number;
  pallet_count?: number;
  location?: string;
  country?: string;
  inventory_country?: string;
  inventory_location?: string;
  sourceCurrency?: string;
  sourcePrice?: number;
  sourceOriginalPrice?: number;
  sourceMsrp?: number;
  offer?: string;
  isCertified?: boolean;
  isLot: boolean;
  open_for_offers?: boolean;
  openForOffers?: boolean;
  sale_method?: string;
  saleMethod?: string;
  seo?: { url?: string; slug?: string };
  searchedQuery: string;
  timestamp: number;
}

function emitHistoryUpdated(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(SEARCH_HISTORY_UPDATED_EVENT));
  }
}

function itemIdentityKey(id: string | number, isLot: boolean): string {
  return `${isLot ? 'lot' : 'product'}:${String(id).trim().toLowerCase()}`;
}

export function toRecentHistoryCardItem(
  item: AiSearchResultItem,
  searchedQuery: string
): RecentHistoryCardItem {
  const isLot = Boolean(
    item.isLot ||
      item.condition === 'Liquidation Lot' ||
      item.subCategory === 'Wholesale Lots'
  );

  return {
    id: String(item.id || item.sku || item.title),
    sku: item.sku,
    title: item.title,
    image: item.image || '',
    category: item.category || (isLot ? 'Surplus Lot' : 'Surplus'),
    subCategory: item.subCategory,
    condition: item.condition,
    price: Number(item.price || 0),
    retailPrice: Number(item.retailPrice || 0),
    discountPercent: Number(item.discountPercent || 0),
    moq: Number(item.moq ?? 0),
    estQty: Number(item.estQty ?? item.totalUnits ?? 0),
    totalUnits: Number(item.totalUnits ?? item.estQty ?? 0),
    pallets: Number(item.pallets ?? item.pallet_count ?? 0),
    pallet_count: Number(item.pallet_count ?? item.pallets ?? 0),
    location: item.location,
    country: item.country || item.inventory_country,
    inventory_country: item.inventory_country || item.country,
    inventory_location: item.inventory_location || item.location,
    sourceCurrency: item.sourceCurrency,
    sourcePrice: item.sourcePrice,
    sourceOriginalPrice: item.sourceOriginalPrice,
    sourceMsrp: item.sourceMsrp,
    offer: item.offer,
    isCertified: item.isCertified,
    isLot,
    open_for_offers: item.open_for_offers,
    openForOffers: item.openForOffers,
    sale_method: item.sale_method,
    saleMethod: item.saleMethod,
    seo: (item as any).seo,
    searchedQuery: searchedQuery.trim(),
    timestamp: Date.now(),
  };
}

export function getRecentSearchQueries(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(RECENT_QUERIES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((x): x is string => typeof x === 'string' && x.trim().length > 0);
  } catch {
    return [];
  }
}

export function saveRecentSearchQuery(term: string): string[] {
  const trimmed = term.trim();
  if (!trimmed || typeof window === 'undefined') return getRecentSearchQueries();
  const current = getRecentSearchQueries();
  const updated = [
    trimmed,
    ...current.filter((t) => t.toLowerCase() !== trimmed.toLowerCase()),
  ].slice(0, MAX_RECENT_QUERIES);
  try {
    localStorage.setItem(RECENT_QUERIES_STORAGE_KEY, JSON.stringify(updated));
    emitHistoryUpdated();
  } catch {
    // Ignore storage quota errors
  }
  return updated;
}

export function removeRecentSearchQuery(term: string): string[] {
  if (typeof window === 'undefined') return [];
  const updated = getRecentSearchQueries().filter((t) => t !== term);
  try {
    localStorage.setItem(RECENT_QUERIES_STORAGE_KEY, JSON.stringify(updated));
    emitHistoryUpdated();
  } catch {
    // Ignore
  }
  return updated;
}

export function clearRecentSearchQueries(): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(RECENT_QUERIES_STORAGE_KEY);
    emitHistoryUpdated();
  } catch {
    // Ignore
  }
}

export function getRecentHistoryCards(): RecentHistoryCardItem[] {
  if (typeof window === 'undefined') return [];
  try {
    localStorage.removeItem(LEGACY_CARDS_STORAGE_KEY);
    const raw = localStorage.getItem(RECENT_CARDS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item) => item && item.id && item.title)
      .sort((a, b) => Number(b.timestamp || 0) - Number(a.timestamp || 0));
  } catch {
    return [];
  }
}

function writeRecentHistoryCards(items: RecentHistoryCardItem[]): RecentHistoryCardItem[] {
  const deduped: RecentHistoryCardItem[] = [];
  const seen = new Set<string>();
  for (const item of items) {
    const key = itemIdentityKey(item.id, item.isLot);
    if (seen.has(key)) continue;
    seen.add(key);
    deduped.push(item);
    if (deduped.length >= MAX_RECENT_CARDS) break;
  }

  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(RECENT_CARDS_STORAGE_KEY, JSON.stringify(deduped));
      emitHistoryUpdated();
    } catch {
      // Ignore storage quota errors
    }
  }
  return deduped;
}

/**
 * Records top matching lot & product cards from a completed search so they appear
 * in the user's recent search history on /browse.
 * Picks a balanced mix when both lots and products are present in the search results.
 */
export function recordSearchedResultCards(
  query: string,
  results: AiSearchResultItem[],
  maxPerSearch: number = 4
): RecentHistoryCardItem[] {
  const trimmed = query.trim();
  if (!trimmed || !Array.isArray(results) || results.length === 0 || typeof window === 'undefined') {
    return getRecentHistoryCards();
  }

  const lots = results.filter(
    (item) => Boolean(item.isLot || item.condition === 'Liquidation Lot' || item.subCategory === 'Wholesale Lots')
  );
  const products = results.filter(
    (item) => !Boolean(item.isLot || item.condition === 'Liquidation Lot' || item.subCategory === 'Wholesale Lots')
  );

  // Select a balanced mix of lots and products when both exist
  const selected: AiSearchResultItem[] = [];
  if (lots.length > 0 && products.length > 0) {
    const half = Math.max(1, Math.floor(maxPerSearch / 2));
    selected.push(...lots.slice(0, half), ...products.slice(0, maxPerSearch - Math.min(half, lots.length)));
    if (selected.length < maxPerSearch) {
      const remaining = [...lots.slice(half), ...products.slice(maxPerSearch - half)];
      selected.push(...remaining.slice(0, maxPerSearch - selected.length));
    }
  } else {
    selected.push(...results.slice(0, maxPerSearch));
  }

  const baseTs = Date.now();
  const newCards = selected.map((item, idx) => ({
    ...toRecentHistoryCardItem(item, trimmed),
    timestamp: baseTs - idx, // Preserve top-ranked ordering
  }));

  const existing = getRecentHistoryCards();
  return writeRecentHistoryCards([...newCards, ...existing]);
}

/**
 * Promotes a clicked/selected lot or product card to the top of recent search history.
 */
export function recordClickedSearchCard(
  item: AiSearchResultItem,
  query: string
): RecentHistoryCardItem[] {
  if (!item || typeof window === 'undefined') return getRecentHistoryCards();
  const card = toRecentHistoryCardItem(item, query || item.title);
  const existing = getRecentHistoryCards();
  return writeRecentHistoryCards([card, ...existing]);
}

export function removeRecentHistoryCard(id: string | number, isLot: boolean): RecentHistoryCardItem[] {
  const targetKey = itemIdentityKey(id, isLot);
  const updated = getRecentHistoryCards().filter(
    (item) => itemIdentityKey(item.id, item.isLot) !== targetKey
  );
  return writeRecentHistoryCards(updated);
}

export function clearRecentHistoryCards(): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(RECENT_CARDS_STORAGE_KEY);
    emitHistoryUpdated();
  } catch {
    // Ignore
  }
}
