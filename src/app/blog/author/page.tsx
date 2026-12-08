import React from 'react';
import type { Metadata } from 'next';
import CommonBanner from '../../../widgets/CommonBanner';
import BlogAuthorsDirectory from '../../../widgets/BlogAuthorsDirectory';
import { BreadcrumbJsonLd } from '../../../components/StructuredData';
import { getBlogAuthors } from '../../../services/blogAuthorService';
import { resolveCanonicalUrl } from '../../../services/pageSeoService';

export const revalidate = 60;

const canonicalUrl = resolveCanonicalUrl(undefined, '/blog/author');

export const metadata: Metadata = {
  title: 'Blog Authors & Contributors | Surplus Market',
  description:
    'Meet the supply chain specialists, sustainability analysts, and B2B liquidation experts contributing insights to the Surplus Market blog.',
  alternates: {
    canonical: canonicalUrl,
  },
  robots: {
    index: true,
    follow: true,
  },
  openGraph: {
    title: 'Blog Authors & Contributors | Surplus Market',
    description:
      'Explore articles by Surplus Market contributors covering enterprise inventory liquidation, ESG carbon reporting, and GCC trade insights.',
    url: canonicalUrl,
    siteName: 'Surplus Market',
    locale: 'en_US',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Blog Authors & Contributors | Surplus Market',
    description:
      'Meet the experts writing on enterprise inventory liquidation, ESG reporting, and B2B circular economy strategies.',
  },
};

export default async function BlogAuthorsPage() {
  const authors = await getBlogAuthors();

  return (
    <main className="flex min-h-screen flex-col items-center bg-gray-50">
      <BreadcrumbJsonLd
        items={[
          { name: 'Home', url: '/' },
          { name: 'Blog', url: '/blog' },
          { name: 'Authors', url: '/blog/author' },
        ]}
      />
      <CommonBanner
        title="Our Blog Authors & Contributors"
        subtitle="Meet the supply chain specialists, sustainability leaders, and B2B market analysts sharing actionable perspectives on surplus inventory and circular commerce."
        align="center"
        image=""
        breadcrumbs={[
          { label: 'Home', href: '/' },
          { label: 'Blog', href: '/blog' },
          { label: 'Authors' },
        ]}
      />
      <BlogAuthorsDirectory authors={authors} />
    </main>
  );
}
