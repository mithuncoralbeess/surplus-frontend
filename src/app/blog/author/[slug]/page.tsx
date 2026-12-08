import React from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import BlogAuthorDetail from '../../../../widgets/BlogAuthorDetail';
import { BreadcrumbJsonLd } from '../../../../components/StructuredData';
import {
  getBlogAuthorBySlug,
  getBlogAuthors,
} from '../../../../services/blogAuthorService';
import { resolveCanonicalUrl } from '../../../../services/pageSeoService';

export const revalidate = 60;

export async function generateStaticParams() {
  const authors = await getBlogAuthors();
  return authors.map((author) => ({
    slug: author.slug,
  }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const author = await getBlogAuthorBySlug(slug);

  if (!author) {
    return {
      title: 'Author Not Found | Surplus Market',
      description: 'The requested blog author profile could not be found.',
    };
  }

  const canonicalUrl = resolveCanonicalUrl(undefined, `/blog/author/${author.slug}`);
  const title = `${author.name} (${author.role}) - Author | Surplus Market`;
  const description = `Read ${author.postCount} ${
    author.postCount === 1 ? 'article' : 'articles'
  } by ${author.name}, ${author.role} at Surplus Market, covering ${
    author.categories.slice(0, 3).join(', ') || 'B2B supply chain and inventory liquidation'
  }.`;

  return {
    title,
    description,
    alternates: {
      canonical: canonicalUrl,
    },
    robots: {
      index: true,
      follow: true,
    },
    openGraph: {
      title,
      description,
      url: canonicalUrl,
      siteName: 'Surplus Market',
      locale: 'en_US',
      type: 'profile',
      ...(author.avatar ? { images: [{ url: author.avatar }] } : {}),
    },
    twitter: {
      card: author.avatar ? 'summary_large_image' : 'summary',
      title,
      description,
      ...(author.avatar ? { images: [author.avatar] } : {}),
    },
  };
}

export default async function BlogAuthorDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const author = await getBlogAuthorBySlug(slug);

  if (!author) {
    notFound();
  }

  const canonicalUrl = resolveCanonicalUrl(undefined, `/blog/author/${author.slug}`);

  const profileJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'ProfilePage',
    url: canonicalUrl,
    mainEntity: {
      '@type': 'Person',
      name: author.name,
      jobTitle: author.role,
      description: author.bio,
      url: canonicalUrl,
      ...(author.avatar ? { image: author.avatar } : {}),
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(profileJsonLd) }}
      />
      <BreadcrumbJsonLd
        items={[
          { name: 'Home', url: '/' },
          { name: 'Blog', url: '/blog' },
          { name: 'Authors', url: '/blog/author' },
          { name: author.name, url: `/blog/author/${author.slug}` },
        ]}
      />
      <BlogAuthorDetail author={author} />
    </>
  );
}
