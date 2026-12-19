import React, { Suspense } from 'react';
import { Metadata } from 'next';
import CommonBanner from '../../../widgets/CommonBanner';
import BuyFeaturedLots from '../../../widgets/BuyFeaturedLots';
import { BreadcrumbJsonLd } from '../../../components/StructuredData';
import { fetchWithFailover } from '../../../lib/loadBalancer';
import { fetchApiCategoriesServer } from '../../../lib/categoriesServer';
import { catalogService, mapApiLotToLotItem, LotItem } from '../../../services/catalogService';

export const revalidate = 120;

export const metadata: Metadata = {
  title: 'Wholesale Lots & Liquidation Pallets',
  description: 'Source manifested bulk pallets, truckload inventory, and wholesale liquidation lots directly from tier-1 liquidators and distributors at liquidation prices.',
  alternates: {
    canonical: 'https://www.surplusmarket.com/buy/lot',
  },
  openGraph: {
    title: 'Wholesale Lots & Liquidation Pallets',
    description: 'Source manifested bulk pallets, truckload inventory, and wholesale liquidation lots directly from tier-1 liquidators and distributors at liquidation prices.',
    url: 'https://www.surplusmarket.com/buy/lot',
    siteName: 'Surplus Market',
    locale: 'en_US',
    type: 'website',
  },
};

async function getInitialLots(): Promise<LotItem[]> {
  try {
    const { response } = await fetchWithFailover('/api/lots/?limit=18', {
      next: { revalidate: 120 },
      timeoutMs: 1500,
      maxRetries: 0,
    });
    if (!response.ok) return [];
    const json = await response.json();
    const raw = Array.isArray(json) ? json : json?.lots || json?.results || json?.data || [];
    const mapped = raw.map(mapApiLotToLotItem);
    catalogService.primeLotsBatch(mapped);
    return mapped;
  } catch {
    return [];
  }
}

function LotsGridFallback() {
  return (
    <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-7xl py-10">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
        {Array.from({ length: 6 }).map((_, idx) => (
          <div key={idx} className="bg-white border border-gray-100 rounded-2xl overflow-hidden shadow-xs animate-pulse">
            <div className="aspect-[3/2] bg-gray-200" />
            <div className="p-4 space-y-3">
              <div className="h-3 bg-gray-200 rounded w-24" />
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

export default async function BuyLotPage() {
  const [initialLots, initialCategories] = await Promise.all([
    getInitialLots(),
    fetchApiCategoriesServer(120),
  ]);

  return (
    <main className="min-h-screen bg-[#f8fafc] flex flex-col w-full">
      <BreadcrumbJsonLd
        items={[
          { name: 'Home', url: '/' },
          { name: 'Buy', url: '/browse' },
          { name: 'Wholesale Lots', url: '/buy/lot' },
        ]}
      />

      <CommonBanner
        title="Wholesale Lots & Liquidation Pallets"
        subtitle="Source manifested bulk pallets, multi-pallet batches, and container load manifests pre-inspected and ready for fast freight dispatch."
        breadcrumbs={[
          { label: 'Home', href: '/' },
          { label: 'Buy', href: '/browse' },
          { label: 'Wholesale Lots' },
        ]}
      />

      <Suspense fallback={<LotsGridFallback />}>
        <BuyFeaturedLots
          defaultMode="lot"
          initialLots={initialLots}
          initialCategories={initialCategories}
        />
      </Suspense>
    </main>
  );
}
