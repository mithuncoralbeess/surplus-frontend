import React, { cache } from 'react';
import { Metadata } from 'next';
import { notFound, permanentRedirect } from 'next/navigation';
import ProductDetailWidget from '../../../../../widgets/ProductDetailWidget';
import { catalogService } from '../../../../../services/catalogService';

export const revalidate = 300;

const getProductCached = cache(async (productId: string, categoryId: string) => {
  return catalogService.getProductById(productId, categoryId);
});

interface PageProps {
  params: Promise<{
    category: string;
    product: string;
  }>;
}

export async function generateMetadata(props: PageProps): Promise<Metadata> {
  const { category, product } = await props.params;
  const productIdentifier = decodeURIComponent(product || '');
  const categoryIdentifier = decodeURIComponent(category || '');

  const decodedProduct = productIdentifier.replace(/-/g, ' ');
  const readableTitle = decodedProduct.replace(/\b\w/g, (c) => c.toUpperCase());
  const decodedCategory = categoryIdentifier.replace(/-/g, ' ');
  const readableCategory = decodedCategory.replace(/\b\w/g, (c) => c.toUpperCase());

  const fallbackCanonical = `https://www.surplusmarket.com/buy/product/${categoryIdentifier}/${productIdentifier}`;

  const fallbackMetadata: Metadata = {
    title: `${readableTitle} | ${readableCategory} Wholesale on Surplus Market`,
    description: `Source ${readableTitle} in ${readableCategory} at liquidation wholesale prices. Buyer protection, itemized manifest inspection, and direct dispatch.`,
    alternates: {
      canonical: fallbackCanonical,
    },
    openGraph: {
      title: `${readableTitle} | ${readableCategory} Wholesale on Surplus Market`,
      description: `Source ${readableTitle} in ${readableCategory} at liquidation wholesale prices.`,
      url: fallbackCanonical,
      siteName: 'Surplus Market',
      type: 'website',
    },
    twitter: {
      card: 'summary_large_image',
      title: `${readableTitle} | ${readableCategory} Wholesale on Surplus Market`,
      description: `Source ${readableTitle} in ${readableCategory} at liquidation wholesale prices.`,
    },
  };

  try {
    const fetchedProduct = await getProductCached(productIdentifier, categoryIdentifier);
    if (fetchedProduct) {
      const seo = fetchedProduct.seo;
      const prodTitle = seo?.h1 || seo?.product_title || fetchedProduct.title || readableTitle;
      const prodCat = fetchedProduct.category || readableCategory;
      const metaTitle = seo?.meta_title || `${prodTitle} | ${prodCat} Wholesale on Surplus Market`;
      const metaDescription = seo?.meta_description || seo?.short_description || (
        fetchedProduct.description 
          ? fetchedProduct.description.slice(0, 160) 
          : `Source ${prodTitle} in ${prodCat} at liquidation wholesale prices. Buyer protection, itemized manifest inspection, and direct dispatch.`
      );
      const canonicalPath = seo?.url
        ? (seo.url.startsWith('http') ? seo.url : `https://www.surplusmarket.com${seo.url.startsWith('/') ? seo.url : `/${seo.url}`}`)
        : fallbackCanonical;

      return {
        title: metaTitle,
        description: metaDescription,
        alternates: {
          canonical: canonicalPath,
        },
        openGraph: {
          title: metaTitle,
          description: metaDescription,
          url: canonicalPath,
          siteName: 'Surplus Market',
          type: 'website',
          images: fetchedProduct.image ? [{ url: fetchedProduct.image }] : [],
        },
        twitter: {
          card: 'summary_large_image',
          title: metaTitle,
          description: metaDescription,
          images: fetchedProduct.image ? [fetchedProduct.image] : [],
        },
      };
    }
  } catch (e) {
    // Silently fall back to standard metadata
  }

  return fallbackMetadata;
}

export default async function ProductDetailPage(props: PageProps) {
  const { category, product } = await props.params;
  const productIdentifier = decodeURIComponent(product || '');
  const categoryIdentifier = decodeURIComponent(category || '');

  // Server-side fetch (deduplicated with generateMetadata via React.cache)
  const initialProduct = await getProductCached(productIdentifier, categoryIdentifier);

  // Permanently unavailable or invalid products return HTTP 404 (eliminates Soft 404s)
  if (!initialProduct) {
    notFound();
  }

  // Canonical URL Enforcement:
  // If the user or crawler visits an old slug (e.g. before model number/brand was appended),
  // permanently 308 redirect to the exact canonical URL to avoid duplicate indexing.
  const normalizePath = (p: string) => {
    const withLeading = p.startsWith('/') ? p : `/${p}`;
    return withLeading.length > 1 ? withLeading.replace(/\/+$/, '') : withLeading;
  };

  const canonicalUrl = initialProduct.seo?.url 
    ? normalizePath(initialProduct.seo.url)
    : normalizePath(`/buy/product/${categoryIdentifier}/${productIdentifier}`);

  const currentPath = normalizePath(`/buy/product/${categoryIdentifier}/${productIdentifier}`);
  if (canonicalUrl && currentPath !== canonicalUrl) {
    permanentRedirect(canonicalUrl);
  }

  return (
    <main className="min-h-screen bg-[#fdfcf9] flex flex-col w-full">
      <ProductDetailWidget 
        productId={productIdentifier} 
        category={categoryIdentifier} 
        initialProduct={initialProduct}
      />
    </main>
  );
}
