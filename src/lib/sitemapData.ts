import { getBlogs } from '../services/blogService';
import { getBlogAuthors } from '../services/blogAuthorService';
import { fetchApiCategoriesServer } from './categoriesServer';
import { fetchWithFailover } from './loadBalancer';
import { createAuthorUrl, createLotUrl, createProductUrl, slugify } from './slugs';

const SITEMAP_CACHE_TTL_MS = 60_000;
const SITEMAP_FETCH_TIMEOUT_MS = 20_000;
const PRODUCTS_PAGE_LIMIT = 100;
const LOTS_PAGE_LIMIT = 50;
const MAX_PAGINATION_PAGES = 200;
const PAGE_FETCH_CONCURRENCY = 4;

interface TimedCache<T> {
  data: T;
  timestamp: number;
}

let cachedSitemapCategories: TimedCache<SitemapEntry[]> | null = null;
let lastGoodSitemapCategories: SitemapEntry[] = [];
let pendingSitemapCategories: Promise<SitemapEntry[]> | null = null;

let cachedSitemapProducts: TimedCache<SitemapEntry[]> | null = null;
let lastGoodSitemapProducts: SitemapEntry[] = [];
let pendingSitemapProducts: Promise<SitemapEntry[]> | null = null;

let cachedSitemapLots: TimedCache<SitemapEntry[]> | null = null;
let lastGoodSitemapLots: SitemapEntry[] = [];
let pendingSitemapLots: Promise<SitemapEntry[]> | null = null;

function normalizeSitemapPath(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  if (!trimmed) return '';
  let pathname = trimmed;
  if (/^https?:\/\//i.test(trimmed)) {
    try {
      pathname = new URL(trimmed).pathname;
    } catch {
      return '';
    }
  }
  const withLeading = pathname.startsWith('/') ? pathname : `/${pathname}`;
  return withLeading.length > 1 ? withLeading.replace(/\/+$/, '') : withLeading;
}

function extractItemsArray(json: any, keys: string[]): any[] {
  if (!json) return [];
  if (Array.isArray(json)) return json;
  for (const key of keys) {
    if (Array.isArray(json[key])) return json[key];
  }
  if (json.data && typeof json.data === 'object') {
    if (Array.isArray(json.data)) return json.data;
    for (const key of keys) {
      if (Array.isArray(json.data[key])) return json.data[key];
    }
  }
  return [];
}

function extractTotalPages(json: any, pageSize: number, firstPageLen: number): number {
  const rawTotalPages = Number(json?.total_pages ?? json?.data?.total_pages ?? 0);
  if (rawTotalPages >= 1 && Number.isFinite(rawTotalPages)) {
    return Math.min(rawTotalPages, MAX_PAGINATION_PAGES);
  }
  const rawCount = Number(json?.count ?? json?.total ?? json?.data?.count ?? 0);
  if (rawCount > firstPageLen && pageSize > 0) {
    return Math.min(Math.ceil(rawCount / pageSize), MAX_PAGINATION_PAGES);
  }
  return 1;
}

async function fetchPaginatedEndpoint(
  basePath: string,
  pageSize: number,
  arrayKeys: string[]
): Promise<any[]> {
  const fetchPage = async (page: number): Promise<{ items: any[]; json: any }> => {
    const separator = basePath.includes('?') ? '&' : '?';
    const { response } = await fetchWithFailover(
      `${basePath}${separator}page=${page}&limit=${pageSize}`,
      {
        cache: 'no-store',
        timeoutMs: SITEMAP_FETCH_TIMEOUT_MS,
        maxRetries: 2,
      }
    );
    if (!response.ok) {
      throw new Error(`HTTP ${response.status} fetching ${basePath} page ${page}`);
    }
    const json = await response.json();
    return {
      items: extractItemsArray(json, arrayKeys),
      json,
    };
  };

  const first = await fetchPage(1);
  const allItems: any[] = [...first.items];
  const totalPages = extractTotalPages(first.json, pageSize, first.items.length);

  if (totalPages > 1) {
    for (let start = 2; start <= totalPages; start += PAGE_FETCH_CONCURRENCY) {
      const batchPages: number[] = [];
      for (let p = start; p < start + PAGE_FETCH_CONCURRENCY && p <= totalPages; p++) {
        batchPages.push(p);
      }
      const settled = await Promise.allSettled(batchPages.map((p) => fetchPage(p)));
      for (const result of settled) {
        if (result.status === 'fulfilled' && result.value.items.length > 0) {
          allItems.push(...result.value.items);
        }
      }
    }
  }

  return allItems;
}

