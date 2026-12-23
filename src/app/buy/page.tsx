import BuyCatalogWidget from "../../widgets/BuyCatalogWidget";
import { Metadata } from 'next';
import { getPageMetadata } from '../../services/pageSeoService';
import { BreadcrumbJsonLd } from '../../components/StructuredData';
import { fetchApiCategoriesServer } from '../../lib/categoriesServer';
import { fetchWithFailover } from '../../lib/loadBalancer';
import {
  catalogService,
  mapApiProductToProductItem,
  mapApiLotToLotItem,
  ProductItem,
  LotItem,
} from '../../services/catalogService';

export const revalidate = 120;

const fallbackMetadata: Metadata = {
  title: "Buy Surplus Inventory & Wholesale Lots",
  description: "Source verified surplus, overstock, and wholesale liquidation inventory globally across all product categories.",
  alternates: {
    canonical: "https://www.surplusmarket.com/buy",
  },
  openGraph: {
    title: "Buy Surplus Inventory & Wholesale Lots",
    description: "Source verified surplus, overstock, and wholesale liquidation inventory globally across all product categories.",
    url: "https://www.surplusmarket.com/buy",
    siteName: "Surplus Market",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Buy Surplus Inventory & Wholesale Lots",
    description: "Source verified surplus, overstock, and wholesale liquidation inventory globally across all product categories.",
  },
};

export async function generateMetadata(): Promise<Metadata> {
  return getPageMetadata('buy', fallbackMetadata);
}

async function getInitialBuyCatalog(): Promise<{
  initialProducts: ProductItem[];
  initialLots: LotItem[];
}> {
  try {
    const [prodRes, lotRes] = await Promise.allSettled([
      fetchWithFailover('/api/products/?limit=48', {
        next: { revalidate: 120 },
        timeoutMs: 3500,
        maxRetries: 0,
      }),
      // /api/lots/ takes ~11-14s for large limits on the backend; fetch a fast initial batch
      // for instant SSR rendering and hydrate the full lot list on the client.
      fetchWithFailover('/api/lots/?limit=5', {
        next: { revalidate: 120 },
        timeoutMs: 6000,
        maxRetries: 0,
      }),
    ]);

    let initialProducts: ProductItem[] = [];
    if (prodRes.status === 'fulfilled' && prodRes.value.response.ok) {
      const json = await prodRes.value.response.json();
      const raw = Array.isArray(json) ? json : json?.products || json?.results || json?.data || [];
      initialProducts = raw
        .filter((item: any) => item.type !== 'lot' && !item.is_lot)
        .map(mapApiProductToProductItem);
      catalogService.primeProductsBatch(initialProducts);
    }

    let initialLots: LotItem[] = [];
    if (lotRes.status === 'fulfilled' && lotRes.value.response.ok) {
      const json = await lotRes.value.response.json();
      const raw = Array.isArray(json) ? json : json?.lots || json?.results || json?.data || [];
      initialLots = raw.map(mapApiLotToLotItem);
      catalogService.primeLotsBatch(initialLots);
    }

    return { initialProducts, initialLots };
  } catch {
    return { initialProducts: [], initialLots: [] };
  }
}

export default async function BuyPage() {
  const [initialCategories, { initialProducts, initialLots }] = await Promise.all([
    fetchApiCategoriesServer(120),
    getInitialBuyCatalog(),
  ]);

  return (
    <main className="buy-page flex min-h-screen flex-col items-center w-full bg-[#f8faf9]">
      <BreadcrumbJsonLd
        items={[
          { name: 'Home', url: '/' },
          { name: 'Buy', url: '/buy' },
        ]}
      />
      <BuyCatalogWidget
        initialCategories={initialCategories}
        initialProducts={initialProducts}
        initialLots={initialLots}
      />
    </main>
  );
}

