import { BlogPost, BlogSeoData, MOCK_BLOG_POSTS } from '../data/blogData';
import { apiClient } from './apiClient';

export interface ApiBlogPost {
  id?: string | number;
  slug: string;
  title: string;
  excerpt?: string;
  content?: string;
  category?: string;
  author_name?: string;
  author_role?: string;
  author_bio?: string;
  author_avatar?: string;
  author_linkedin?: string;
  author_facebook?: string;
  author_instagram?: string;
  author_twitter?: string;
  author_youtube?: string;
  author_website?: string;
  author_details?: {
    name?: string;
    role?: string;
    bio?: string;
    avatar?: string;
    linkedin?: string;
    facebook?: string;
    instagram?: string;
    twitter?: string;
    youtube?: string;
    website?: string;
  };
  author?:
    | string
    | {
        name?: string;
        role?: string;
        bio?: string;
        avatar?: string;
        linkedin?: string;
        facebook?: string;
        instagram?: string;
        twitter?: string;
        youtube?: string;
        website?: string;
      };
  created_at?: string;
  published_at?: string;
  publishedAt?: string;
  read_time?: string | number;
  readTime?: string | number;
  cover_image?: string;
  coverImage?: string;
  image?: string;
  image_url?: string;
  featured_image?: string;
  featured_image_url?: string;
  featured?: boolean;
  tags?: string[] | string;
  key_takeaways?: string[];
  keyTakeaways?: string[];
  faqs?: Array<{ question: string; answer: string }>;
  seo?: BlogSeoData;
}

export interface ApiBlogsResponse {
  success?: boolean;
  blogs?: ApiBlogPost[];
  data?: ApiBlogPost[] | { blogs?: ApiBlogPost[] };
  results?: ApiBlogPost[];
  [key: string]: any;
}

/**
 * Finds the starting index of an explicit FAQ section heading in the content.
 * Matches <h1-6>, <p>, or <div> tags whose inner text is strictly FAQ / FAQs / Frequently Asked Questions.
 * Returns -1 if no FAQ section header is present.
 */
