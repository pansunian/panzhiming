import { useArticleClick } from './TicketMotion';
import { useHistoryValue } from '../utils/pageHistory';
import React, { useMemo, useState } from 'react';
import { Link, NavLink as ArticleLink } from 'react-router-dom';
import { BlogPost, NavLink } from '../types';
import { DashedLine, Notch } from './TicketUI';
import { ArrowRight, Clock } from 'lucide-react';
import { blogCover } from '../utils/imageOptimizer';
import { InlineTicketNav } from './NavBar';
import { getBlogPath } from '../utils/routes';

interface Props {
  posts: BlogPost[];
  isHome?: boolean;
  showViewAll?: boolean;
  title?: string;
  logoUrl?: string;
  showPageNav?: boolean;
  navLinks?: NavLink[];
}

const BlogCard: React.FC<{ post: BlogPost; index: number; isHome: boolean }> = ({ post, index, isHome }) => {
    const onRead = useArticleClick(getBlogPath(post));
    const [isLoaded, setIsLoaded] = useState(false);
    
    // 博客列表图较小，使用 640px 足够（适配 Retina 屏）
    const coverSrc = blogCover(post, 640) || `https://picsum.photos/seed/${post.id}/500/300`;
    const readTime = post.readTime || '5 MIN';
    const coverWidth = isHome ? 'w-[clamp(88px,32%,120px)] sm:w-1/3' : 'w-36 sm:w-[38%]';
    const titleSize = isHome ? 'text-base sm:text-[15px]' : 'text-base sm:text-sm';

    return (
        <ArticleLink
            viewTransition
            onClick={onRead}
            to={getBlogPath(post)}
            data-reveal=""
            style={{ '--reveal-delay': `${Math.min(index % 4, 3) * 45}ms` } as React.CSSProperties}
            className="article-ticket motion-card relative w-full h-32 group cursor-pointer block"
        >
            <div className="w-full h-full flex items-stretch">
                <div className={`ticket-cover ticket-notch-r-sm h-full relative overflow-hidden rounded-l-sm bg-stone-200 shrink-0 ${coverWidth}`}>
                    <img
                        src={coverSrc}
                        alt={post.title}
                        loading="lazy"
                        decoding="async"
                        onLoad={() => setIsLoaded(true)}
                        className={`motion-card-media w-full h-full object-cover ${isHome ? '' : 'blog-list-cover'} ${isLoaded ? 'opacity-100' : 'opacity-0'}`}
                    />
                </div>
                
                <div className="ticket-copy ticket-notch-l-jagged-r min-w-0 flex-grow h-full bg-paper p-3 sm:p-4 flex flex-col relative rounded-r-none border-r border-stone-200/50">
                    <div className="flex justify-between items-center mb-1">
                            <span className="font-mono text-[9px] text-stone-400 uppercase tracking-widest">#{post.category}</span>
                            <span className="font-mono text-[9px] text-stone-500 font-bold">{post.date}</span>
                    </div>
                    <div className="flex-grow flex flex-col justify-center mb-1 pr-0 sm:pr-1">
                        <h3 className={`font-serif font-medium text-ink leading-tight mb-1 group-hover:text-brand-accent transition-colors line-clamp-2 ${titleSize}`}>{post.title}</h3>
                        <p className="font-serif text-[10px] sm:text-xs text-stone-500 leading-snug line-clamp-1 opacity-80">{post.excerpt}</p>
                    </div>
                    <div className="mt-auto pt-2 border-t border-stone-100 flex items-end justify-between pr-2">
                        <div className="flex min-w-0 items-center gap-1.5 font-mono text-[8px] uppercase tracking-widest text-stone-500">
                            <Clock size={10} className="shrink-0 text-stone-300" strokeWidth={1.8} />
                            <span className="truncate font-bold text-stone-500">{readTime}</span>
                        </div>
                        <span className="font-mono text-[8px] text-stone-300">NO.{String(index + 1).padStart(3, '0')}</span>
                    </div>
                </div>
            </div>
        </ArticleLink>
    );
};

export const BlogSection: React.FC<Props> = ({ posts, showViewAll, title = "文章", logoUrl, showPageNav, navLinks, isHome = false }) => {
  const [selectedCategory, setSelectedCategory] = useHistoryValue<string>('category', 'ALL');

  const categories = useMemo(() => {
    const list = Array.from(new Set(posts.map((post) => post.category?.trim()).filter(Boolean) as string[]));
    return list;
  }, [posts]);

  const filteredPosts = useMemo(() => {
    if (isHome || selectedCategory === 'ALL') return posts;
    return posts.filter((post) => post.category?.trim() === selectedCategory);
  }, [isHome, posts, selectedCategory]);

  return (
    <section className="page-enter-soft scroll-mt-12 w-full">
      {showPageNav && (
        <div className="mb-10">
          <div className="relative z-40">
            <div className="ticket-nav-sheet absolute inset-0 bg-paper sm:bg-paper/95 pointer-events-none" aria-hidden="true" />
            <div className="relative px-4 pt-[calc(env(safe-area-inset-top,0px)+1rem)] pb-6">
              <InlineTicketNav logoUrl={logoUrl} navLinks={navLinks} />
              <div className="mt-3 border-t border-dashed border-stone-300/70" />
            </div>
          </div>
        </div>
      )}
      <div className="flex items-end justify-between mb-6 px-2">
         <div className="flex items-end gap-3">
             {isHome ? (
                 <h2 className="font-serif text-[1.35rem] font-medium leading-tight text-ink">{title}</h2>
             ) : (
                 <h1 className="font-serif text-[1.35rem] font-medium leading-tight text-ink">{title}</h1>
             )}
             <span className="font-mono text-xs text-stone-500 mb-1">/ BLOG</span>
         </div>
         {showViewAll && (
             <Link to="/blog" className="inline-flex items-center gap-1 font-mono text-[10px] text-stone-400 hover:text-ink transition-colors pb-1">
                 更多文章 <ArrowRight size={10} />
             </Link>
         )}
      </div>

      {!isHome && categories.length > 1 && (
        <div className="mb-6 flex flex-wrap gap-2 px-2" role="group" aria-label="按分类筛选文章">
          <button
            type="button"
            aria-pressed={selectedCategory === 'ALL'}
            onClick={() => setSelectedCategory('ALL')}
            className={`rounded-full border px-3 py-1 font-serif text-xs transition-all duration-150 active:scale-[0.97] ${
              selectedCategory === 'ALL'
                ? 'border-ink bg-ink text-paper'
                : 'border-stone-300/80 bg-paper/70 text-stone-600 hover:border-brand-accent hover:text-ink'
            }`}
          >
            全部 ({posts.length})
          </button>
          {categories.map((category) => {
            const active = selectedCategory === category;
            return (
              <button
                key={category}
                type="button"
                aria-pressed={active}
                onClick={() => setSelectedCategory(category)}
                className={`rounded-full border px-3 py-1 font-serif text-xs transition-all duration-150 active:scale-[0.97] ${
                  active
                    ? 'border-ink bg-ink text-paper'
                    : 'border-stone-300/80 bg-paper/70 text-stone-600 hover:border-brand-accent hover:text-ink'
                }`}
              >
                #{category}
              </button>
            );
          })}
        </div>
      )}

      <div key={isHome ? 'home' : selectedCategory} className={`flex flex-col gap-6 w-full ${!isHome ? 'filter-fade-enter' : ''}`}>
        {filteredPosts.map((post) => <BlogCard key={post.id} post={post} index={posts.indexOf(post)} isHome={isHome} />)}
      </div>
    </section>
  );
};
