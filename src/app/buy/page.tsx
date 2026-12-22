import CategoryExplorer from "../../widgets/CategoryExplorer";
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

async function getInitialFeaturedInventory(): Promise<{
  initialProducts: ProductItem[];
  initialLots: LotItem[];
}> {
  try {
    const [prodRes, lotRes] = await Promise.allSettled([
      fetchWithFailover('/api/products/?limit=8', {
        next: { revalidate: 120 },
        timeoutMs: 1500,
        maxRetries: 0,
      }),
      fetchWithFailover('/api/lots/?limit=4', {
        next: { revalidate: 120 },
        timeoutMs: 1500,
        maxRetries: 0,
      }),
    ]);

    let initialProducts: ProductItem[] = [];
    if (prodRes.status === 'fulfilled' && prodRes.value.response.ok) {
      const json = await prodRes.value.response.json();
      const raw = Array.isArray(json) ? json : json?.products || json?.results || json?.data || [];
      initialProducts = raw
        .filter((item: any) => item.type !== 'lot' && !item.is_lot)
        .map(mapApiProductToProductItem)
        .slice(0, 8);
      catalogService.primeProductsBatch(initialProducts);
    }

    let initialLots: LotItem[] = [];
    if (lotRes.status === 'fulfilled' && lotRes.value.response.ok) {
      const json = await lotRes.value.response.json();
      const raw = Array.isArray(json) ? json : json?.lots || json?.results || json?.data || [];
      initialLots = raw.map(mapApiLotToLotItem).slice(0, 4);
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
    getInitialFeaturedInventory(),
  ]);

  return (
    <main className="flex min-h-screen flex-col items-center w-full bg-[#f8faf9]">
      <BreadcrumbJsonLd
        items={[
          { name: 'Home', url: '/' },
          { name: 'Buy', url: '/buy' },
        ]}
      />
      <CategoryExplorer
        initialCategories={initialCategories}
        initialProducts={initialProducts}
        initialLots={initialLots}
      />
    </main>
  );
}