export interface SitemapEntry {
  url: string;
  lastModified?: Date | string;
  changeFrequency?: 'always' | 'hourly' | 'daily' | 'weekly' | 'monthly' | 'yearly' | 'never';
  priority?: number;
}

/**
 * Returns the normalized canonical base URL with 'www.' guaranteed for surplusmarket.com
 */
export function getBaseUrl(): string {
  let url = (process.env.NEXT_PUBLIC_SITE_URL || 'https://www.surplusmarket.com').trim().replace(/\/$/, '');
  if (url.includes('dev.surplusmarket.com')) {
    return 'https://dev.surplusmarket.com';
  }
  if (url === 'https://surplusmarket.com' || url === 'http://surplusmarket.com') {
    url = 'https://www.surplusmarket.com';
  } else if (url.includes('surplusmarket.com') && !url.includes('www.') && !url.includes('dev.')) {
    url = url.replace('surplusmarket.com', 'www.surplusmarket.com');
  }
  return url;
}

/**
 * Returns all static marketing, legal, calculator, category, and regional landing pages.
 */
export async function getStaticRoutes(baseUrl: string = getBaseUrl()): Promise<SitemapEntry[]> {
  const routes: SitemapEntry[] = [
    {
      url: `${baseUrl}`,
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 1.0,
    },
    {
      url: `${baseUrl}/browse`,
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 0.9,
    },
    {
      url: `${baseUrl}/sell`,
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 0.9,
    },
    {
      url: `${baseUrl}/buy`,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 0.8,
    },
    {
      url: `${baseUrl}/categories`,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 0.8,
    },
    {
      url: `${baseUrl}/about-us`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.8,
    },
    {
      url: `${baseUrl}/contact`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.8,
    },
    {
      url: `${baseUrl}/faq`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.7,
    },
    {
      url: `${baseUrl}/partnership`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.7,
    },
    {
      url: `${baseUrl}/calculator`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.7,
    },
    {
      url: `${baseUrl}/inventory-calculator`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.7,
    },
    {
      url: `${baseUrl}/checklist-comparison`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.7,
    },
    {
      url: `${baseUrl}/webinars`,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 0.7,
    },
    {
      url: `${baseUrl}/assistance`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.7,
    },
    {
      url: `${baseUrl}/sustainability`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.7,
    },
    // Regional landing pages
    {
      url: `${baseUrl}/uae`,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 0.8,
    },
    {
      url: `${baseUrl}/saudi`,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 0.8,
    },
    {
      url: `${baseUrl}/saudi-arabia`,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 0.8,
    },
    {
      url: `${baseUrl}/qatar`,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 0.8,
    },
    {
      url: `${baseUrl}/india`,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 0.8,
    },
    // Sustainability data articles
    {
      url: `${baseUrl}/user-guide/track-surplus-trends`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.6,
    },
    {
      url: `${baseUrl}/sustainability-data/gcc-business-sourcing-surplus-locally`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.6,
    },
    {
      url: `${baseUrl}/sustainability-data/hidden-economy-surplus-strategic-asset`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.6,
    },
    {
      url: `${baseUrl}/sustainability-data/how-surplus-market-reduces-waste-carbon-footprint`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.6,
    },
    {
      url: `${baseUrl}/sustainability-data/textile-waste-fashion-industry-92-million-tons`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.6,
    },
    // Policy & Legal documents
    {
      url: `${baseUrl}/terms`,
      lastModified: new Date(),
      changeFrequency: 'yearly',
      priority: 0.5,
    },
    {
      url: `${baseUrl}/privacy`,
      lastModified: new Date(),
      changeFrequency: 'yearly',
      priority: 0.5,
    },
    {
      url: `${baseUrl}/returns`,
      lastModified: new Date(),
      changeFrequency: 'yearly',
      priority: 0.5,
    },
    {
      url: `${baseUrl}/warranty`,
      lastModified: new Date(),
      changeFrequency: 'yearly',
      priority: 0.5,
    },
  ];

  // Live API category pages (/buy/<category-slug>)
  const categoryRoutes = await getCategoryRoutes(baseUrl);
  routes.push(...categoryRoutes);

  return routes;
}

