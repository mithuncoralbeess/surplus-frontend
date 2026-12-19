import React from 'react';
import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import CommonBanner from "../../../widgets/CommonBanner";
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
  const canonicalUrl = `https://www.surplusmarket.com/buy/${categorySlug}`;
  
  return {
    title: `${readableTitle} Surplus Inventory & Overstock | Surplus Market`,
    description: `Browse certified surplus, overstock liquidation, and wholesale inventory in ${readableTitle}.`,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title: `${readableTitle} Surplus Inventory & Overstock`,
      description: `Browse certified surplus, overstock liquidation, and wholesale inventory in ${readableTitle}.`,
      url: canonicalUrl,
      siteName: 'Surplus Market',
      type: 'website',
    },
    twitter: {
      card: 'summary_large_image',
      title: `${readableTitle} Surplus Inventory & Overstock`,
      description: `Browse certified surplus, overstock liquidation, and wholesale inventory in ${readableTitle}.`,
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
      <CommonBanner 
        title={readableTitle}
        subtitle={`Source verified surplus and liquidation inventory in ${readableTitle}.`}
        breadcrumbs={[
          { label: 'Home', href: '/' },
          { label: 'Buy', href: '/buy' },
          { label: readableTitle }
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

