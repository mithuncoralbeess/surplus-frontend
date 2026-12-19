import React, { Suspense } from 'react';
import { Metadata } from 'next';
import CommonBanner from '../../../widgets/CommonBanner';
import BuyFeaturedLots from '../../../widgets/BuyFeaturedLots';
import { BreadcrumbJsonLd } from '../../../components/StructuredData';
import { fetchWithFailover } from '../../../lib/loadBalancer';
import { fetchApiCategoriesServer } from '../../../lib/categoriesServer';
import { catalogService, mapApiProductToProductItem, ProductItem } from '../../../services/catalogService';

export const revalidate = 120;

export const metadata: Metadata = {
  title: 'Surplus Products & Liquidation Inventory',
  description: 'Browse verified surplus products, industrial machinery, consumer electronics, and liquidation inventory directly from enterprise sellers at wholesale prices.',
  alternates: {
    canonical: 'https://www.surplusmarket.com/buy/product',
  },
  openGraph: {
    title: 'Surplus Products & Liquidation Inventory',
    description: 'Browse verified surplus products, industrial machinery, consumer electronics, and liquidation inventory directly from enterprise sellers at wholesale prices.',
    url: 'https://www.surplusmarket.com/buy/product',
    siteName: 'Surplus Market',
    locale: 'en_US',
    type: 'website',
  },
};

async function getInitialProducts(): Promise<ProductItem[]> {
  try {
    const { response } = await fetchWithFailover('/api/products/?limit=24', {
      next: { revalidate: 120 },
      timeoutMs: 1500,
      maxRetries: 0,
    });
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

function ProductsGridFallback() {
  return (
    <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-7xl py-10">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {Array.from({ length: 8 }).map((_, idx) => (
          <div key={idx} className="bg-white border border-gray-100 rounded-2xl overflow-hidden shadow-xs animate-pulse">
            <div className="aspect-[3/2] bg-gray-200" />
            <div className="p-4 space-y-3">
              <div className="h-3 bg-gray-200 rounded w-20" />
              <div className="h-4 bg-gray-200 rounded w-3/4" />
              <div className="h-6 bg-gray-200 rounded w-1/3" />
              <div className="grid grid-cols-2 gap-2 pt-2">
                <div className="h-9 bg-gray-200 rounded-xl" />
                <div className="h-9 bg-gray-200 rounded-xl" />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default async function BuyProductPage() {
  const [initialProducts, initialCategories] = await Promise.all([
    getInitialProducts(),
    fetchApiCategoriesServer(120),
  ]);

  return (
    <main className="min-h-screen bg-[#f8fafc] flex flex-col w-full">
      <BreadcrumbJsonLd
        items={[
          { name: 'Home', url: '/' },
          { name: 'Buy', url: '/browse' },
          { name: 'Surplus Products', url: '/buy/product' },
        ]}
      />

      <CommonBanner
        title="Surplus Products & Liquidation Inventory"
        subtitle="Source verified single items, industrial equipment, tools, and overstock products directly from certified liquidators."
        breadcrumbs={[
          { label: 'Home', href: '/' },
          { label: 'Buy', href: '/browse' },
          { label: 'Surplus Products' },
        ]}
      />

      <Suspense fallback={<ProductsGridFallback />}>
        <BuyFeaturedLots
          defaultMode="product"
          initialProducts={initialProducts}
          initialCategories={initialCategories}
        />
      </Suspense>
    </main>
  );
}