/**
 * Returns live category sitemap entries (/buy/<slug>) fetched directly from the backend API.
 * Uses a 60s in-memory cache + last-known-good fallback so category URLs are never dropped.
 */
export async function getCategoryRoutes(baseUrl: string = getBaseUrl()): Promise<SitemapEntry[]> {
  if (
    cachedSitemapCategories &&
    Date.now() - cachedSitemapCategories.timestamp < SITEMAP_CACHE_TTL_MS &&
    cachedSitemapCategories.data.length > 0
  ) {
    return cachedSitemapCategories.data.map((entry) => ({
      ...entry,
      url: entry.url.replace(/^https?:\/\/[^/]+/, baseUrl),
    }));
  }

  if (pendingSitemapCategories) {
    return pendingSitemapCategories;
  }

  const promise = (async (): Promise<SitemapEntry[]> => {
    try {
      const apiCategories = await fetchApiCategoriesServer(0, {
        timeoutMs: 10_000,
        maxRetries: 1,
      });

      const seenSlugs = new Set<string>();
      const entries: SitemapEntry[] = [];

      for (const cat of apiCategories) {
        const rawSlug = typeof cat?.slug === 'string' && cat.slug.trim()
          ? cat.slug.trim().replace(/^\/+|\/+$/g, '')
          : slugify(cat?.name);
        if (!rawSlug || rawSlug === 'product' || rawSlug === 'lot' || seenSlugs.has(rawSlug)) {
          continue;
        }
        seenSlugs.add(rawSlug);
        entries.push({
          url: `${baseUrl}/buy/${rawSlug}`,
          lastModified: new Date(),
          changeFrequency: 'weekly',
          priority: 0.8,
        });
      }

      if (entries.length > 0) {
        cachedSitemapCategories = { data: entries, timestamp: Date.now() };
        lastGoodSitemapCategories = entries;
        return entries;
      }
    } catch (error) {
      console.warn('[sitemapData] Failed to fetch dynamic categories for sitemap:', error);
    }

    if (lastGoodSitemapCategories.length > 0) {
      return lastGoodSitemapCategories.map((entry) => ({
        ...entry,
        url: entry.url.replace(/^https?:\/\/[^/]+/, baseUrl),
      }));
    }

    return [];
  })().finally(() => {
    pendingSitemapCategories = null;
  });

  pendingSitemapCategories = promise;
  return promise;
}

/**
 * Returns dynamic blog sitemap entries, always fresh from the backend API.
 */
export async function getBlogRoutes(baseUrl: string = getBaseUrl()): Promise<SitemapEntry[]> {
  const routes: SitemapEntry[] = [
    {
      url: `${baseUrl}/blog`,
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 0.9,
    },
  ];

  try {
    const blogs = await getBlogs();
    if (Array.isArray(blogs) && blogs.length > 0) {
      for (const b of blogs) {
        if (!b?.slug) continue;
        const lastMod = b.publishedAt ? new Date(b.publishedAt) : new Date();
        routes.push({
          url: `${baseUrl}/blog/${b.slug}`,
          lastModified: isNaN(lastMod.getTime()) ? new Date() : lastMod,
          changeFrequency: 'weekly',
          priority: 0.8,
        });
      }
    }

    routes.push({
      url: `${baseUrl}/blog/author`,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 0.7,
    });

    const authors = await getBlogAuthors();
    for (const author of authors) {
      const lastMod = author.latestPublishedAt ? new Date(author.latestPublishedAt) : new Date();
      routes.push({
        url: `${baseUrl}${createAuthorUrl(author.name)}`,
        lastModified: isNaN(lastMod.getTime()) ? new Date() : lastMod,
        changeFrequency: 'weekly',
        priority: 0.7,
      });
    }
  } catch (error) {
    console.warn('[sitemapData] Failed to fetch dynamic blogs for sitemap:', error);
  }

  return routes;
}

