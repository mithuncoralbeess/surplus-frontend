"use client";

import React, { useState, useMemo, useEffect, useRef, useCallback } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { createAuthorUrl } from '../../lib/slugs';
import { motion, Variants } from '../../lib/motion';
import { Search, Clock, ArrowRight, Sparkles, Tag, ChevronRight, BookOpen, ChevronDown, Loader2, CheckCircle2, ShieldCheck } from 'lucide-react';
import { BlogPost } from '../../data/blogData';
import { getBlogs, getBlogsPage } from '../../services/blogService';
import { useNotifications } from '../../context/NotificationContext';
import GoogleReCaptcha, { GoogleReCaptchaRef } from '../../components/GoogleReCaptcha';
import { sanitizeInput } from '../../lib/security/sanitizer';
import { verifyEmailWithServer } from '../../lib/security/emailValidator';

interface BlogListingProps {
  initialPosts?: BlogPost[];
}

const containerVariants: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.08 }
  }
};

const itemVariants: Variants = {
  hidden: { opacity: 0, y: 20 },
  visible: { 
    opacity: 1, 
    y: 0,
    transition: { duration: 0.5, ease: "easeOut" }
  }
};

const BATCH_SIZE = 9;

export default function BlogListing({ initialPosts }: BlogListingProps) {
  const { showToast } = useNotifications();
  const [posts, setPosts] = useState<BlogPost[]>(initialPosts || []);
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [visibleCount, setVisibleCount] = useState(BATCH_SIZE);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [totalCount, setTotalCount] = useState(52);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(5);
  const [newsletterEmail, setNewsletterEmail] = useState("");
  const [isSubscribing, setIsSubscribing] = useState(false);
  const [isSubscribed, setIsSubscribed] = useState(false);

  // Anti-spam: Honeypot, timing check, and Google reCAPTCHA v2
  const [honeypot, setHoneypot] = useState("");
  const [mountedAt] = useState(() => Date.now());
  const recaptchaRef = useRef<GoogleReCaptchaRef>(null);
  const [recaptchaToken, setRecaptchaToken] = useState("");
  const [captchaError, setCaptchaError] = useState("");
  const [emailError, setEmailError] = useState("");
  const [hasAttemptedSubmit, setHasAttemptedSubmit] = useState(false);
  const [hasRevealedCaptcha, setHasRevealedCaptcha] = useState(false);

  useEffect(() => {
    if (newsletterEmail.trim().length > 0 && !hasRevealedCaptcha) {
      setHasRevealedCaptcha(true);
    }
  }, [newsletterEmail, hasRevealedCaptcha]);

  const showCaptcha = hasRevealedCaptcha || hasAttemptedSubmit;

  const handleRecaptchaVerify = useCallback((token: string) => {
    setRecaptchaToken(token);
    setCaptchaError("");
  }, []);

  const handleRecaptchaExpire = useCallback(() => {
    setRecaptchaToken("");
    setCaptchaError("Verification expired. Please check the box again.");
  }, []);

  const handleRecaptchaError = useCallback(() => {
    setRecaptchaToken("");
  }, []);

  const handleBlogNewsletterSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    setHasAttemptedSubmit(true);
    setCaptchaError("");
    setEmailError("");

    const trimmed = sanitizeInput(newsletterEmail).toLowerCase();
    const emailCheck = await verifyEmailWithServer(trimmed);
    if (!emailCheck.valid) {
      const msg = emailCheck.message || "Please enter a valid business email address.";
      setEmailError(msg);
      showToast({
        title: "Invalid Email",
        message: msg,
        type: "warning",
      });
      return;
    }

    try {
      const lastSubmitTime = localStorage.getItem("sm_rate_limit_newsletter");
      if (lastSubmitTime) {
        const elapsed = Date.now() - parseInt(lastSubmitTime, 10);
        const cooldownMs = 10 * 60 * 1000;
        if (elapsed >= 0 && elapsed < cooldownMs) {
          const remainingMinutes = Math.max(1, Math.ceil((cooldownMs - elapsed) / (60 * 1000)));
          showToast({
            title: "Please Wait",
            message: `Only 1 subscription allowed every 10 minutes. Please wait ${remainingMinutes} minute${remainingMinutes > 1 ? "s" : ""} before trying again.`,
            type: "warning",
          });
          return;
        }
      }
    } catch {}

    if (honeypot.trim().length > 0 || Date.now() - mountedAt < 2000) {
      setIsSubscribing(true);
      setTimeout(() => {
        setIsSubscribing(false);
        setIsSubscribed(true);
        setNewsletterEmail("");
        setHoneypot("");
        setRecaptchaToken("");
        setCaptchaError("");
        setHasAttemptedSubmit(false);
        setHasRevealedCaptcha(false);
        recaptchaRef.current?.reset();
      }, 500);
      return;
    }

    if (!recaptchaToken) {
      setCaptchaError('Please check the "I\'m not a robot" box');
      return;
    }

    if (isSubscribing) return;
    setIsSubscribing(true);
    try {
      const res = await fetch("/api/newsletter/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: trimmed,
          source: "Blog Newsletter",
          company_website_url: honeypot,
          _formTime: mountedAt,
          recaptchaToken,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data?.success !== false) {
        try {
          localStorage.setItem("sm_rate_limit_newsletter", String(Date.now()));
        } catch {}
        setIsSubscribed(true);
        setNewsletterEmail("");
        setRecaptchaToken("");
        setCaptchaError("");
        setHasAttemptedSubmit(false);
        setHasRevealedCaptcha(false);
        recaptchaRef.current?.reset();
        showToast({
          title: data?.already_subscribed ? "Already Subscribed" : "Subscribed!",
          message: data?.message || "You have been subscribed to Surplus Market insights!",
          type: "success",
        });
        setTimeout(() => setIsSubscribed(false), 5000);
      } else {
        setRecaptchaToken("");
        recaptchaRef.current?.reset();
        showToast({
          title: "Subscription Error",
          message: data?.message || "Unable to subscribe right now. Please try again.",
          type: "error",
        });
      }
    } catch {
      setRecaptchaToken("");
      recaptchaRef.current?.reset();
      showToast({
        title: "Subscription Error",
        message: "Network error while subscribing. Please try again.",
        type: "error",
      });
    } finally {
      setIsSubscribing(false);
    }
  };

  useEffect(() => {
    if (initialPosts && initialPosts.length > 0) {
      setPosts(initialPosts);
      if (initialPosts.length > BATCH_SIZE) {
        setTotalCount(initialPosts.length);
      }
    }
    // Always fetch fresh full list from API to ensure all 52 blogs are present
    getBlogs().then((fetched) => {
      if (fetched && fetched.length > 0) {
        setPosts(fetched);
        setTotalCount(fetched.length);
      }
    });
  }, [initialPosts]);

  const categories = useMemo(() => {
    const set = new Set<string>();
    posts.forEach(post => {
      if (post.category && post.category.trim()) {
        set.add(post.category.trim());
      }
    });
    return ["All", ...Array.from(set)];
  }, [posts]);

  const featuredPost = useMemo(() => {
    return posts.find(post => post.featured) || posts[0];
  }, [posts]);

  const filteredPosts = useMemo(() => {
    return posts.filter(post => {
      const matchesCategory = selectedCategory === "All" || post.category === selectedCategory;
      const matchesSearch = searchQuery === "" || 
        post.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (post.excerpt && post.excerpt.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (post.tags && post.tags.some(t => t.toLowerCase().includes(searchQuery.toLowerCase())));
      return matchesCategory && matchesSearch;
    });
  }, [posts, selectedCategory, searchQuery]);

  const displayedPosts = useMemo(() => {
    return filteredPosts.slice(0, visibleCount);
  }, [filteredPosts, visibleCount]);

  const hasMore = visibleCount < filteredPosts.length || (posts.length < totalCount && currentPage < totalPages);

  const handleLoadMore = async () => {
    if (isLoadingMore) return;
    setIsLoadingMore(true);

    if (visibleCount < filteredPosts.length) {
      setTimeout(() => {
        setVisibleCount(prev => prev + BATCH_SIZE);
        setIsLoadingMore(false);
      }, 280);
      return;
    }

    if (posts.length < totalCount && currentPage < totalPages) {
      try {
        const nextPage = Math.floor(posts.length / 12) + 1;
        const res = await getBlogsPage(nextPage);
        if (res.posts.length > 0) {
          setPosts(prev => {
            const seen = new Set(prev.map(p => p.slug || p.id));
            const fresh = res.posts.filter(p => !seen.has(p.slug || p.id));
            return [...prev, ...fresh];
          });
          setCurrentPage(res.currentPage);
          setTotalPages(res.totalPages);
          setTotalCount(res.totalCount);
          setVisibleCount(prev => prev + BATCH_SIZE);
        }
      } catch (err) {
        console.warn("Failed to load more blogs:", err);
      } finally {
        setIsLoadingMore(false);
      }
    } else {
      setIsLoadingMore(false);
    }
  };

  const handleCategorySelect = (category: string) => {
    setSelectedCategory(category);
    setVisibleCount(BATCH_SIZE);
  };

  const handleSearchChange = (val: string) => {
    setSearchQuery(val);
    setVisibleCount(BATCH_SIZE);
  };

  return (
    <section className="w-full py-10 sm:py-16 bg-gray-50/50">
      <div className="container mx-auto px-4 lg:px-8 max-w-7xl">

        {/* Featured Post Spotlight */}
        {featuredPost && selectedCategory === "All" && searchQuery === "" && (
          <motion.div
            initial={{ opacity: 0, y: 25 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7 }}
            className="mb-12 sm:mb-16 bg-white rounded-2xl sm:rounded-3xl border border-gray-200 shadow-lg overflow-hidden hover:shadow-xl transition-shadow"
          >
            <div className="grid grid-cols-1 lg:grid-cols-12">
              <div className="lg:col-span-7 relative h-64 sm:h-80 lg:h-auto min-h-[260px] sm:min-h-[350px] bg-gray-100 flex items-center justify-center">
                {featuredPost.coverImage ? (
                  <Image 
                    src={featuredPost.coverImage} 
                    alt={featuredPost.title} 
                    fill
                    sizes="(max-width: 1024px) 100vw, 60vw"
                    priority
                    unoptimized
                    className="object-cover"
                  />
                ) : (
                  <div className="w-full h-full min-h-[260px] sm:min-h-[350px] bg-gradient-to-br from-[#0a5c48]/15 via-emerald-50 to-gray-100 flex items-center justify-center text-[#0a5c48]">
                    <BookOpen className="w-16 h-16 opacity-30" />
                  </div>
                )}
                <div className="absolute top-4 left-4 bg-[#0a5c48] text-white px-3.5 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 shadow-md">
                  <Sparkles className="w-3.5 h-3.5" /> Featured Insights
                </div>
              </div>

              <div className="lg:col-span-5 p-6 sm:p-8 lg:p-12 flex flex-col justify-between">
                <div>
                  <div className="flex items-center gap-3 text-xs font-bold text-[#0a5c48] uppercase tracking-wider mb-4">
                    <span>{featuredPost.category}</span>
                    <span>•</span>
                    <span className="text-gray-500 font-medium flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" /> {featuredPost.readTime}
                    </span>
                  </div>

                  <Link href={`/blog/${featuredPost.slug}`} className="block group/featured">
                    <h3 className="text-xl sm:text-2xl lg:text-3xl font-extrabold !text-black text-black leading-snug mb-3 sm:mb-4 hover:!text-[#0a5c48] group-hover/featured:!text-[#0a5c48] transition-colors">
                      {featuredPost.title}
                    </h3>
                  </Link>

                  <p className="text-gray-600 text-xs sm:text-sm md:text-base leading-relaxed mb-6 line-clamp-3">
                    {featuredPost.excerpt}
                  </p>
                </div>

                <div className="pt-6 border-t border-gray-100 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    {featuredPost.author.avatar ? (
                      <Image 
                        src={featuredPost.author.avatar} 
                        alt={featuredPost.author.name}
                        width={40}
                        height={40}
                        sizes="40px"
                        className="w-10 h-10 min-w-[40px] min-h-[40px] rounded-full object-cover border border-gray-200 shrink-0 aspect-square" 
                      />
                    ) : (
                      <div className="w-10 h-10 min-w-[40px] min-h-[40px] rounded-full bg-[#0a5c48]/10 text-[#0a5c48] font-bold text-sm flex items-center justify-center shrink-0 border border-[#0a5c48]/20">
                        {featuredPost.author.name?.[0]?.toUpperCase() || 'S'}
                      </div>
                    )}
                    <div>
                      <span className="block text-sm font-bold text-gray-900">{featuredPost.author.name}</span>
                      <span className="block text-xs text-gray-500">{featuredPost.author.role || 'Supply Chain Specialist'}</span>
                    </div>
                  </div>

                  <Link 
                    href={`/blog/${featuredPost.slug}`}
                    className="inline-flex items-center justify-center w-11 h-11 bg-[#e0f0e9] text-[#0a5c48] rounded-full hover:bg-[#0a5c48] hover:text-white transition-all shadow-sm"
                  >
                    <ArrowRight className="w-5 h-5" />
                  </Link>
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {/* Filter Controls & Search */}
        <div className="flex flex-col md:flex-row items-center justify-between gap-4 sm:gap-6 mb-8 sm:mb-12">
          {/* Category Tabs */}
          <div className="flex items-center gap-2 overflow-x-auto scrollbar-hide w-full md:w-auto pb-2 md:pb-0 py-1">
            {categories.map(category => (
              <button
                key={category}
                onClick={() => handleCategorySelect(category)}
                className={`px-4 sm:px-5 py-2 sm:py-2.5 rounded-full text-xs font-bold whitespace-nowrap transition-all ${
                  selectedCategory === category
                    ? "bg-[#0a5c48] text-white shadow-sm"
                    : "bg-white text-gray-600 border border-gray-200 hover:border-gray-300 hover:bg-gray-100/70 cursor-pointer"
                }`}
              >
                {category}
              </button>
            ))}
          </div>

          {/* Search Box */}
          <div className="relative w-full md:w-72 shrink-0">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input 
              type="text" 
              placeholder="Search articles & topics..."
              value={searchQuery}
              onChange={e => handleSearchChange(e.target.value)}
              className="w-full bg-white border border-gray-200 rounded-full pl-10 pr-4 py-2.5 text-xs text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#0a5c48] focus:border-transparent transition-all shadow-sm"
            />
          </div>
        </div>

        {/* Posts Grid */}
        {filteredPosts.length === 0 ? (
          <div className="bg-white rounded-3xl p-8 sm:p-12 text-center border border-gray-200 max-w-md mx-auto my-12">
            <BookOpen className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-xl font-bold !text-black text-black mb-2">No Articles Found</h3>
            <p className="text-sm text-gray-500 mb-6">We couldn't find any articles matching "{searchQuery}". Try searching for another topic or resetting filters.</p>
            <button 
              onClick={() => { setSelectedCategory("All"); setSearchQuery(""); setVisibleCount(BATCH_SIZE); }}
              className="px-6 py-2.5 bg-[#0a5c48] text-white rounded-full text-xs font-semibold hover:bg-[#084838] transition-colors cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <>
            <motion.div 
              variants={containerVariants}
              initial="hidden"
              animate="visible"
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8 mb-12"
            >
              {displayedPosts.map(post => (
                <motion.article 
                  key={post.id || post.slug}
                  layout="position"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.35, ease: "easeOut" }}
                  className="bg-white rounded-2xl border border-gray-200 shadow-sm hover:shadow-md transition-shadow duration-300 overflow-hidden flex flex-col justify-between group"
                >
                  <div>
                    {/* Card Image */}
                    <div className="relative h-48 sm:h-52 overflow-hidden bg-gray-100 flex items-center justify-center">
                      {post.coverImage ? (
                        <Image 
                          src={post.coverImage} 
                          alt={post.title} 
                          fill
                          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                          unoptimized
                          className="object-cover group-hover:scale-105 transition-transform duration-500" 
                        />
                      ) : (
                        <div className="w-full h-full bg-gradient-to-br from-[#0a5c48]/10 via-emerald-50 to-gray-100 flex items-center justify-center text-[#0a5c48]">
                          <BookOpen className="w-10 h-10 opacity-30" />
                        </div>
                      )}
                      <span className="absolute top-3 left-3 bg-white/95 backdrop-blur-sm text-[#0a5c48] text-[11px] font-bold px-3 py-1 rounded-full uppercase tracking-wider shadow-sm">
                        {post.category}
                      </span>
                    </div>

                    {/* Card Body */}
                    <div className="p-5 sm:p-6 pb-2">
                      <div className="flex items-center gap-2 text-xs text-gray-500 font-medium mb-2">
                        <span className="flex items-center gap-1 text-gray-500">
                          <Clock className="w-3.5 h-3.5" /> {String(post.readTime || '5').includes('min') ? String(post.readTime) : `${post.readTime || '5'} min read`}
                        </span>
                      </div>

                      <Link href={`/blog/${post.slug}`} className="block group/link">
                        <h3 className="text-base sm:text-lg font-bold !text-black text-black leading-snug mb-2 group-hover:!text-[#0a5c48] group-hover/link:!text-[#0a5c48] hover:!text-[#0a5c48] transition-colors line-clamp-2">
                          {post.title}
                        </h3>
                      </Link>

                      <p className="text-xs sm:text-sm text-gray-600 leading-relaxed line-clamp-3">
                        {post.excerpt}
                      </p>
                    </div>
                  </div>

                  {/* Card Footer */}
                  <div className="px-5 sm:px-6 py-3.5 border-t border-gray-100 flex items-center justify-between mt-auto">
                    <Link
                      href={createAuthorUrl(post.author.name)}
                      className="flex items-center gap-2.5 group/author"
                    >
                      {post.author.avatar ? (
                        <Image 
                          src={post.author.avatar} 
                          alt={post.author.name}
                          width={32}
                          height={32}
                          sizes="32px"
                          className="w-8 h-8 min-w-[32px] min-h-[32px] rounded-full object-cover border border-gray-200 group-hover/author:border-[#0a5c48] transition-colors shrink-0 aspect-square" 
                        />
                      ) : (
                        <div className="w-8 h-8 min-w-[32px] min-h-[32px] rounded-full bg-[#0a5c48]/10 text-[#0a5c48] group-hover/author:bg-[#0a5c48] group-hover/author:text-white transition-colors font-bold text-xs flex items-center justify-center shrink-0 border border-[#0a5c48]/20">
                          {post.author.name?.[0]?.toUpperCase() || 'S'}
                        </div>
                      )}
                      <span className="text-xs font-semibold text-gray-800 group-hover/author:text-[#0a5c48] transition-colors">{post.author.name}</span>
                    </Link>

                    <Link 
                      href={`/blog/${post.slug}`}
                      className="text-xs font-bold text-[#0a5c48] hover:underline inline-flex items-center gap-1"
                    >
                      Read <ChevronRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </motion.article>
              ))}
            </motion.div>

            {/* Load More Section */}
            {hasMore && (
              <div className="flex items-center justify-center mt-6 mb-20">
                <button
                  type="button"
                  onClick={handleLoadMore}
                  disabled={isLoadingMore}
                  className="inline-flex items-center justify-center gap-2.5 min-w-[164px] px-9 py-3.5 bg-white hover:bg-[#0a5c48] text-[#0a5c48] hover:text-white border-2 border-[#0a5c48] font-bold text-sm rounded-full transition-all duration-300 shadow-sm hover:shadow-md cursor-pointer disabled:opacity-70 disabled:cursor-not-allowed group active:scale-[0.98] select-none"
                >
                  {isLoadingMore ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                      <span>Loading...</span>
                    </>
                  ) : (
                    <>
                      <span>Load More</span>
                      <ChevronDown className="w-4 h-4 shrink-0 transition-transform duration-300 ease-out group-hover:translate-y-1" />
                    </>
                  )}
                </button>
              </div>
            )}
          </>
        )}

        {/* Newsletter CTA Box */}
        <div className="bg-[#0a1e17] rounded-3xl p-8 sm:p-12 text-white text-center relative overflow-hidden shadow-xl">
          <div className="max-w-2xl mx-auto relative z-10">
            <h3 className="text-2xl sm:text-3xl font-extrabold !text-white text-white mb-3">Stay Ahead of Global Surplus Trends</h3>
            <p className="text-white/70 text-sm sm:text-base mb-8 leading-relaxed">
              Get expert market insights, wholesale liquidation pricing intelligence, and secondary supply chain reports delivered to your inbox bi-weekly.
            </p>

            <form
              onSubmit={handleBlogNewsletterSubscribe}
              data-no-scroll-top="true"
              className="flex flex-col items-center gap-4 max-w-lg mx-auto"
            >
              {/* Invisible Honeypot Trap */}
              <div
                className="opacity-0 absolute -z-50 pointer-events-none h-0 w-0 overflow-hidden"
                tabIndex={-1}
                aria-hidden="true"
                style={{ position: "absolute", left: "-9999px", top: "-9999px" }}
              >
                <label htmlFor="blog_company_website_url">Leave this field blank</label>
                <input
                  type="text"
                  id="blog_company_website_url"
                  name="company_website_url"
                  value={honeypot}
                  onChange={e => setHoneypot(e.target.value)}
                  tabIndex={-1}
                  autoComplete="off"
                />
              </div>

              <div className="flex flex-col sm:flex-row items-center gap-3 w-full">
                <input
                  type="email"
                  value={newsletterEmail}
                  onChange={e => {
                    setNewsletterEmail(e.target.value);
                    if (emailError) setEmailError("");
                  }}
                  placeholder="Enter your business email"
                  aria-label="Enter your business email"
                  disabled={isSubscribing}
                  className={`w-full bg-white/10 border rounded-full px-6 py-3.5 text-sm text-white placeholder-white/50 focus:outline-none transition-colors disabled:opacity-60 ${
                    emailError ? "border-red-400 focus:border-red-400" : "border-white/20 focus:border-white"
                  }`}
                  required
                />
                <button
                  type="submit"
                  disabled={isSubscribing}
                  className="w-full sm:w-auto bg-[#0a5c48] hover:bg-[#084838] text-white px-8 py-3.5 rounded-full font-bold text-sm transition-all whitespace-nowrap shadow-md flex items-center justify-center gap-2 cursor-pointer disabled:opacity-70"
                >
                  {isSubscribing ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Subscribing...</span>
                    </>
                  ) : isSubscribed ? (
                    <>
                      <CheckCircle2 className="w-4 h-4 text-emerald-300" />
                      <span>Subscribed!</span>
                    </>
                  ) : (
                    <span>Subscribe Free</span>
                  )}
                </button>
              </div>

              {emailError && (
                <p className="text-red-300 text-xs font-medium text-left w-full px-2" role="alert">
                  {emailError}
                </p>
              )}

              {showCaptcha && (
                <div className="bg-white/5 border border-white/15 rounded-2xl p-3.5 transition-all duration-300 ease-out animate-fade-in w-full text-left">
                  <div className="flex items-center gap-1.5 mb-1.5">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                    <span className="text-[11px] font-bold text-white/90 uppercase tracking-wider">
                      Human Verification <span className="text-red-400">*</span>
                    </span>
                  </div>
                  <div className="flex justify-center sm:justify-start overflow-x-auto">
                    <GoogleReCaptcha
                      ref={recaptchaRef}
                      theme="dark"
                      onVerify={handleRecaptchaVerify}
                      onExpire={handleRecaptchaExpire}
                      onError={handleRecaptchaError}
                    />
                  </div>
                  {captchaError && (
                    <p className="text-red-400 text-xs mt-1.5 font-medium">{captchaError}</p>
                  )}
                </div>
              )}
            </form>
          </div>
        </div>

      </div>
    </section>
  );
}
