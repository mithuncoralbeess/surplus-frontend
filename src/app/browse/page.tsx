import React, { Suspense } from 'react';
import { Metadata } from 'next';
import BrowseSearchBanner from '../../widgets/BrowseSearchBanner';
import BrowseResults from '../../widgets/BrowseResults';
import { BreadcrumbJsonLd } from '../../components/StructuredData';
import { fetchWithFailover } from '../../lib/loadBalancer';
import {
  catalogService,
  mapApiProductToProductItem,
  mapApiLotToLotItem,
  ProductItem,
  LotItem,
} from '../../services/catalogService';

export const revalidate = 120;

export const metadata: Metadata = {
  title: "Browse Surplus Inventory & Wholesale Lots",
  description: "Search and filter verified surplus inventory, wholesale lots, electronics, industrial tools, building materials, and overstock deals.",
  alternates: {
    canonical: "https://www.surplusmarket.com/browse",
  },
  openGraph: {
    title: "Browse Surplus Inventory & Wholesale Lots",
    description: "Search and filter verified surplus inventory, wholesale lots, electronics, industrial tools, building materials, and overstock deals.",
    url: "https://www.surplusmarket.com/browse",
    siteName: "Surplus Market",
    locale: "en_US",
    type: "website",
  },
};

async function getBrowseCuratedData(): Promise<{
  newArrivalProducts: ProductItem[];
  featuredProducts: ProductItem[];
  newArrivalLots: LotItem[];
  featuredLots: LotItem[];
}> {
  try {
    const [latestProdRes, featuredProdRes, latestLotRes, featuredLotRes] = await Promise.allSettled([
      fetchWithFailover('/api/products/?limit=16', {
        next: { revalidate: 120 },
        timeoutMs: 1800,
        maxRetries: 0,
      }),
      fetchWithFailover('/api/products/?collection=featured&limit=12', {
        next: { revalidate: 120 },
        timeoutMs: 1800,
        maxRetries: 0,
      }),
      fetchWithFailover('/api/lots/?limit=8', {
        next: { revalidate: 120 },
        timeoutMs: 1800,
        maxRetries: 0,
      }),
      fetchWithFailover('/api/lots/?collection=featured&limit=8', {
        next: { revalidate: 120 },
        timeoutMs: 1800,
        maxRetries: 0,
      }),
    ]);

    const parseProducts = async (res: PromiseSettledResult<{ response: Response }>): Promise<ProductItem[]> => {
      if (res.status !== 'fulfilled' || !res.value.response.ok) return [];
      const json = await res.value.response.json();
      const raw = Array.isArray(json) ? json : json?.products || json?.results || json?.data || [];
      return raw
        .filter((item: any) => item.type !== 'lot' && !item.is_lot)
        .map(mapApiProductToProductItem);
    };

    const parseLots = async (res: PromiseSettledResult<{ response: Response }>): Promise<LotItem[]> => {
      if (res.status !== 'fulfilled' || !res.value.response.ok) return [];
      const json = await res.value.response.json();
      const raw = Array.isArray(json) ? json : json?.lots || json?.results || json?.data || [];
      return raw.map(mapApiLotToLotItem);
    };

    const [latestProds, featProdsRaw, latestLotsRaw, featLotsRaw] = await Promise.all([
      parseProducts(latestProdRes),
      parseProducts(featuredProdRes),
      parseLots(latestLotRes),
      parseLots(featuredLotRes),
    ]);

    const newArrivalProducts = [...latestProds]
      .sort((a, b) => {
        const tA = a.dateApproved ? new Date(a.dateApproved).getTime() : (a.createdAt ? new Date(a.createdAt).getTime() : 0);
        const tB = b.dateApproved ? new Date(b.dateApproved).getTime() : (b.createdAt ? new Date(b.createdAt).getTime() : 0);
        return (isNaN(tB) ? 0 : tB) - (isNaN(tA) ? 0 : tA);
      })
      .slice(0, 8);

    const explicitFeaturedProds = featProdsRaw.filter((p) => p.isFeatured);
    const featuredProducts = (explicitFeaturedProds.length > 0 ? explicitFeaturedProds : (featProdsRaw.length > 0 ? featProdsRaw : latestProds)).slice(0, 8);

    const newArrivalLots = [...latestLotsRaw]
      .sort((a, b) => {
        const dA = a.created_at ? new Date(a.created_at).getTime() : 0;
        const dB = b.created_at ? new Date(b.created_at).getTime() : 0;
        if (dB !== dA) return dB - dA;
        return Number(b.id || 0) - Number(a.id || 0);
      })
      .slice(0, 4);

    const explicitFeaturedLots = featLotsRaw.filter((l) => l.isFeatured || l.is_featured);
    const featuredLots = (explicitFeaturedLots.length > 0 ? explicitFeaturedLots : (featLotsRaw.length > 0 ? featLotsRaw : latestLotsRaw)).slice(0, 4);

    catalogService.primeProductsBatch([...newArrivalProducts, ...featuredProducts]);
    catalogService.primeLotsBatch([...newArrivalLots, ...featuredLots]);

    return {
      newArrivalProducts,
      featuredProducts,
      newArrivalLots,
      featuredLots,
    };
  } catch {
    return {
      newArrivalProducts: [],
      featuredProducts: [],
      newArrivalLots: [],
      featuredLots: [],
    };
  }
}

export default async function BrowsePage() {
  const {
    newArrivalProducts,
    featuredProducts,
    newArrivalLots,
    featuredLots,
  } = await getBrowseCuratedData();

  return (
    <div className="w-full flex flex-col min-h-screen bg-[#f8faf9]">
      <BreadcrumbJsonLd
        items={[
          { name: 'Home', url: '/' },
          { name: 'Browse Deals & Lots', url: '/browse' },
        ]}
      />
      <Suspense fallback={<div className="p-8 text-center w-full">Loading Search Banner...</div>}>
        <BrowseSearchBanner />
      </Suspense>

      <Suspense fallback={<div className="p-8 text-center w-full">Loading Results...</div>}>
        <BrowseResults
          initialNewArrivalProducts={newArrivalProducts}
          initialFeaturedProducts={featuredProducts}
          initialNewArrivalLots={newArrivalLots}
          initialFeaturedLots={featuredLots}
        />
      </Suspense>
    </div>
  );
}