/**
 * Fetches all paginated wholesale lot entries for sitemaps with 60s caching and last-known-good failover.
 */
async function getDynamicLotEntries(baseUrl: string): Promise<SitemapEntry[]> {
  if (
    cachedSitemapLots &&
    Date.now() - cachedSitemapLots.timestamp < SITEMAP_CACHE_TTL_MS &&
    cachedSitemapLots.data.length > 0
  ) {
    return cachedSitemapLots.data.map((entry) => ({
      ...entry,
      url: entry.url.replace(/^https?:\/\/[^/]+/, baseUrl),
    }));
  }

  if (pendingSitemapLots) {
    return pendingSitemapLots;
  }

  const promise = (async (): Promise<SitemapEntry[]> => {
    try {
      const rawLots = await fetchPaginatedEndpoint('/api/lots/', LOTS_PAGE_LIMIT, [
        'lots',
        'results',
        'data',
      ]);

      const entries: SitemapEntry[] = [];
      for (const l of rawLots) {
        const lotId = l?.id ?? l?.lot_number ?? l?.lot_id;
        const lotTitle = l?.title || l?.listing_title || l?.lot_title || l?.name;
        if (!lotId && !lotTitle) continue;

        const rawDate = l?.updated_at || l?.updatedAt || l?.created_at || l?.createdAt;
        const lastMod = rawDate ? new Date(rawDate) : new Date();
        const lotPath = normalizeSitemapPath(createLotUrl(lotTitle || String(lotId), String(lotId || '')));
        if (!lotPath) continue;

        entries.push({
          url: `${baseUrl}${lotPath}`,
          lastModified: isNaN(lastMod.getTime()) ? new Date() : lastMod,
          changeFrequency: 'daily',
          priority: 0.8,
        });
      }

      if (entries.length > 0) {
        cachedSitemapLots = { data: entries, timestamp: Date.now() };
        lastGoodSitemapLots = entries;
        return entries;
      }
    } catch (error) {
      console.warn('[sitemapData] Failed to fetch dynamic lots for sitemap:', error);
    }

    if (lastGoodSitemapLots.length > 0) {
      return lastGoodSitemapLots.map((entry) => ({
        ...entry,
        url: entry.url.replace(/^https?:\/\/[^/]+/, baseUrl),
      }));
    }

    return [];
  })().finally(() => {
    pendingSitemapLots = null;
  });

  pendingSitemapLots = promise;
  return promise;
}

/**
 * Fetches all paginated product entries for sitemaps with 60s caching and last-known-good failover.
 */
async function getDynamicProductEntries(baseUrl: string): Promise<SitemapEntry[]> {
  if (
    cachedSitemapProducts &&
    Date.now() - cachedSitemapProducts.timestamp < SITEMAP_CACHE_TTL_MS &&
    cachedSitemapProducts.data.length > 0
  ) {
    return cachedSitemapProducts.data.map((entry) => ({
      ...entry,
      url: entry.url.replace(/^https?:\/\/[^/]+/, baseUrl),
    }));
  }

  if (pendingSitemapProducts) {
    return pendingSitemapProducts;
  }

  const promise = (async (): Promise<SitemapEntry[]> => {
    try {
      const rawProducts = await fetchPaginatedEndpoint('/api/products/', PRODUCTS_PAGE_LIMIT, [
        'products',
        'results',
        'data',
      ]);

      const entries: SitemapEntry[] = [];
      for (const p of rawProducts) {
        if (!p || p.type === 'lot' || p.is_lot === true || p.isLot === true) continue;
        const prodId = p.id ?? p.product_id ?? p.sku;
        const prodTitle = p.title || p.product_name || p.name || p.seo?.product_title || p.seo?.h1;
        if (!prodId && !prodTitle && !p.seo?.url) continue;

        const rawDate = p.updated_at || p.updatedAt || p.created_at || p.createdAt || p.date_approved;
        const lastMod = rawDate ? new Date(rawDate) : new Date();

        const rawCategory =
          typeof p.category === 'object' && p.category !== null
            ? p.category.slug || p.category.name || p.category.title || ''
            : String(p.category || p.category_name || '');

        const rawProductUrl = p.seo?.url || p.url;
        const productPath = rawProductUrl
          ? normalizeSitemapPath(String(rawProductUrl))
          : normalizeSitemapPath(createProductUrl(rawCategory, prodTitle || prodId, prodId));

        if (!productPath) continue;

        entries.push({
          url: `${baseUrl}${productPath}`,
          lastModified: isNaN(lastMod.getTime()) ? new Date() : lastMod,
          changeFrequency: 'daily',
          priority: 0.8,
        });
      }

      if (entries.length > 0) {
        cachedSitemapProducts = { data: entries, timestamp: Date.now() };
        lastGoodSitemapProducts = entries;
        return entries;
      }
    } catch (error) {
      console.warn('[sitemapData] Failed to fetch dynamic products for sitemap:', error);
    }

    if (lastGoodSitemapProducts.length > 0) {
      return lastGoodSitemapProducts.map((entry) => ({
        ...entry,
        url: entry.url.replace(/^https?:\/\/[^/]+/, baseUrl),
      }));
    }

    return [];
  })().finally(() => {
    pendingSitemapProducts = null;
  });

  pendingSitemapProducts = promise;
  return promise;
}