export function findFaqHeaderIndex(content: string): number {
  if (!content) return -1;

  const headingRegex = /<(h[1-6]|p|div)[^>]*>([\s\S]*?)<\/\1>/gi;
  let match: RegExpExecArray | null;

  while ((match = headingRegex.exec(content)) !== null) {
    const innerText = match[2]
      .replace(/<[^>]*>/g, '')
      .replace(/&nbsp;/gi, ' ')
      .trim();

    // Must be exclusively FAQ / FAQs / Frequently Asked Questions (not part of an article sentence)
    if (/^(?:FAQ|FAQs|FAQ’s|FAQ's|Frequently Asked Questions)[\s.:?!]*$/i.test(innerText)) {
      return match.index;
    }
  }

  return -1;
}

export function extractFaqsFromContent(content: string): Array<{ question: string; answer: string }> {
  if (!content) return [];

  const headerIndex = findFaqHeaderIndex(content);
  if (headerIndex === -1) {
    // If there is no explicit FAQ section header, do not treat random numbered points as FAQs
    return [];
  }

  const faqSection = content.substring(headerIndex);
  const faqs: Array<{ question: string; answer: string }> = [];

  // Structure A: List items under FAQ header (<ol><li>...</li> or <ul><li>...</li>)
  const listItems = faqSection.match(/<li[^>]*>([\s\S]*?)<\/li>/gi);
  if (listItems && listItems.length > 0) {
    for (const item of listItems) {
      const clean = item.replace(/<[^>]*>/g, '').replace(/&nbsp;/gi, ' ').trim();
      const qMatch = clean.match(/^([\s\S]*?\?)\s*([\s\S]*)$/);
      if (qMatch) {
        faqs.push({ question: qMatch[1].trim(), answer: qMatch[2].trim() });
      } else {
        const colonMatch = clean.match(/^(\d+[\.\)]\s*[^:\n]+[:])\s*([\s\S]*)$/);
        if (colonMatch) {
          faqs.push({ question: colonMatch[1].trim(), answer: colonMatch[2].trim() });
        }
      }
    }
    if (faqs.length > 0) return faqs;
  }

  // Structure B: Paragraphs & headings under FAQ section
  const blocks = faqSection.match(/<(p|h[3-6])[^>]*>([\s\S]*?)<\/\1>/gi) || [];
  let currentQ = '';
  let currentA: string[] = [];

  for (const block of blocks) {
    const cleanText = block.replace(/<[^>]*>/g, '').replace(/&nbsp;/gi, ' ').trim();
    if (!cleanText) continue;

    // Check if the block has a bold question inside: e.g. <p><strong>1. Question?</strong>Answer...</p>
    const boldMatch = block.match(/<(?:strong|b)[^>]*>([\s\S]*?)<\/(?:strong|b)>/i);
    let inlineQ = '';
    let inlineA = '';

    if (boldMatch) {
      const qCandidate = boldMatch[1].replace(/<[^>]*>/g, '').replace(/&nbsp;/gi, ' ').trim();
      if ((/^\d+[\.\)]/.test(qCandidate) && (qCandidate.includes('?') || qCandidate.endsWith(':'))) || /^[^\n\r]+[?:]$/.test(qCandidate)) {
        inlineQ = qCandidate;
        const afterStrong = block.substring(boldMatch.index! + boldMatch[0].length).replace(/<[^>]*>/g, '').replace(/&nbsp;/gi, ' ').trim();
        if (afterStrong) {
          inlineA = afterStrong;
        }
      }
    }

    if (inlineQ) {
      if (currentQ && currentA.length > 0) {
        faqs.push({ question: currentQ, answer: currentA.join(' ') });
      }
      currentQ = inlineQ;
      currentA = inlineA ? [inlineA] : [];
    } else {
      // Standalone question block
      const isStandaloneQ = ((/^(?:\d+[\.\)]\s*)?[^?\n\r]+[?:]$/i.test(cleanText) || (/^\d+[\.\)]/.test(cleanText) && cleanText.includes('?')))) && cleanText.length < 250;
      if (isStandaloneQ) {
        if (currentQ && currentA.length > 0) {
          faqs.push({ question: currentQ, answer: currentA.join(' ') });
        }
        currentQ = cleanText;
        currentA = [];
      } else if (currentQ) {
        currentA.push(cleanText);
      }
    }
  }

  if (currentQ && currentA.length > 0) {
    faqs.push({ question: currentQ, answer: currentA.join(' ') });
  }

  return faqs;
}

export function stripFaqFromContent(content: string): string {
  if (!content) return '';

  const index = findFaqHeaderIndex(content);
  if (index !== -1 && index > 30) {
    const stripped = content.substring(0, index).trim();
    if (stripped.length > 100) {
      return stripped;
    }
  }

  return content;
}

function getBackendBaseUrl(): string {
  return (
    process.env.BACKEND_API_URL ||
    process.env.BACKEND_APT_URL ||
    process.env.NEXT_PUBLIC_BACKEND_URL ||
    process.env.INTERNAL_BACKEND_URL ||
    process.env.API_BASE_URL ||
    'https://dev.surplusmarket.com'
  ).replace(/\/$/, '');
}

export function resolveMediaUrl(url?: string): string {
  if (!url || typeof url !== 'string') return '';
  const trimmed = url.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    return trimmed;
  }
  const base = getBackendBaseUrl();
  const path = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
  return `${base}${path}`;
}

export function fixContentImageUrls(content: string): string {
  if (!content) return '';
  const base = getBackendBaseUrl();
  return content.replace(/src=["'](?:https?:\/\/[^\/]+)?\/media\/([^"']+)["']/gi, `src="${base}/media/$1"`);
}

