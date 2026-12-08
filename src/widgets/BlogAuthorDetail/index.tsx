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
  FileText,
  Search,
  Tag,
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

export default function BlogAuthorDetail({ author }: BlogAuthorDetailProps) {
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');

  const categories = useMemo(
    () => ['All', ...author.categories],
    [author.categories]
  );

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

  return (
    <div className="w-full bg-gray-50 min-h-screen">
      {/* Author Hero & Profile Banner */}
      <section className="relative w-full bg-[#0a1e17] text-white pt-24 sm:pt-28 pb-14 sm:pb-16 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-[#0d2a1f] via-[#0a1e17] to-[#06140f] opacity-95" />

        <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-[1400px] relative z-10">
          {/* Breadcrumb & Back Navigation */}
          <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
            <nav
              aria-label="Breadcrumb"
              className="flex flex-wrap items-center gap-1.5 sm:gap-2 text-[12px] sm:text-[13px] text-gray-300/85 font-medium"
            >
              <Link
                href="/"
                className="hover:text-white transition-colors flex items-center gap-1 shrink-0"
              >
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="shrink-0"
                >
                  <path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
                  <polyline points="9 22 9 12 15 12 15 22" />
                </svg>
                <span>Home</span>
              </Link>
              <ChevronRight className="w-3.5 h-3.5 shrink-0 text-gray-400" />
              <Link href="/blog" className="hover:text-white transition-colors shrink-0">
                Blog
              </Link>
              <ChevronRight className="w-3.5 h-3.5 shrink-0 text-gray-400" />
              <Link href="/blog/author" className="hover:text-white transition-colors shrink-0">
                Authors
              </Link>
              <ChevronRight className="w-3.5 h-3.5 shrink-0 text-gray-400" />
              <span className="text-white font-bold truncate max-w-[200px] sm:max-w-xs">
                {author.name}
              </span>
            </nav>

            <Link
              href="/blog"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#6ee7b7] hover:text-white transition-colors"
            >
              <ArrowLeft className="w-4 h-4" /> Back to All Articles
            </Link>
          </div>

          {/* Author Identity Card */}
          <div className="bg-white/5 backdrop-blur-sm border border-white/15 rounded-3xl p-6 sm:p-10 flex flex-col md:flex-row items-center md:items-start gap-6 sm:gap-8">
            {author.avatar ? (
              <Image
                src={author.avatar}
                alt={author.name}
                width={112}
                height={112}
                sizes="112px"
                priority
                className="w-24 h-24 sm:w-28 sm:h-28 min-w-[96px] min-h-[96px] rounded-full object-cover border-4 border-[#6ee7b7]/30 shrink-0 aspect-square shadow-lg"
              />
            ) : (
              <div className="w-24 h-24 sm:w-28 sm:h-28 min-w-[96px] min-h-[96px] rounded-full bg-[#0a5c48] text-white flex items-center justify-center font-extrabold text-3xl sm:text-4xl shrink-0 border-4 border-[#6ee7b7]/30 aspect-square shadow-lg">
                {author.name?.[0]?.toUpperCase() || 'S'}
              </div>
            )}

            <div className="flex-1 text-center md:text-left">
              <div className="flex flex-wrap items-center justify-center md:justify-start gap-2.5 mb-2.5">
                <span className="bg-[#0a5c48] text-[#ecfdf5] text-[10px] font-bold uppercase tracking-wider px-3 py-1 rounded-full border border-[#6ee7b7]/25">
                  Author Profile
                </span>
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-200 bg-white/10 px-3 py-1 rounded-full">
                  <FileText className="w-3.5 h-3.5 text-[#6ee7b7]" />
                  {author.postCount} {author.postCount === 1 ? 'Published Article' : 'Published Articles'}
                </span>
                {author.latestPublishedAt && (
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-gray-300 bg-white/10 px-3 py-1 rounded-full">
                    <Calendar className="w-3.5 h-3.5 text-[#6ee7b7]" />
                    Latest: {formatDate(author.latestPublishedAt)}
                  </span>
                )}
              </div>

              <h1 className="text-2xl sm:text-4xl font-extrabold text-white tracking-tight mb-1.5">
                {author.name}
              </h1>
              <p className="text-sm sm:text-base font-semibold text-[#6ee7b7] mb-4">
                {author.role}
              </p>
              <p className="text-sm sm:text-base text-gray-200 leading-relaxed max-w-3xl mx-auto md:mx-0 mb-5">
                {author.bio}
              </p>

              {author.categories.length > 0 && (
                <div className="flex flex-wrap items-center justify-center md:justify-start gap-2">
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-gray-300 mr-1">
                    <Tag className="w-3.5 h-3.5 text-[#6ee7b7]" /> Topics:
                  </span>
                  {author.categories.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setSelectedCategory(cat)}
                      className={`text-xs font-semibold px-3 py-1 rounded-full transition-colors cursor-pointer ${
                        selectedCategory === cat
                          ? 'bg-[#6ee7b7] text-[#0a1e17]'
                          : 'bg-white/10 text-gray-200 hover:bg-white/20'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Author Articles Section */}
      <section className="py-12 sm:py-16">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-[1400px]">
          {/* Section Header + Filter Controls */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-10 pb-6 border-b border-gray-200">
            <div>
              <h2 className="text-xl sm:text-2xl font-bold !text-black text-black">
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
                  className="w-full bg-white border border-gray-200 rounded-full pl-10 pr-4 py-2 text-xs text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#0a5c48] focus:border-transparent transition-all shadow-sm"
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
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8 mb-14">
              {filteredPosts.map((post) => (
                <article
                  key={post.id || post.slug}
                  className="bg-white rounded-2xl border border-gray-200 shadow-sm hover:shadow-md transition-shadow duration-300 overflow-hidden flex flex-col justify-between group"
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
                        <h3 className="text-lg sm:text-xl font-bold !text-black text-black group-hover:!text-[#0a5c48] transition-colors mb-2.5 line-clamp-2 leading-snug">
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
              <h3 className="text-lg font-bold !text-black text-black">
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
