/**
 * Universal URL slug helper for Surplus Market
 */

export function slugify(text: string | number | undefined | null): string {
  if (text === undefined || text === null) return '';
  const str = String(text);
  return str
    .toLowerCase()
    .trim()
    .replace(/[^\p{L}\p{N}\s-]/gu, '') // Keep letters and numbers in any language, removing symbols
    .replace(/[\s_-]+/g, '-') // Replace spaces and underscores with a single hyphen
    .replace(/^-+|-+$/g, ''); // Remove leading and trailing hyphens
}

export function createProductUrl(
  category: string | undefined | null,
  titleOrSku: string | number | undefined | null,
  fallbackId?: string | number | undefined | null,
  seoUrl?: string | null
): string {
  if (seoUrl && typeof seoUrl === 'string' && seoUrl.trim()) {
    const trimmed = seoUrl.trim();
    return trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
  }
  const catSlug = slugify(category) || 'products';
  let prodSlug = slugify(titleOrSku);
  if (!prodSlug && fallbackId) {
    prodSlug = slugify(fallbackId);
  }
  return `/buy/product/${catSlug}/${prodSlug || 'item'}`;
}

export function createLotUrl(
  titleOrId: string | number | undefined | null,
  fallbackId?: string | number | undefined | null
): string {
  let lotSlug = slugify(titleOrId);
  if (!lotSlug && fallbackId) {
    lotSlug = slugify(fallbackId);
  }
  return `/buy/lot/${lotSlug || 'lot'}`;
}

export function getAuthorSlug(name: string | undefined | null): string {
  return slugify(name) || 'surplus-market-team';
}

export function createAuthorUrl(name: string | undefined | null): string {
  return `/blog/author/${getAuthorSlug(name)}`;
}
