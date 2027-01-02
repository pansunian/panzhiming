import type { BlogPost } from '../types';

// Notion assets are compressed at sync time. The OSS site serves them directly.
// Only a Vercel preview provides the optional remote image endpoint.
export const optimizeImage = (url: string, width = 800, quality = 75): string => {
  if (!url) return '';
  if (typeof window === 'undefined' || !window.location.hostname.endsWith('.vercel.app') ||
      !/^https?:\/\//i.test(url) || url.endsWith('.svg')) return url;
  return `/_vercel/image?url=${encodeURIComponent(url)}&w=${width}&q=${quality}`;
};

// The same illustration is used for cards, detail pages and social previews.
// With no display width, preserve the original URL for metadata.
export function blogCover(post?: BlogPost, width?: number): string {
  if (post?.slug === 'thinkppt-museum') return '/blog-covers/thinkppt-museum-v2.png';
  const source = post?.imageUrl || '';
  return width ? optimizeImage(source, width) : source;
}
