import React from 'react';
import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import CategoryDetailWidget from "../../../widgets/CategoryDetailWidget";
import { BreadcrumbJsonLd } from '../../../components/StructuredData';
import { fetchWithFailover } from '../../../lib/loadBalancer';
import { fetchApiCategoriesServer } from '../../../lib/categoriesServer';
import { catalogService, mapApiProductToProductItem, ProductItem } from '../../../services/catalogService';

export const revalidate = 300;

async function getInitialCategoryProducts(categoryTitle: string): Promise<ProductItem[]> {
  try {
    const { response } = await fetchWithFailover(
      `/api/products/?category=${encodeURIComponent(categoryTitle)}&limit=24`,
      {
        next: { revalidate: 300 },
        timeoutMs: 1500,
        maxRetries: 0,
      }
    );
    if (!response.ok) return [];
    const json = await response.json();
    const raw = Array.isArray(json) ? json : json?.products || json?.results || json?.data || [];
    const mapped = raw
      .filter((item: any) => item.type !== 'lot' && !item.is_lot)
      .map(mapApiProductToProductItem);
    catalogService.primeProductsBatch(mapped);
    return mapped;
  } catch {
    return [];
  }
}

interface PageProps {
  params: Promise<{ category: string }>;
}

export async function generateMetadata(props: PageProps): Promise<Metadata> {
  const { category } = await props.params;
  const categorySlug = decodeURIComponent(category || '');

  if (categorySlug === 'product' || categorySlug === 'lot') {
    return {};
  }

  const readableTitle = categorySlug.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
  const normalizedSlug = categorySlug.toLowerCase().trim();
  const canonicalUrl = `https://www.surplusmarket.com/buy/${categorySlug}`;

  const isApparel = normalizedSlug === 'apparel-footwear-accessories';
  const pageTitle = isApparel
    ? 'Apparel, Footwear & Accessories Wholesale | Surplus Market'
    : `${readableTitle} Surplus Inventory & Overstock | Surplus Market`;
  const ogTitle = isApparel
    ? 'Apparel, Footwear & Accessories Wholesale | Surplus Market'
    : `${readableTitle} Surplus Inventory & Overstock`;
  const pageDescription = isApparel
    ? 'Buy apparel, footwear and accessories wholesale through Surplus Market. Explore surplus clothing, footwear, bags and fashion accessories in bulk.'
    : `Browse certified surplus, overstock liquidation, and wholesale inventory in ${readableTitle}.`;

  return {
    title: pageTitle,
    description: pageDescription,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title: ogTitle,
      description: pageDescription,
      url: canonicalUrl,
      siteName: 'Surplus Market',
      type: 'website',
    },
    twitter: {
      card: 'summary_large_image',
      title: ogTitle,
      description: pageDescription,
    },
  };
}

export default async function BuyCategoryPage(props: PageProps) {
  const { category } = await props.params;
  const categorySlug = decodeURIComponent(category || '');

  if (categorySlug === 'product' || categorySlug === 'lot') {
    notFound();
  }

  const fallbackTitle = categorySlug.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
  const normalizedSlug = categorySlug.toLowerCase().trim();

  const initialCategories = await fetchApiCategoriesServer(300);
  const matchedApiCategory = initialCategories.find((cat) => {
    const slug = (cat.slug || cat.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')).toLowerCase();
    return slug === normalizedSlug || cat.name.toLowerCase() === normalizedSlug.replace(/-/g, ' ');
  });

  const readableTitle = matchedApiCategory?.name || fallbackTitle;
  const initialProducts = await getInitialCategoryProducts(readableTitle);

  return (
    <main className="flex min-h-screen flex-col items-center w-full">
      <BreadcrumbJsonLd
        items={[
          { name: 'Home', url: '/' },
          { name: 'Buy', url: '/buy' },
          { name: readableTitle, url: `/buy/${categorySlug}` },
        ]}
      />
      <CategoryDetailWidget
        categorySlug={categorySlug}
        initialProducts={initialProducts}
        initialCategories={initialCategories}
      />
    </main>
  );
}

