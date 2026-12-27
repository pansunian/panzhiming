import type { BlogPost } from '../types';

/**
 * 使用 Vercel Image Optimization 优化图片 URL
 * 
 * @param url 原始图片 URL (Notion/S3/Unsplash)
 * @param width 目标宽度 (根据 vercel.json 的 sizes 配置选择)
 * @param quality 图片质量 (1-100, 默认 75)
 */
export const optimizeImage = (url: string, width: number = 800, quality: number = 75): string => {
  if (!url) return '';

  // 本地静态资源直接显示。Vercel Image Optimization 处理本地 Notion 资源时在自定义域/CDN
  // 链路下不稳定，会导致图片 broken；构建期压缩会更适合这类图片。
  if (url.startsWith('/') || url.endsWith('.svg')) return url;
  
  // 开发环境下直接返回原图（因为 localhost 无法被 Vercel 优化代理访问）
  // 只有在部署到 Vercel 后，window.location.hostname 才会包含 vercel.app 或你的自定义域名
  const isLocal = typeof window !== 'undefined' && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');
  if (typeof window === 'undefined' || isLocal) return url;

  try {
    // 构建 Vercel 图片优化 URL
    // 格式: /_vercel/image?url={encodedUrl}&w={width}&q={quality}
    const encodedUrl = encodeURIComponent(url);
    return `/_vercel/image?url=${encodedUrl}&w=${width}&q=${quality}`;
  } catch (e) {
    return url;
  }
};

// The same illustration is used for cards, detail pages and social previews.
// With no display width, preserve the original URL for metadata.
export function blogCover(post?: BlogPost, width?: number): string {
  if (post?.slug === 'thinkppt-museum') return '/blog-covers/thinkppt-museum-v2.png';
  const source = post?.imageUrl || '';
  return width ? optimizeImage(source, width) : source;
}