/**
 * Normalizes blog HTML tables (including Quill 2 & quill-table-better / Google Docs exports):
 * - Strips editor-only temporary overlays and contenteditable attributes
 * - Wraps every <table> in a responsive horizontal scroll container (.blog-table-scroll)
 * - Strips harsh inline border/size/background styles from <table>, <tr>, <th>, and <td>
 *   while preserving semantic rowspan/colspan/colgroup attributes
 * - Replaces &nbsp; with regular spaces inside table cells so columns wrap cleanly
 */
export function normalizeBlogTables(content: string): string {
  if (!content || !/<table\b/i.test(content)) return content || '';

  const withoutEditorArtifacts = content
    .replace(/<div[^>]*class="[^"]*ql-table-temporary[^"]*"[^>]*>[\s\S]*?<\/div>/gi, '')
    .replace(/<div[^>]*class="[^"]*ql-table-menus-container[^"]*"[^>]*>[\s\S]*?<\/div>/gi, '');

  return withoutEditorArtifacts.replace(/<table\b[^>]*>[\s\S]*?<\/table>/gi, (tableHtml) => {
    const cleaned = tableHtml
      .replace(/\s+contenteditable=(["'])(?:true|false)\1/gi, '')
      .replace(/(<(?:table|tr|th|td)\b[^>]*?)\s+style=(["'])([\s\S]*?)\2/gi, (_, prefix, quote, styleText) => {
        const filteredStyle = styleText
          .split(';')
          .map((part: string) => part.trim())
          .filter(
            (part: string) =>
              part &&
              !/^(border|width|min-width|max-width|height|table-layout|background-color)\b/i.test(part)
          )
          .join('; ');
        return filteredStyle ? `${prefix} style=${quote}${filteredStyle}${quote}` : prefix;
      })
      .replace(/(<(?:td|th)\b[^>]*>)([\s\S]*?)(<\/(?:td|th)>)/gi, (_, openTag, inner, closeTag) => {
        const wrappedInner = inner.replace(/&nbsp;|\u00a0/gi, ' ');
        return `${openTag}${wrappedInner}${closeTag}`;
      });

    return `<div class="blog-table-scroll">${cleaned}</div>`;
  });
}

/**
 * Full blog HTML sanitizer/normalizer for responsive mobile & desktop rendering:
 * - Replaces Google Docs non-breaking spaces (&nbsp;) with normal wrappable spaces
 *   (outside <pre>/<code>) so long paragraphs/links never cause horizontal overflow
 * - Strips inline `white-space: nowrap` that pushes text off narrow mobile screens
 * - Runs normalizeBlogTables() for responsive, Quill-safe tables
 */
export function normalizeBlogContentHtml(content: string): string {
  if (!content) return '';

  // Preserve <pre> blocks untouched while converting &nbsp; in normal HTML text
  const parts = content.split(/(<pre\b[^>]*>[\s\S]*?<\/pre>)/gi);
  const normalized = parts
    .map((part, idx) => {
      if (idx % 2 === 1) return part; // <pre>...</pre>
      return part
        .replace(/&nbsp;|\u00a0/gi, ' ')
        .replace(/\s*white-space\s*:\s*nowrap\s*;?/gi, '');
    })
    .join('');

  return normalizeBlogTables(normalized);
}

export function mapApiBlogToBlogPost(apiPost: ApiBlogPost): BlogPost {
  const authorObj =
    apiPost.author && typeof apiPost.author === 'object' ? apiPost.author : undefined;
  const authorDetails = apiPost.author_details || undefined;
  const rawAuthorString =
    typeof apiPost.author === 'string'
      ? apiPost.author.trim()
      : (authorDetails?.name || apiPost.author_name || '').trim();
  const isInternalAuthorId =
    !rawAuthorString ||
    /^guest_/i.test(rawAuthorString) ||
    rawAuthorString.toLowerCase() === 'admin';
  const authorName =
    authorObj?.name?.trim() ||
    (!isInternalAuthorId ? rawAuthorString : 'Surplus Market Team');
  const authorRole =
    (authorDetails?.role || authorObj?.role || apiPost.author_role || '').trim() ||
    'Supply Chain Specialist';
  const authorBio = (authorDetails?.bio || authorObj?.bio || apiPost.author_bio || '').trim();
  const authorAvatar = resolveMediaUrl(
    authorDetails?.avatar || authorObj?.avatar || apiPost.author_avatar || ''
  );
  const authorSocials = {
    linkedin: (authorDetails?.linkedin || authorObj?.linkedin || apiPost.author_linkedin || '').trim() || undefined,
    facebook: (authorDetails?.facebook || authorObj?.facebook || apiPost.author_facebook || '').trim() || undefined,
    instagram: (authorDetails?.instagram || authorObj?.instagram || apiPost.author_instagram || '').trim() || undefined,
    twitter: (authorDetails?.twitter || authorObj?.twitter || apiPost.author_twitter || '').trim() || undefined,
    youtube: (authorDetails?.youtube || authorObj?.youtube || apiPost.author_youtube || '').trim() || undefined,
    website: (authorDetails?.website || authorObj?.website || apiPost.author_website || '').trim() || undefined,
  };
  const hasSocials = Object.values(authorSocials).some(Boolean);

  const rawCoverImage =
    (apiPost as any).absolute_image_url ||
    apiPost.coverImage ||
    apiPost.cover_image ||
    apiPost.image ||
    apiPost.image_url ||
    apiPost.featured_image_url ||
    apiPost.featured_image ||
    '';
  const coverImage = resolveMediaUrl(rawCoverImage);

  let tagsArray: string[] = [];
  if (Array.isArray(apiPost.tags)) {
    tagsArray = apiPost.tags;
  } else if (typeof apiPost.tags === 'string') {
    tagsArray = (apiPost.tags as string).split(',').map((t) => t.trim()).filter(Boolean);
  }

  let rawContent =
    apiPost.content ||
    (apiPost as any).body ||
    (apiPost as any).article_content ||
    (apiPost as any).blog_content ||
    (apiPost as any).post_content ||
    (apiPost as any).description ||
    '';
  if (rawContent) {
    rawContent = fixContentImageUrls(rawContent);
  }

  let parsedFaqs: Array<{ question: string; answer: string }> = [];
  const rawFaqs = apiPost.faqs || (apiPost as any).faq || (apiPost as any).faq_items || (apiPost as any).faqs_data;

  if (Array.isArray(rawFaqs) && rawFaqs.length > 0) {
    parsedFaqs = rawFaqs
      .map((f: any) => ({
        question: f.question || f.q || f.title || f.name || '',
        answer: f.answer || f.a || f.content || f.description || f.body || '',
      }))
      .filter((f) => f.question && f.answer);
  } else if (rawContent) {
    parsedFaqs = extractFaqsFromContent(rawContent);
  }

  return {
    id: String(apiPost.id || apiPost.slug),
    slug: apiPost.slug,
    title: apiPost.title,
    excerpt: apiPost.excerpt || '',
    content: rawContent,
    category: apiPost.category || 'Market Insights',
    author: {
      name: authorName,
      role: authorRole,
      avatar: authorAvatar,
      ...(authorBio ? { bio: authorBio } : {}),
      ...(hasSocials ? { socials: authorSocials } : {}),
    },
    publishedAt: apiPost.publishedAt || apiPost.published_at || apiPost.created_at || 'Sept 2026',
    readTime:
      typeof (apiPost.readTime ?? apiPost.read_time) === 'string'
        ? (String(apiPost.readTime ?? apiPost.read_time).includes('min')
            ? String(apiPost.readTime ?? apiPost.read_time)
            : `${apiPost.readTime ?? apiPost.read_time} min read`)
        : typeof (apiPost.readTime ?? apiPost.read_time) === 'number'
        ? `${apiPost.readTime ?? apiPost.read_time} min read`
        : '5 min read',
    coverImage: coverImage,
    featured: apiPost.featured || false,
    tags: tagsArray,
    keyTakeaways: apiPost.keyTakeaways || apiPost.key_takeaways || [],
    faqs: parsedFaqs,
    seo: apiPost.seo || (apiPost as any).seo_data || undefined,
  };
}

const singleBlogCache = new Map<string, { post: BlogPost; timestamp: number }>();
const pendingBlogFetches = new Map<string, Promise<BlogPost | null>>();
let cachedAllBlogs: { posts: BlogPost[]; timestamp: number } | null = null;
const BLOG_CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes

export interface BlogsPageResponse {
  posts: BlogPost[];
  totalPages: number;
  totalCount: number;
  currentPage: number;
}

/**
 * Fetch a specific page of blogs from API: GET /api/blogs/?page=<page>
 */
export async function getBlogsPage(page: number = 1): Promise<BlogsPageResponse> {
  try {
    const res = await apiClient<any>(`/api/blogs/?page=${page}`, {
      cacheTtl: BLOG_CACHE_TTL_MS,
      staleWhileRevalidate: true,
      persistCache: true,
      silent: true,
    });

    if (!res.success) {
      return { posts: [], totalPages: 1, totalCount: 0, currentPage: page };
    }

    const rawObj = res.raw || {};
    const totalPages = Number(res.total_pages || rawObj.total_pages || (res.data as any)?.total_pages || 1);
    const totalCount = Number(res.count || rawObj.count || (res.data as any)?.count || 0);
    const currentPage = Number(res.current_page || rawObj.current_page || (res.data as any)?.current_page || page);

    let rawPosts: ApiBlogPost[] = [];
    if (Array.isArray(res.data)) {
      rawPosts = res.data;
    } else if (Array.isArray((res.data as any)?.blogs)) {
      rawPosts = (res.data as any).blogs;
    } else if (Array.isArray(rawObj.blogs)) {
      rawPosts = rawObj.blogs;
    } else if (Array.isArray(rawObj.data)) {
      rawPosts = rawObj.data;
    } else if (Array.isArray(rawObj.results)) {
      rawPosts = rawObj.results;
    }

    const mappedPosts = rawPosts.map(mapApiBlogToBlogPost);
    // Index into single blog cache ONLY if full article content is present
    mappedPosts.forEach((p) => {
      if (p.slug && p.content && p.content.trim().length > 100) {
        singleBlogCache.set(p.slug.toLowerCase().replace(/^\/+/, ''), { post: p, timestamp: Date.now() });
      }
    });

    return {
      posts: mappedPosts,
      totalPages,
      totalCount: totalCount || (totalPages * 12),
      currentPage,
    };
  } catch (error) {
    console.warn(`[Blog API] Network error fetching page ${page}:`, error);
    return { posts: [], totalPages: 1, totalCount: 0, currentPage: page };
  }
}

/**
 * Fetch all blogs from API across all paginated pages.
 * Real-time dynamic fetch - automatically fetches across all paginated pages
 * with 5-minute memory caching to ensure fast 0ms navigation.
 */
export async function getBlogs(): Promise<BlogPost[]> {
  if (cachedAllBlogs && (Date.now() - cachedAllBlogs.timestamp < BLOG_CACHE_TTL_MS) && cachedAllBlogs.posts.length > 0) {
    return cachedAllBlogs.posts;
  }

  try {
    const firstPage = await getBlogsPage(1);
    const allPosts: BlogPost[] = [...firstPage.posts];

    if (firstPage.totalPages > 1) {
      const pageRequests = [];
      for (let p = 2; p <= firstPage.totalPages; p++) {
        pageRequests.push(getBlogsPage(p));
      }
      const pageResponses = await Promise.all(pageRequests);
      for (const pRes of pageResponses) {
        allPosts.push(...pRes.posts);
      }
    }

    if (allPosts.length === 0) {
      return cachedAllBlogs?.posts || [];
    }

    // Deduplicate by slug or id
    const seen = new Set<string>();
    const uniquePosts: BlogPost[] = [];
    for (const post of allPosts) {
      const identifier = post.slug || String(post.id);
      if (!seen.has(identifier)) {
        seen.add(identifier);
        uniquePosts.push(post);
      }
    }

    cachedAllBlogs = { posts: uniquePosts, timestamp: Date.now() };
    return uniquePosts;
  } catch (error) {
    console.warn('[Blog API] Network error fetching blogs:', error);
    return cachedAllBlogs?.posts || [];
  }
}

/**
 * Fetch a single blog by slug from API: GET /api/blogs/<slug>/
 * Features instant memory cache lookup & in-flight deduplication.
 */
export async function getBlogBySlug(slug: string): Promise<BlogPost | null> {
  if (!slug) return null;
  const cleanSlug = slug.trim().toLowerCase().replace(/^\/+/, '');

  // Only return from cache if post has actual content
  const cached = singleBlogCache.get(cleanSlug);
  if (cached && cached.post?.content && cached.post.content.trim().length > 0 && (Date.now() - cached.timestamp < BLOG_CACHE_TTL_MS)) {
    return cached.post;
  }

  if (pendingBlogFetches.has(cleanSlug)) {
    return pendingBlogFetches.get(cleanSlug)!;
  }

  const fetchPromise = (async (): Promise<BlogPost | null> => {
    try {
      const res = await apiClient(`/api/blogs/${encodeURIComponent(cleanSlug)}/`, {
        cacheTtl: BLOG_CACHE_TTL_MS,
        staleWhileRevalidate: false,
        persistCache: false,
        revalidate: true,
        silent: true,
      });

      if (!res.success || !res.data) {
        const mockFallback = MOCK_BLOG_POSTS.find(
          (m) => m.slug.toLowerCase().replace(/^\/+/, '') === cleanSlug
        );
        return mockFallback || null;
      }

      const rawObj = res.raw || {};
      const dataObj = res.data || {};
      const rawPost: ApiBlogPost =
        dataObj.blog ||
        dataObj.data ||
        rawObj.blog ||
        rawObj.data ||
        (dataObj.title ? dataObj : (rawObj.title ? rawObj : dataObj));

      if (!rawPost || !rawPost.title) {
        const mockFallback = MOCK_BLOG_POSTS.find(
          (m) => m.slug.toLowerCase().replace(/^\/+/, '') === cleanSlug
        );
        return mockFallback || null;
      }

      const mapped = mapApiBlogToBlogPost(rawPost);

      // If mapped post still has no content, try MOCK_BLOG_POSTS fallback
      if (!mapped.content || mapped.content.trim().length === 0) {
        const mockFallback = MOCK_BLOG_POSTS.find(
          (m) => m.slug.toLowerCase().replace(/^\/+/, '') === cleanSlug
        );
        if (mockFallback && mockFallback.content) {
          mapped.content = mockFallback.content;
          if (!mapped.faqs || mapped.faqs.length === 0) mapped.faqs = mockFallback.faqs;
          if (!mapped.keyTakeaways || mapped.keyTakeaways.length === 0) mapped.keyTakeaways = mockFallback.keyTakeaways;
        }
      }

      if (mapped.content && mapped.content.trim().length > 0) {
        singleBlogCache.set(cleanSlug, { post: mapped, timestamp: Date.now() });
        if (mapped.slug && mapped.slug.toLowerCase().replace(/^\/+/, '') !== cleanSlug) {
          singleBlogCache.set(mapped.slug.toLowerCase().replace(/^\/+/, ''), { post: mapped, timestamp: Date.now() });
        }
      }
      return mapped;
    } catch (error) {
      console.warn(`[Blog API] Network error fetching blog detail for '${slug}':`, error);
      const mockFallback = MOCK_BLOG_POSTS.find(
        (m) => m.slug.toLowerCase().replace(/^\/+/, '') === cleanSlug
      );
      return mockFallback || null;
    }
  })().finally(() => {
    pendingBlogFetches.delete(cleanSlug);
  });

  pendingBlogFetches.set(cleanSlug, fetchPromise);
  return fetchPromise;
}
