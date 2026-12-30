"use client";

import React, { useMemo, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
  ArrowLeft,
  BookOpen,
  Calendar,
  ChevronRight,
  Clock,
  Globe,
  Search,
} from 'lucide-react';
import { BlogAuthorProfile } from '../../services/blogAuthorService';

interface BlogAuthorDetailProps {
  author: BlogAuthorProfile;
}

function formatDate(dateStr: string): string {
  if (!dateStr) return '';
  try {
    return new Date(dateStr).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  } catch {
    return dateStr;
  }
}

function formatMonthYear(dateStr: string): string {
  if (!dateStr) return '';
  try {
    return new Date(dateStr).toLocaleDateString('en-US', {
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return dateStr;
  }
}

function getInitials(name: string): string {
  return (name || 'S')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');
}

export default function BlogAuthorDetail({ author }: BlogAuthorDetailProps) {
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');

  const categories = useMemo(
    () => ['All', ...author.categories],
    [author.categories]
  );

  const earliestPublishedAt = useMemo(() => {
    let earliest = '';
    let earliestMs = Infinity;
    for (const post of author.posts) {
      if (!post.publishedAt) continue;
      const ms = new Date(post.publishedAt).getTime();
      if (!Number.isNaN(ms) && ms < earliestMs) {
        earliestMs = ms;
        earliest = post.publishedAt;
      }
    }
    return earliest;
  }, [author.posts]);

  const filteredPosts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return author.posts.filter((post) => {
      const matchesCategory =
        selectedCategory === 'All' || post.category === selectedCategory;
      const matchesQuery =
        !q ||
        post.title.toLowerCase().includes(q) ||
        post.excerpt.toLowerCase().includes(q) ||
        post.tags.some((t) => t.toLowerCase().includes(q));
      return matchesCategory && matchesQuery;
    });
  }, [author.posts, selectedCategory, searchQuery]);

  const initials = getInitials(author.name);
  const sinceLabel = earliestPublishedAt
    ? `since ${formatMonthYear(earliestPublishedAt)}.`
    : 'on Surplus Market.';

  const hasAuthorSocials = Boolean(
    author.socials && Object.values(author.socials).some(Boolean)
  );
  const socialLinks = {
    linkedin: hasAuthorSocials
      ? author.socials?.linkedin
      : 'https://www.linkedin.com/company/surplusmarket',
    facebook: hasAuthorSocials
      ? author.socials?.facebook
      : 'https://www.facebook.com/hellosurplusmarket/',
    instagram: hasAuthorSocials
      ? author.socials?.instagram
      : 'https://www.instagram.com/surplusmarket_com/',
    youtube: hasAuthorSocials
      ? author.socials?.youtube
      : 'https://www.youtube.com/@surplusmarket_com',
    twitter: hasAuthorSocials ? author.socials?.twitter : undefined,
    website: hasAuthorSocials ? author.socials?.website : undefined,
  };

  return (
    <div className="w-full bg-gray-50 min-h-screen overflow-x-clip">
      {/* Editorial Author Hero (Reference layout, Surplus Market theme palette) */}
      <section className="relative w-full bg-[#0d261a] text-white pt-8 sm:pt-10 pb-12 sm:pb-16 overflow-hidden">
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-br from-[#0f3825] via-[#0d261a] to-[#081a12]"
        />
        <div
          aria-hidden="true"
          className="absolute -top-32 -right-32 w-[420px] h-[420px] rounded-full pointer-events-none"
          style={{ background: 'radial-gradient(circle, rgba(20, 184, 117, 0.16) 0%, transparent 70%)' }}
        />

        <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-7xl relative z-10">
          {/* Breadcrumb & Back Link */}
          <div className="flex flex-wrap items-center justify-between gap-3 mb-8 sm:mb-10">
            <nav
              aria-label="Breadcrumb"
              className="flex flex-wrap items-center gap-1.5 text-xs text-emerald-100/75 font-medium min-w-0"
            >
              <Link href="/" className="hover:text-white transition-colors shrink-0">
                Home
              </Link>
              <ChevronRight className="w-3.5 h-3.5 shrink-0 text-emerald-100/45" />
              <Link href="/blog" className="hover:text-white transition-colors shrink-0">
                Blog
              </Link>
              <ChevronRight className="w-3.5 h-3.5 shrink-0 text-emerald-100/45" />
              <Link href="/blog/author" className="hover:text-white transition-colors shrink-0">
                Authors
              </Link>
              <ChevronRight className="w-3.5 h-3.5 shrink-0 text-emerald-100/45" />
              <span className="text-white font-semibold truncate max-w-[180px] sm:max-w-xs">
                {author.name}
              </span>
            </nav>

            <Link
              href="/blog"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#86efac] hover:text-white transition-colors shrink-0"
            >
              <ArrowLeft className="w-4 h-4" /> Back to All Articles
            </Link>
          </div>

          {/* 2-Column Author Showcase */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            {/* Left Column: Intro, Name, Role, Bio, Stats & Social Row */}
            <div className="lg:col-span-8 order-2 lg:order-1 min-w-0">
              <p className="text-lg sm:text-xl font-medium text-emerald-200/80 mb-1">
                Hi, I&apos;m
              </p>

              <h1 className="text-3xl sm:text-5xl lg:text-[3.25rem] font-extrabold !text-white text-white tracking-tight leading-[1.08] mb-3 break-words">
                {author.name}
              </h1>

              <p className="text-base sm:text-xl lg:text-2xl font-semibold text-white/95 leading-snug mb-4">
                {author.role}{' '}
                <span className="text-emerald-200/80 font-normal">at</span>{' '}
                <Link
                  href="/"
                  className="text-[#86efac] underline underline-offset-4 decoration-[#86efac]/60 hover:text-white transition-colors"
                >
                  Surplus Market
                </Link>
              </p>

              <p className="text-sm sm:text-[15px] text-emerald-50/80 leading-relaxed max-w-2xl mb-8">
                {author.bio}
              </p>

              {/* Bottom Meta Row: Total Articles Box + Social Icons */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 pt-5 border-t border-white/10 max-w-2xl">
                <div className="flex items-center gap-3.5">
                  <div className="bg-white/12 border border-white/15 rounded-lg px-4 py-2 text-lg sm:text-xl font-extrabold text-white tabular-nums leading-none min-w-[68px] text-center">
                    {author.postCount}
                  </div>
                  <div className="text-xs sm:text-[13px] text-emerald-50/85 leading-snug">
                    <span className="block font-semibold text-white">
                      {author.postCount === 1 ? 'Total article' : 'Total articles'}
                    </span>
                    <span className="block text-emerald-100/70">{sinceLabel}</span>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <span className="text-xs sm:text-[13px] text-emerald-100/70 font-medium whitespace-nowrap">
                    {hasAuthorSocials ? 'Follow the author:' : 'Follow us:'}
                  </span>
                  <div className="flex items-center gap-2">
                    {socialLinks.linkedin && (
                      <a
                        href={socialLinks.linkedin}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`${hasAuthorSocials ? author.name : 'Surplus Market'} on LinkedIn`}
                        className="w-8 h-8 rounded-full bg-white/10 hover:bg-[#14b875] text-white hover:text-[#051c14] flex items-center justify-center transition-colors"
                      >
                        <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                          <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z" />
                        </svg>
                      </a>
                    )}
                    {socialLinks.twitter && (
                      <a
                        href={socialLinks.twitter}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`${author.name} on X / Twitter`}
                        className="w-8 h-8 rounded-full bg-white/10 hover:bg-[#14b875] text-white hover:text-[#051c14] flex items-center justify-center transition-colors"
                      >
                        <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                          <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                        </svg>
                      </a>
                    )}
                    {socialLinks.facebook && (
                      <a
                        href={socialLinks.facebook}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`${hasAuthorSocials ? author.name : 'Surplus Market'} on Facebook`}
                        className="w-8 h-8 rounded-full bg-white/10 hover:bg-[#14b875] text-white hover:text-[#051c14] flex items-center justify-center transition-colors"
                      >
                        <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                          <path d="M22 12c0-5.52-4.48-10-10-10S2 6.48 2 12c0 4.84 3.44 8.87 8 9.8V15H8v-3h2V9.5C10 7.57 11.57 6 13.5 6H16v3h-2c-.55 0-1 .45-1 1v2h3v3h-3v6.95c5.05-.5 9-4.76 9-9.95z" />
                        </svg>
                      </a>
                    )}
                    {socialLinks.instagram && (
                      <a
                        href={socialLinks.instagram}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`${hasAuthorSocials ? author.name : 'Surplus Market'} on Instagram`}
                        className="w-8 h-8 rounded-full bg-white/10 hover:bg-[#14b875] text-white hover:text-[#051c14] flex items-center justify-center transition-colors"
                      >
                        <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                          <path d="M7.8 2h8.4C19.4 2 22 4.6 22 7.8v8.4a5.8 5.8 0 0 1-5.8 5.8H7.8C4.6 22 2 19.4 2 16.2V7.8A5.8 5.8 0 0 1 7.8 2m-.2 2A3.6 3.6 0 0 0 4 7.6v8.8C4 18.39 5.61 20 7.6 20h8.8a3.6 3.6 0 0 0 3.6-3.6V7.6C20 5.61 18.39 4 16.4 4H7.6m9.65 1.5a1.25 1.25 0 0 1 1.25 1.25A1.25 1.25 0 0 1 17.25 8 1.25 1.25 0 0 1 16 6.75a1.25 1.25 0 0 1 1.25-1.25M12 7a5 5 0 0 1 5 5 5 5 0 0 1-5 5 5 5 0 0 1-5-5 5 5 0 0 1 5-5m0 2a3 3 0 0 0-3 3 3 3 0 0 0 3 3 3 3 0 0 0 3-3 3 3 0 0 0-3-3z" />
                        </svg>
                      </a>
                    )}
                    {socialLinks.youtube && (
                      <a
                        href={socialLinks.youtube}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`${hasAuthorSocials ? author.name : 'Surplus Market'} on YouTube`}
                        className="w-8 h-8 rounded-full bg-white/10 hover:bg-[#14b875] text-white hover:text-[#051c14] flex items-center justify-center transition-colors"
                      >
                        <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                          <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
                        </svg>
                      </a>
                    )}
                    {socialLinks.website && (
                      <a
                        href={socialLinks.website}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`${author.name} website`}
                        className="w-8 h-8 rounded-full bg-white/10 hover:bg-[#14b875] text-white hover:text-[#051c14] flex items-center justify-center transition-colors"
                      >
                        <Globe className="w-3.5 h-3.5" />
                      </a>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Right Column: Framed Portrait Card */}
            <div className="lg:col-span-4 order-1 lg:order-2 flex justify-start lg:justify-end">
              <div className="w-full max-w-[260px] sm:max-w-[300px] lg:max-w-[320px] aspect-square bg-white rounded-2xl overflow-hidden shadow-2xl border-4 border-white/95 relative">
                {author.avatar ? (
                  <Image
                    src={author.avatar}
                    alt={author.name}
                    fill
                    sizes="(max-width: 1024px) 300px, 320px"
                    priority
                    className="object-cover object-top"
                  />
                ) : (
                  <div className="w-full h-full bg-gradient-to-br from-[#0f6b47] via-[#0a5c48] to-[#083e2b] flex flex-col items-center justify-center p-6 text-center">
                    <span className="text-6xl sm:text-7xl font-extrabold text-white tracking-tight leading-none">
                      {initials}
                    </span>
                    <span className="mt-3 text-xs font-semibold uppercase tracking-[0.14em] text-emerald-200/85">
                      Surplus Market Author
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Author Articles Section */}
      <section className="py-10 sm:py-14 lg:py-16">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-7xl">
          {/* Section Header + Filter Controls */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8 pb-5 border-b border-gray-200">
            <div>
              <h2 className="!text-xl sm:!text-2xl font-bold !text-black text-black">
                Articles by {author.name}
              </h2>
              <p className="text-xs sm:text-sm text-gray-500 mt-1">
                Showing {filteredPosts.length} of {author.postCount}{' '}
                {author.postCount === 1 ? 'article' : 'articles'}
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              {categories.length > 2 && (
                <div className="flex items-center gap-2 overflow-x-auto scrollbar-hide py-1">
                  {categories.map((category) => (
                    <button
                      key={category}
                      type="button"
                      onClick={() => setSelectedCategory(category)}
                      className={`px-4 py-2 rounded-full text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                        selectedCategory === category
                          ? 'bg-[#0a5c48] text-white shadow-sm'
                          : 'bg-white text-gray-600 border border-gray-200 hover:border-gray-300'
                      }`}
                    >
                      {category}
                    </button>
                  ))}
                </div>
              )}

              <div className="relative w-full sm:w-64 shrink-0">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search this author's posts..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-white border border-gray-200 rounded-full pl-10 pr-4 py-2 text-xs text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#0a5c48] focus:border-transparent transition-all shadow-xs"
                />
              </div>
            </div>
          </div>

          {filteredPosts.length === 0 ? (
            <div className="bg-white rounded-3xl p-8 sm:p-12 text-center border border-gray-200 max-w-md mx-auto my-8">
              <BookOpen className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-xl font-bold !text-black text-black mb-2">
                No Matching Articles
              </h3>
              <p className="text-sm text-gray-500 mb-6">
                No articles matched your active filter or search query.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory('All');
                  setSearchQuery('');
                }}
                className="px-6 py-2.5 bg-[#0a5c48] text-white rounded-full text-xs font-semibold hover:bg-[#084838] transition-colors cursor-pointer"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-7 mb-12">
              {filteredPosts.map((post) => (
                <article
                  key={post.id || post.slug}
                  className="bg-white rounded-2xl border border-gray-200 shadow-xs hover:shadow-md transition-shadow duration-300 overflow-hidden flex flex-col justify-between group"
                >
                  <div>
                    <Link
                      href={`/blog/${post.slug}`}
                      className="relative h-48 sm:h-52 overflow-hidden bg-gray-100 flex items-center justify-center block"
                    >
                      {post.coverImage ? (
                        <Image
                          src={post.coverImage}
                          alt={post.title}
                          fill
                          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                          className="object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                      ) : (
                        <BookOpen className="w-10 h-10 text-[#0a5c48]/30" />
                      )}
                      {post.category && (
                        <div className="absolute top-3.5 left-3.5 z-10">
                          <span className="bg-white/95 backdrop-blur-sm text-[#0a5c48] text-[10px] font-extrabold uppercase tracking-wider px-3 py-1 rounded-full shadow-xs">
                            {post.category}
                          </span>
                        </div>
                      )}
                    </Link>

                    <div className="p-5 sm:p-6">
                      <div className="flex items-center gap-3 text-[11px] font-medium text-gray-400 mb-3">
                        <span className="flex items-center gap-1">
                          <Calendar className="w-3.5 h-3.5" /> {formatDate(post.publishedAt)}
                        </span>
                        <span>•</span>
                        <span className="flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5" /> {post.readTime}
                        </span>
                      </div>

                      <Link href={`/blog/${post.slug}`}>
                        <h3 className="!text-lg sm:!text-xl font-bold !text-black text-black group-hover:!text-[#0a5c48] transition-colors mb-2.5 line-clamp-2 leading-snug">
                          {post.title}
                        </h3>
                      </Link>

                      <p className="text-sm text-gray-600 line-clamp-3 leading-relaxed">
                        {post.excerpt}
                      </p>
                    </div>
                  </div>

                  <div className="px-5 sm:px-6 py-3.5 border-t border-gray-100 flex items-center justify-between mt-auto">
                    <div className="flex flex-wrap gap-1.5 overflow-hidden max-w-[65%]">
                      {post.tags?.slice(0, 2).map((tag) => (
                        <span
                          key={tag}
                          className="text-[10px] font-semibold text-gray-500 bg-gray-100 px-2 py-0.5 rounded-full truncate"
                        >
                          #{tag}
                        </span>
                      ))}
                    </div>

                    <Link
                      href={`/blog/${post.slug}`}
                      className="text-xs font-bold text-[#0a5c48] hover:underline inline-flex items-center gap-1 shrink-0"
                    >
                      Read <ChevronRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          )}

          {/* Footer Navigation CTA */}
          <div className="bg-white rounded-2xl border border-gray-200 p-6 sm:p-8 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-xs">
            <div>
              <h3 className="!text-lg font-bold !text-black text-black">
                Explore more insights from Surplus Market
              </h3>
              <p className="text-xs sm:text-sm text-gray-500 mt-1">
                Discover supply chain strategies, ESG guides, and wholesale liquidation analysis from all our contributors.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <Link
                href="/blog/author"
                className="px-5 py-2.5 rounded-full border border-gray-300 text-xs font-bold text-gray-700 hover:border-[#0a5c48] hover:text-[#0a5c48] transition-colors"
              >
                All Authors
              </Link>
              <Link
                href="/blog"
                className="px-5 py-2.5 rounded-full bg-[#0a5c48] text-white text-xs font-bold hover:bg-[#084838] transition-colors inline-flex items-center gap-1"
              >
                Browse All Blogs <ChevronRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
