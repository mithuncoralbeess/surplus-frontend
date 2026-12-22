import React from 'react';
import { Metadata } from 'next';
import CategoryExplorer from '../../widgets/CategoryExplorer';
import { BreadcrumbJsonLd } from '../../components/StructuredData';
import { fetchApiCategoriesServer } from '../../lib/categoriesServer';

export const revalidate = 120;

export const metadata: Metadata = {
  title: 'All Categories & Subcategories | Surplus Market',
  description:
    'Browse all industrial surplus categories and subcategories available on Surplus Market. Explore verified products, overstock, and wholesale liquidation lots.',
  alternates: {
    canonical: 'https://www.surplusmarket.com/categories',
  },
  openGraph: {
    title: 'All Categories & Subcategories | Surplus Market',
    description:
      'Browse all industrial surplus categories and subcategories available on Surplus Market.',
    url: 'https://www.surplusmarket.com/categories',
    siteName: 'Surplus Market',
    type: 'website',
  },
};

export default async function CategoriesPage() {
  const initialCategories = await fetchApiCategoriesServer(120);

  return (
    <main className="flex min-h-screen flex-col items-center w-full bg-[#f8faf9]">
      <BreadcrumbJsonLd
        items={[
          { name: 'Home', url: '/' },
          { name: 'Buy', url: '/buy' },
          { name: 'Categories', url: '/categories' },
        ]}
      />
      <CategoryExplorer initialCategories={initialCategories} />
    </main>
  );
}
