"use client";

import React, { useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Swiper, SwiperSlide } from 'swiper/react';
import { Navigation, Pagination } from 'swiper/modules';
import type { Swiper as SwiperType } from 'swiper';
import 'swiper/css';
import 'swiper/css/pagination';
import { createAuthorUrl } from '../../lib/slugs';
import { motion } from '../../lib/motion';
import { 
  ArrowLeft, 
  Clock, 
  Share2, 
  Check, 
  Copy, 
  Sparkles, 
  BookOpen, 
  ChevronLeft,
  ChevronRight,
  User,
  Globe,
  Plus,
  Minus,
  HelpCircle
} from 'lucide-react';
import { BlogPost } from '../../data/blogData';
import {
  extractFaqsFromContent,
  stripFaqFromContent,
  fixContentImageUrls,
  normalizeBlogContentHtml,
} from '../../services/blogService';
import { BreadcrumbJsonLd, FaqJsonLd } from '../../components/StructuredData';

interface BlogDetailProps {
  post: BlogPost;
  relatedPosts?: BlogPost[];
}

export default function BlogDetail({ post, relatedPosts = [] }: BlogDetailProps) {
  const [copied, setCopied] = useState(false);
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);
  const [imageError, setImageError] = useState(false);
  const relatedSwiperRef = useRef<SwiperType | null>(null);

  const related = (relatedPosts || []).filter(p => p.id !== post.id && p.slug !== post.slug).slice(0, 8);

  // Extract FAQs from post object or content
  const faqs = (post.faqs && post.faqs.length > 0) 
    ? post.faqs 
    : extractFaqsFromContent(post.content || '');

  // Fix image URLs, strip raw FAQ text, normalize non-breaking spaces & wrap tables cleanly
  const cleanContent = stripFaqFromContent(fixContentImageUrls(post.content || ''));
  const articleContent = normalizeBlogContentHtml(cleanContent || post.content || '');

  const toggleFaq = (idx: number) => {
    setOpenFaqIndex(openFaqIndex === idx ? null : idx);
  };

  const handleCopyLink = () => {
    if (typeof window !== 'undefined') {
      navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <article 
      className="w-full py-6 sm:py-10 lg:py-12 bg-gray-50/50 overflow-x-clip"
      itemScope 
      itemType="https://schema.org/BlogPosting"
      suppressHydrationWarning
    >
      <BreadcrumbJsonLd
        items={[
          { name: 'Home', url: '/' },
          { name: 'Blog', url: '/blog' },
          { name: post.title, url: `/blog/${post.slug}` },
        ]}
      />
      {faqs && faqs.length > 0 && <FaqJsonLd faqs={faqs} />}

      <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-4xl min-w-0">
        
        {/* Breadcrumb Navigation & Back Link */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 mb-5 sm:mb-8">
          <nav
            aria-label="Breadcrumb"
            className="flex items-center flex-wrap gap-1.5 text-[11px] sm:text-xs text-gray-500 font-medium min-w-0 max-w-full"
          >
            <Link href="/" className="hover:text-[#0a5c48] transition-colors shrink-0">
              Home
            </Link>
            <ChevronRight className="w-3.5 h-3.5 text-gray-400 shrink-0" />
            <Link href="/blog" className="hover:text-[#0a5c48] transition-colors shrink-0">
              Blog
            </Link>
            <ChevronRight className="w-3.5 h-3.5 text-gray-400 shrink-0" />
            <span
              className="text-[#0a5c48] font-semibold truncate max-w-[180px] sm:max-w-[380px]"
              title={post.title}
            >
              {post.title}
            </span>
          </nav>

          <Link
            href="/blog"
            className="inline-flex items-center self-start sm:self-auto gap-1.5 text-[11px] sm:text-xs font-bold text-gray-600 hover:text-[#0a5c48] transition-colors bg-white px-3.5 py-1.5 sm:px-4 sm:py-2 rounded-full border border-gray-200 shadow-xs shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5 sm:w-4 sm:h-4" /> Back to Articles
          </Link>
        </div>

        {/* Post Metadata Header */}
        <header className="mb-6 sm:mb-8 min-w-0">
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <div className="flex flex-wrap items-center gap-2 sm:gap-3 text-[11px] sm:text-xs font-bold text-[#0a5c48] uppercase tracking-wider mb-3 sm:mb-4">
              <span className="bg-[#e0f0e9] px-3 py-1 rounded-full" itemProp="articleSection">{post.category}</span>
              {post.publishedAt && (
                <meta itemProp="datePublished" content={post.publishedAt} />
              )}
              {post.readTime && (
                <>
                  <span className="text-gray-300">•</span>
                  <span className="text-gray-500 font-medium flex items-center gap-1 normal-case tracking-normal">
                    <Clock className="w-3.5 h-3.5 shrink-0" /> {String(post.readTime).includes('min') ? String(post.readTime) : `${post.readTime} min read`}
                  </span>
                </>
              )}
            </div>

            <h1 
              className="text-[1.6rem] sm:text-3xl md:text-4xl lg:text-5xl font-extrabold !text-black text-black tracking-tight leading-[1.2] sm:leading-tight mb-3 sm:mb-6 break-words"
              itemProp="headline"
            >
              {post.title}
            </h1>

            <p 
              className="text-[15px] sm:text-lg text-gray-600 leading-relaxed font-normal mb-5 sm:mb-8 break-words"
              itemProp="description"
            >
              {post.excerpt}
            </p>

            {/* Author & Share Bar */}
            <div className="flex items-center justify-between gap-3 py-3.5 sm:py-4 border-y border-gray-200 min-w-0">
              <Link
                href={createAuthorUrl(post.author.name)}
                className="flex items-center gap-2.5 sm:gap-3 group min-w-0 flex-1"
                itemProp="author"
                itemScope
                itemType="https://schema.org/Person"
              >
                {post.author.avatar ? (
                  <Image 
                    src={post.author.avatar} 
                    alt={post.author.name} 
                    width={48}
                    height={48}
                    sizes="48px"
                    itemProp="image"
                    className="w-10 h-10 sm:w-12 sm:h-12 min-w-[40px] min-h-[40px] sm:min-w-[48px] sm:min-h-[48px] rounded-full object-cover border-2 border-[#0a5c48]/20 group-hover:border-[#0a5c48] transition-colors shrink-0 aspect-square"
                  />
                ) : (
                  <div className="w-10 h-10 sm:w-12 sm:h-12 min-w-[40px] min-h-[40px] sm:min-w-[48px] sm:min-h-[48px] rounded-full bg-[#0a5c48]/10 text-[#0a5c48] group-hover:bg-[#0a5c48] group-hover:text-white transition-colors flex items-center justify-center font-bold text-sm sm:text-base shrink-0 border border-[#0a5c48]/20 aspect-square">
                    {post.author.name?.[0]?.toUpperCase() || 'S'}
                  </div>
                )}
                <div className="min-w-0">
                  <span className="block text-[13px] sm:text-sm font-bold !text-black text-black group-hover:!text-[#0a5c48] group-hover:underline transition-colors truncate" itemProp="name">{post.author.name}</span>
                  <span className="block text-[11px] sm:text-xs text-gray-500 font-medium truncate" itemProp="jobTitle">{post.author.role}</span>
                </div>
              </Link>

              {/* Share Buttons */}
              <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                <span className="hidden sm:inline text-xs font-bold text-gray-400 mr-1 uppercase tracking-wider">Share:</span>
                <button 
                  onClick={handleCopyLink}
                  className="p-2 sm:p-2.5 bg-white border border-gray-200 text-gray-600 hover:text-[#0a5c48] hover:border-[#0a5c48] rounded-full transition-all shadow-xs cursor-pointer"
                  title="Copy Link"
                  aria-label="Copy article link"
                >
                  {copied ? <Check className="w-4 h-4 text-green-600" /> : <Copy className="w-4 h-4" />}
                </button>
                <button
                  onClick={handleCopyLink}
                  className="p-2 sm:p-2.5 bg-white border border-gray-200 text-gray-600 hover:text-[#0a5c48] hover:border-[#0a5c48] rounded-full transition-all shadow-xs cursor-pointer"
                  title="Share Article"
                  aria-label="Share article"
                >
                  <Share2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          </motion.div>
        </header>

        {/* Hero Cover Image (only when available from API) */}
        {post.coverImage && !imageError && (
          <div className="relative rounded-2xl sm:rounded-3xl overflow-hidden shadow-md sm:shadow-lg mb-7 sm:mb-12 border border-gray-200 h-[200px] sm:h-[360px] md:h-[460px] bg-gray-100">
            <Image 
              src={post.coverImage} 
              alt={post.title} 
              fill
              sizes="(max-width: 1280px) 100vw, 1200px"
              priority
              unoptimized
              itemProp="image"
              className="object-cover"
              onError={() => setImageError(true)}
            />
          </div>
        )}

        {/* Key Takeaways Card */}
        {post.keyTakeaways && post.keyTakeaways.length > 0 && (
          <div className="bg-[#e0f0e9]/50 border border-[#0a5c48]/30 rounded-2xl p-5 sm:p-8 mb-8 sm:mb-12 shadow-xs">
            <h3 className="!text-lg sm:!text-[22px] font-bold !text-black text-black mb-3.5 sm:mb-4 flex items-center gap-2 leading-tight">
              <Sparkles className="w-5 h-5 sm:w-6 sm:h-6 text-[#0a5c48] shrink-0" />
              <span>Key Executive Takeaways</span>
            </h3>
            <ul className="space-y-2.5 sm:space-y-3">
              {post.keyTakeaways.map((takeaway, idx) => (
                <li key={idx} className="flex items-start gap-2.5 sm:gap-3 text-[15px] sm:text-[16px] text-gray-700 leading-relaxed min-w-0">
                  <span className="w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-[#0a5c48] text-white flex items-center justify-center text-[11px] sm:text-xs font-bold shrink-0 mt-0.5">
                    {idx + 1}
                  </span>
                  <span className="break-words min-w-0">{takeaway}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Main Body Article Content */}
        {articleContent && (
          <div
            itemProp="articleBody"
            suppressHydrationWarning
            className="blog-article-body mb-10 sm:mb-16"
            dangerouslySetInnerHTML={{ __html: articleContent }}
          />
        )}

        {/* Article Tags */}
        {post.tags && post.tags.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 pb-6 sm:pb-8 border-b border-gray-200 mb-8 sm:mb-12">
            <span className="text-[11px] sm:text-xs font-bold text-gray-400 uppercase tracking-wider mr-1">Tags:</span>
            {post.tags.map((tag, idx) => (
              <span key={idx} className="bg-white border border-gray-200 px-3 py-1 rounded-full text-[11px] sm:text-xs font-semibold text-gray-600 break-words max-w-full">
                #{tag}
              </span>
            ))}
          </div>
        )}

        {/* Article FAQ Section */}
        {faqs.length > 0 && (
          <div className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-8 lg:p-10 border border-gray-200 shadow-xs mb-10 sm:mb-16">
            <div className="flex items-start sm:items-center gap-3 mb-5 sm:mb-6">
              <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-[#e0f0e9] flex items-center justify-center text-[#0a5c48] shrink-0">
                <HelpCircle className="w-4.5 h-4.5 sm:w-5 sm:h-5" />
              </div>
              <div className="min-w-0">
                <h3 className="!text-lg sm:!text-[23px] font-bold !text-black text-black leading-tight">Frequently Asked Questions</h3>
                <p className="text-xs sm:text-[15px] text-gray-500 font-medium mt-0.5">Key questions addressed in this article &amp; category</p>
              </div>
            </div>

            <div className="space-y-3 sm:space-y-4">
              {faqs.map((faq, idx) => {
                const isOpen = openFaqIndex === idx;
                return (
                  <div 
                    key={idx}
                    className={`border rounded-xl sm:rounded-2xl overflow-hidden transition-all duration-300 ${
                      isOpen 
                        ? 'border-[#0a5c48] bg-[#e0f0e9]/20 shadow-xs' 
                        : 'border-gray-200 bg-gray-50/50 hover:border-gray-300'
                    }`}
                  >
                    <button
                      onClick={() => toggleFaq(idx)}
                      className="w-full flex items-center justify-between gap-3 p-4 sm:p-5 text-left focus:outline-none cursor-pointer"
                    >
                      <span className="text-[14.5px] sm:text-[16px] font-bold !text-black text-black leading-snug break-words min-w-0">
                        {faq.question}
                      </span>
                      <div className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center shrink-0 transition-colors ${
                        isOpen ? 'bg-[#0a5c48] text-white' : 'bg-gray-200 text-gray-600'
                      }`}>
                        {isOpen ? <Minus className="w-3.5 h-3.5 sm:w-4 sm:h-4" /> : <Plus className="w-3.5 h-3.5 sm:w-4 sm:h-4" />}
                      </div>
                    </button>
                    
                    {isOpen && (
                      <motion.div 
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.3 }}
                        className="px-4 sm:px-5 pb-4 sm:pb-5 pt-0 text-[14px] sm:text-[16px] text-gray-600 leading-relaxed border-t border-[#0a5c48]/10"
                      >
                        <p className="pt-3 break-words">{faq.answer}</p>
                      </motion.div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Author Bio Footer Box */}
        <div className="bg-white rounded-2xl p-5 sm:p-8 border border-gray-200 shadow-xs flex flex-col sm:flex-row items-center sm:items-start gap-4 sm:gap-6 mb-10 sm:mb-16">
          <Link href={createAuthorUrl(post.author.name)} className="shrink-0 group">
            {post.author.avatar ? (
              <Image 
                src={post.author.avatar} 
                alt={post.author.name}
                width={64}
                height={64}
                sizes="64px"
                className="w-14 h-14 sm:w-16 sm:h-16 min-w-[56px] min-h-[56px] sm:min-w-[64px] sm:min-h-[64px] rounded-full object-cover border-2 border-[#0a5c48]/30 group-hover:border-[#0a5c48] transition-colors shrink-0 aspect-square" 
              />
            ) : (
              <div className="w-14 h-14 sm:w-16 sm:h-16 min-w-[56px] min-h-[56px] sm:min-w-[64px] sm:min-h-[64px] rounded-full bg-[#0a5c48]/10 text-[#0a5c48] group-hover:bg-[#0a5c48] group-hover:text-white transition-colors flex items-center justify-center font-bold text-lg sm:text-xl shrink-0 border border-[#0a5c48]/20 aspect-square">
                {post.author.name?.[0]?.toUpperCase() || 'S'}
              </div>
            )}
          </Link>
          <div className="text-center sm:text-left min-w-0">
            <span className="text-[11px] sm:text-xs font-bold text-[#0a5c48] uppercase tracking-wider block mb-1">Written By</span>
            <Link href={createAuthorUrl(post.author.name)} className="inline-block group max-w-full">
              <h4 className="!text-xl sm:!text-[24px] font-bold !text-black text-black group-hover:!text-[#0a5c48] transition-colors mb-1 leading-snug break-words">{post.author.name}</h4>
            </Link>
            <p className="text-xs font-semibold text-gray-500 mb-2.5 sm:mb-3">{post.author.role}</p>
            <p className="text-sm sm:text-[15px] text-gray-600 leading-relaxed mb-3.5 sm:mb-4 break-words">
              {post.author.bio ||
                'Specializing in supply chain optimization, secondary B2B market trends, and circular economy liquidations across the GCC and international markets.'}
            </p>
            <Link
              href={createAuthorUrl(post.author.name)}
              className="text-xs font-bold text-[#0a5c48] hover:underline inline-flex items-center gap-1"
            >
              View all articles by {post.author.name} <ChevronRight className="w-4 h-4 shrink-0" />
            </Link>
          </div>
        </div>

        {/* Related Articles Swiper Carousel (API only) */}
        {related.length > 0 && (
          <div className="min-w-0">
            <div className="flex items-center justify-between gap-3 mb-5 sm:mb-7">
              <h3 className="!text-lg sm:!text-[23px] font-bold !text-black text-black leading-tight">
                Related Insights &amp; Articles
              </h3>
              <div className="flex items-center gap-2 shrink-0">
                {related.length > 1 && (
                  <div className="hidden sm:flex items-center gap-1.5 mr-1">
                    <button
                      type="button"
                      onClick={() => relatedSwiperRef.current?.slidePrev()}
                      aria-label="Previous related articles"
                      className="w-8 h-8 rounded-full bg-white border border-gray-200 hover:border-[#0a5c48] hover:text-[#0a5c48] text-gray-600 flex items-center justify-center transition-colors shadow-xs cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => relatedSwiperRef.current?.slideNext()}
                      aria-label="Next related articles"
                      className="w-8 h-8 rounded-full bg-white border border-gray-200 hover:border-[#0a5c48] hover:text-[#0a5c48] text-gray-600 flex items-center justify-center transition-colors shadow-xs cursor-pointer"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                )}
                <Link href="/blog" className="text-xs font-bold text-[#0a5c48] hover:underline flex items-center gap-1 shrink-0 whitespace-nowrap">
                  View All <ChevronRight className="w-4 h-4" />
                </Link>
              </div>
            </div>

            <Swiper
              modules={[Navigation, Pagination]}
              onSwiper={(swiper) => {
                relatedSwiperRef.current = swiper;
              }}
              spaceBetween={16}
              slidesPerView={1.15}
              watchOverflow={true}
              pagination={{ clickable: true }}
              breakpoints={{
                640: { slidesPerView: 2, spaceBetween: 20 },
                1024: { slidesPerView: 3, spaceBetween: 24 },
              }}
              className="w-full !pb-10 [--swiper-pagination-color:#0a5c48] [--swiper-pagination-bullet-inactive-color:#cbd5e1] [--swiper-pagination-bullet-inactive-opacity:1]"
            >
              {related.map((rel) => (
                <SwiperSlide key={rel.id} className="!h-auto flex">
                  <Link
                    href={`/blog/${rel.slug}`}
                    className="w-full bg-white rounded-xl border border-gray-200 overflow-hidden shadow-xs hover:shadow-md transition-all group min-w-0 flex flex-col"
                  >
                    <div className="h-40 sm:h-36 overflow-hidden bg-gray-100 flex items-center justify-center shrink-0">
                      {rel.coverImage ? (
                        <img
                          src={rel.coverImage}
                          alt={rel.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                      ) : (
                        <BookOpen className="w-8 h-8 text-[#0a5c48]/30" />
                      )}
                    </div>
                    <div className="p-4 min-w-0 flex-1 flex flex-col justify-between">
                      <div>
                        <span className="text-[10px] font-bold text-[#0a5c48] uppercase tracking-wider block mb-1">
                          {rel.category}
                        </span>
                        <h4 className="!text-[15px] sm:!text-[16px] font-bold !text-black text-black group-hover:!text-[#0a5c48] transition-colors line-clamp-2 mb-2 break-words">
                          {rel.title}
                        </h4>
                      </div>
                      <span className="text-xs text-gray-400 font-medium">{rel.readTime}</span>
                    </div>
                  </Link>
                </SwiperSlide>
              ))}
            </Swiper>
          </div>
        )}

      </div>
    </article>
  );
}
