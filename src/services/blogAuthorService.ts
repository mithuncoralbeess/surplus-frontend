import { AuthorSocialLinks, BlogPost, MOCK_BLOG_POSTS } from '../data/blogData';
import { getAuthorSlug } from '../lib/slugs';
import { getBlogs } from './blogService';

export interface BlogAuthorProfile {
  slug: string;
  name: string;
  role: string;
  avatar: string;
  bio: string;
  socials?: AuthorSocialLinks;
  postCount: number;
  categories: string[];
  latestPublishedAt: string;
  posts: BlogPost[];
}

const DEFAULT_AUTHOR_NAME = 'Surplus Market Team';
const DEFAULT_AUTHOR_ROLE = 'Supply Chain Specialist';

function buildAuthorBio(role: string, categories: string[]): string {
  const cleanRole = role || DEFAULT_AUTHOR_ROLE;
  if (categories.length > 0) {
    const topicList = categories.slice(0, 3).join(', ');
    return `${cleanRole} covering ${topicList}, supply chain optimization, excess inventory liquidation, and circular economy strategies across the GCC and international B2B markets.`;
  }
  return `${cleanRole} specializing in supply chain optimization, secondary B2B market trends, and circular economy liquidations across the GCC and international markets.`;
}

function getTimestamp(dateStr?: string): number {
  if (!dateStr) return 0;
  const parsed = new Date(dateStr).getTime();
  return Number.isNaN(parsed) ? 0 : parsed;
}

export function aggregateBlogAuthors(posts: BlogPost[]): BlogAuthorProfile[] {
  const authorMap = new Map<
    string,
    {
      slug: string;
      name: string;
      role: string;
      avatar: string;
      bio: string;
      socials: AuthorSocialLinks;
      categories: Set<string>;
      posts: BlogPost[];
    }
  >();

  // Sort newest-first so the most recently updated author details take precedence
  const orderedPosts = [...posts].sort(
    (a, b) => getTimestamp(b.publishedAt) - getTimestamp(a.publishedAt)
  );

  for (const post of orderedPosts) {
    const rawName = post.author?.name?.trim() || DEFAULT_AUTHOR_NAME;
    const rawRole = post.author?.role?.trim() || DEFAULT_AUTHOR_ROLE;
    const rawAvatar = post.author?.avatar?.trim() || '';
    const rawBio = post.author?.bio?.trim() || '';
    const rawSocials = post.author?.socials || {};
    const slug = getAuthorSlug(rawName);

    let entry = authorMap.get(slug);
    if (!entry) {
      entry = {
        slug,
        name: rawName,
        role: rawRole,
        avatar: rawAvatar,
        bio: rawBio,
        socials: { ...rawSocials },
        categories: new Set<string>(),
        posts: [],
      };
      authorMap.set(slug, entry);
    } else {
      if (!entry.avatar && rawAvatar) {
        entry.avatar = rawAvatar;
      }
      if (!entry.bio && rawBio) {
        entry.bio = rawBio;
      }
      if (entry.role === DEFAULT_AUTHOR_ROLE && rawRole && rawRole !== DEFAULT_AUTHOR_ROLE) {
        entry.role = rawRole;
      }
      (['linkedin', 'facebook', 'instagram', 'twitter', 'youtube', 'website'] as const).forEach(
        (key) => {
          if (!entry!.socials[key] && rawSocials[key]) {
            entry!.socials[key] = rawSocials[key];
          }
        }
      );
    }

    if (post.category?.trim()) {
      entry.categories.add(post.category.trim());
    }
    entry.posts.push(post);
  }

  return Array.from(authorMap.values())
    .map((entry) => {
      const sortedPosts = [...entry.posts].sort(
        (a, b) => getTimestamp(b.publishedAt) - getTimestamp(a.publishedAt)
      );
      const categories = Array.from(entry.categories);
      const hasSocials = Object.values(entry.socials).some(Boolean);
      return {
        slug: entry.slug,
        name: entry.name,
        role: entry.role,
        avatar: entry.avatar,
        bio: entry.bio || buildAuthorBio(entry.role, categories),
        ...(hasSocials ? { socials: entry.socials } : {}),
        postCount: sortedPosts.length,
        categories,
        latestPublishedAt: sortedPosts[0]?.publishedAt || '',
        posts: sortedPosts,
      };
    })
    .sort((a, b) => {
      if (b.postCount !== a.postCount) {
        return b.postCount - a.postCount;
      }
      return a.name.localeCompare(b.name);
    });
}

export async function getBlogAuthors(): Promise<BlogAuthorProfile[]> {
  const livePosts = await getBlogs();
  const sourcePosts = livePosts.length > 0 ? livePosts : MOCK_BLOG_POSTS;
  return aggregateBlogAuthors(sourcePosts);
}

export async function getBlogAuthorBySlug(slug: string): Promise<BlogAuthorProfile | null> {
  if (!slug) return null;
  const normalizedTarget = getAuthorSlug(decodeURIComponent(slug));
  const authors = await getBlogAuthors();
  return authors.find((author) => author.slug === normalizedTarget) || null;
}