/**
 * Returns dynamic product and lot sitemap entries, always fresh from the backend API.
 */
export async function getProductRoutes(baseUrl: string = getBaseUrl()): Promise<SitemapEntry[]> {
  const routes: SitemapEntry[] = [
    {
      url: `${baseUrl}/buy/product`,
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 0.9,
    },
    {
      url: `${baseUrl}/buy/lot`,
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 0.9,
    },
  ];

  const [lotEntries, productEntries] = await Promise.all([
    getDynamicLotEntries(baseUrl),
    getDynamicProductEntries(baseUrl),
  ]);

  routes.push(...lotEntries, ...productEntries);
  return routes;
}

function escapeXml(unsafe: string): string {
  return unsafe.replace(/[<>&'"]/g, (c) => {
    switch (c) {
      case '<':
        return '&lt;';
      case '>':
        return '&gt;';
      case '&':
        return '&amp;';
      case "'":
        return '&apos;';
      case '"':
        return '&quot;';
      default:
        return c;
    }
  });
}

/**
 * Serializes an array of sitemap entries into standard XML urlset format.
 */
export function formatXmlUrlSet(routes: SitemapEntry[]): string {
  const seen = new Set<string>();
  const uniqueRoutes = routes.filter((r) => {
    if (!r.url || seen.has(r.url)) return false;
    seen.add(r.url);
    return true;
  });

  const urlsXml = uniqueRoutes
    .map((r) => {
      const lastModDate =
        r.lastModified instanceof Date
          ? r.lastModified
          : r.lastModified
          ? new Date(r.lastModified)
          : new Date();
      const lastmodIso = isNaN(lastModDate.getTime()) ? new Date().toISOString() : lastModDate.toISOString();
      const changefreq = r.changeFrequency || 'weekly';
      const priority = typeof r.priority === 'number' ? r.priority.toFixed(1) : '0.8';

      return `  <url>
    <loc>${escapeXml(r.url)}</loc>
    <lastmod>${lastmodIso}</lastmod>
    <changefreq>${changefreq}</changefreq>
    <priority>${priority}</priority>
  </url>`;
    })
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urlsXml}
</urlset>`;
}

/**
 * Serializes a list of sitemap URLs into standard XML sitemapindex format.
 */
export function formatXmlSitemapIndex(
  sitemaps: Array<{ loc: string; lastmod?: Date | string }>
): string {
  const sitemapsXml = sitemaps
    .map((s) => {
      const lastModDate =
        s.lastmod instanceof Date ? s.lastmod : s.lastmod ? new Date(s.lastmod) : new Date();
      const lastmodIso = isNaN(lastModDate.getTime()) ? new Date().toISOString() : lastModDate.toISOString();

      return `  <sitemap>
    <loc>${escapeXml(s.loc)}</loc>
    <lastmod>${lastmodIso}</lastmod>
  </sitemap>`;
    })
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${sitemapsXml}
</sitemapindex>`;
}

