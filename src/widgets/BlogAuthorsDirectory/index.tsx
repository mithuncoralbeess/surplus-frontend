"use client";

import React, { useMemo, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { BookOpen, ChevronRight, FileText, Search, Users } from 'lucide-react';
import { BlogAuthorProfile } from '../../services/blogAuthorService';
import { createAuthorUrl } from '../../lib/slugs';

interface BlogAuthorsDirectoryProps {
  authors: BlogAuthorProfile[];
}

export default function BlogAuthorsDirectory({ authors }: BlogAuthorsDirectoryProps) {
  const [searchQuery, setSearchQuery] = useState('');

  const filteredAuthors = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return authors;
    return authors.filter(
      (author) =>
        author.name.toLowerCase().includes(q) ||
        author.role.toLowerCase().includes(q) ||
        author.bio.toLowerCase().includes(q) ||
        author.categories.some((cat) => cat.toLowerCase().includes(q))
    );
  }, [authors, searchQuery]);

  const totalArticles = useMemo(
    () => authors.reduce((sum, author) => sum + author.postCount, 0),
    [authors]
  );

  return (
    <section className="w-full py-12 sm:py-16 bg-gray-50">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-[1400px]">
        {/* Top Bar: Stats + Search */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-10 pb-6 border-b border-gray-200">
          <div className="flex flex-wrap items-center gap-4 text-xs font-semibold text-gray-600">
            <span className="inline-flex items-center gap-2 bg-white border border-gray-200 px-4 py-2 rounded-full shadow-xs">
              <Users className="w-4 h-4 text-[#0a5c48]" />
              {authors.length} {authors.length === 1 ? 'Contributor' : 'Contributors'}
            </span>
            <span className="inline-flex items-center gap-2 bg-white border border-gray-200 px-4 py-2 rounded-full shadow-xs">
              <FileText className="w-4 h-4 text-[#0a5c48]" />
              {totalArticles} Published {totalArticles === 1 ? 'Article' : 'Articles'}
            </span>
            <Link
              href="/blog"
              className="inline-flex items-center gap-1.5 text-[#0a5c48] font-bold hover:underline px-2 py-1"
            >
              Browse All Articles <ChevronRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="relative w-full md:w-80 shrink-0">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search authors by name or topic..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-white border border-gray-200 rounded-full pl-10 pr-4 py-2.5 text-xs text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#0a5c48] focus:border-transparent transition-all shadow-sm"
            />
          </div>
        </div>

        {/* Author Cards */}
        {filteredAuthors.length === 0 ? (
          <div className="bg-white rounded-3xl p-8 sm:p-12 text-center border border-gray-200 max-w-md mx-auto my-8">
            <Users className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <h2 className="text-xl font-bold !text-black text-black mb-2">No Authors Found</h2>
            <p className="text-sm text-gray-500 mb-6">
              We couldn&apos;t find any contributors matching &ldquo;{searchQuery}&rdquo;.
            </p>
            <button
              onClick={() => setSearchQuery('')}
              className="px-6 py-2.5 bg-[#0a5c48] text-white rounded-full text-xs font-semibold hover:bg-[#084838] transition-colors cursor-pointer"
            >
              Show All Authors
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
            {filteredAuthors.map((author) => {
              const authorUrl = createAuthorUrl(author.name);
              const latestPost = author.posts[0];
              return (
                <article
                  key={author.slug}
                  className="bg-white rounded-2xl border border-gray-200 shadow-sm hover:shadow-md transition-shadow duration-300 flex flex-col justify-between p-6 sm:p-7 group"
                >
                  <div>
                    <div className="flex items-start gap-4 mb-5">
                      <Link href={authorUrl} className="shrink-0">
                        {author.avatar ? (
                          <Image
                            src={author.avatar}
                            alt={author.name}
                            width={64}
                            height={64}
                            sizes="64px"
                            className="w-16 h-16 min-w-[64px] min-h-[64px] rounded-full object-cover border-2 border-[#0a5c48]/25 aspect-square group-hover:border-[#0a5c48] transition-colors"
                          />
                        ) : (
                          <div className="w-16 h-16 min-w-[64px] min-h-[64px] rounded-full bg-[#0a5c48]/10 text-[#0a5c48] flex items-center justify-center font-extrabold text-xl border border-[#0a5c48]/20 aspect-square group-hover:bg-[#0a5c48] group-hover:text-white transition-colors">
                            {author.name?.[0]?.toUpperCase() || 'S'}
                          </div>
                        )}
                      </Link>

                      <div className="min-w-0">
                        <Link href={authorUrl}>
                          <h2 className="text-lg sm:text-xl font-bold !text-black text-black group-hover:!text-[#0a5c48] transition-colors leading-snug">
                            {author.name}
                          </h2>
                        </Link>
                        <p className="text-xs font-semibold text-[#0a5c48] mt-0.5">{author.role}</p>
                        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-gray-500 mt-1.5">
                          <BookOpen className="w-3.5 h-3.5 text-gray-400" />
                          {author.postCount} {author.postCount === 1 ? 'Article' : 'Articles'}
                        </span>
                      </div>
                    </div>

                    <p className="text-sm text-gray-600 leading-relaxed line-clamp-3 mb-5">
                      {author.bio}
                    </p>

                    {author.categories.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 mb-5">
                        {author.categories.slice(0, 3).map((category) => (
                          <span
                            key={category}
                            className="bg-[#e0f0e9]/70 text-[#0a5c48] text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full"
                          >
                            {category}
                          </span>
                        ))}
                      </div>
                    )}

                    {latestPost && (
                      <div className="bg-gray-50 rounded-xl p-3.5 border border-gray-100 mb-5">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 block mb-1">
                          Latest Article
                        </span>
                        <Link
                          href={`/blog/${latestPost.slug}`}
                          className="text-xs font-bold !text-black text-black hover:!text-[#0a5c48] transition-colors line-clamp-2 block leading-snug"
                        >
                          {latestPost.title}
                        </Link>
                      </div>
                    )}
                  </div>

                  <div className="pt-4 border-t border-gray-100 flex items-center justify-between">
                    <Link
                      href={authorUrl}
                      className="text-xs font-bold text-[#0a5c48] hover:underline inline-flex items-center gap-1"
                    >
                      View Author Profile <ChevronRight className="w-4 h-4" />
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
