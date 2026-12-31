import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, useParams, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { BlogPost, NavLink, PhotoGroup } from '../types';
import { DashedLine, Notch, TicketFooter } from './TicketUI';
import { InlineTicketNav } from './NavBar';
import { ArrowUp, Clock, Camera, Loader2, Bookmark as BookmarkIcon, ChevronLeft, ChevronRight, ExternalLink, FileText, X, ZoomIn, ZoomOut } from 'lucide-react';
import { ArticleLink, describeLink, WebLinkMark } from './ArticleLinks';
import { ArticleComments } from './ArticleComments';
import { ManualContact, readManualContact } from './ManualContact';
import { blogCover, optimizeImage } from '../utils/imageOptimizer';
import { getBlogPath } from '../utils/routes';
import { mockNotionBlocks, mockPageImages } from '../data/mockData';

interface DetailViewProps {
  initialContent?: { content: any[]; images?: GalleryImage[] };
  items: (BlogPost | PhotoGroup)[];
  type: 'blog' | 'gallery';
  logoUrl?: string;
  forceId?: string;
  forceFresh?: boolean;
  indexLoading?: boolean;
  contentVersion: string | null;
  navLinks?: NavLink[];
  allPosts?: BlogPost[];
}

interface GalleryImage {
    url: string;
    caption: string;
}

const titleSegmenter = typeof Intl.Segmenter === 'function'
    ? new Intl.Segmenter('zh-CN', { granularity: 'word' })
    : null;

// 手机优先保留短词，不把整句锁在同一行。分词器偶尔会把词尾单独切出。
function titleWords(title: string) {
    if (!titleSegmenter) return title;
    const words = Array.from(titleSegmenter.segment(title), item => item.segment);
    const single = /^[\u3400-\u9fff]$/;
    const short = /^[\u3400-\u9fff]{2,3}$/;
    const parts: React.ReactNode[] = [];
    for (let i = 0; i < words.length; i++) {
        let word = words[i];
        const afterStop = single.test(word) && /^[，：；！？。｜“「《]$/.test(words[i - 1]);
        const suffix = short.test(word) && (!words[i + 2] || short.test(words[i + 2]) ||
            /^[，。！？、”」》]$/.test(words[i + 2]));
        if ((afterStop || suffix) && single.test(words[i + 1])) word += words[++i];
        parts.push(/^[\u3400-\u9fff]{2,4}$/.test(word)
            ? <span key={i} className="max-sm:whitespace-nowrap">{word}</span>
            : word);
    }
    return parts;
}

function ArticleTitle({ title }: { title: string }) {
    const ref = useRef<HTMLHeadingElement>(null);
    useEffect(() => {
        const heading = ref.current!;
        const fit = () => {
            heading.style.removeProperty('letter-spacing');
            if (!heading.clientWidth) return;

            // 用实际字体测量整行。最多收紧一个全角字符的宽度，长标题保留正常字距。
            heading.style.whiteSpace = 'nowrap';
            const excess = heading.scrollWidth - heading.clientWidth;
            heading.style.removeProperty('white-space');
            const em = parseFloat(getComputedStyle(heading).fontSize);
            const tracking = (excess + 0.5) / Math.max(1, Array.from(title).length - 1);
            if (excess > 0 && excess <= em && tracking <= em * 0.055) {
                heading.style.letterSpacing = `-${tracking}px`;
            }
        };
        // 单行与多行切换会改变标题自身高度，只监听外部尺寸和字体变化。
        fit();
        window.addEventListener('resize', fit);
        document.fonts.addEventListener('loadingdone', fit);
        return () => {
            window.removeEventListener('resize', fit);
            document.fonts.removeEventListener('loadingdone', fit);
        };
    }, [title]);

    return (
        <h1 ref={ref} className="font-serif font-medium text-ink mb-2 text-[22px] leading-[1.42] [line-break:strict] [overflow-wrap:break-word] text-justify sm:text-2xl sm:leading-snug md:text-xl">
            {titleWords(title)}
        </h1>
    );
}

// Notion 颜色映射（语义类名，配合 index.css 自动适配日夜模式）
const COLOR_MAP: Record<string, string> = {
    'gray': 'text-stone-400',
    'brown': 'notion-text-brown',
    'orange': 'notion-text-orange',
    'yellow': 'notion-text-yellow',
    'green': 'notion-text-green',
    'blue': 'notion-text-blue',
    'purple': 'notion-text-purple',
    'pink': 'notion-text-pink',
    'red': 'notion-text-red',
    'gray_background': 'notion-bg-gray px-1 rounded-sm',
    'brown_background': 'notion-bg-brown px-1 rounded-sm',
    'orange_background': 'notion-bg-orange px-1 rounded-sm',
    'yellow_background': 'notion-bg-yellow px-1 rounded-sm',
    'green_background': 'notion-bg-green px-1 rounded-sm',
    'blue_background': 'notion-bg-blue px-1 rounded-sm',
    'purple_background': 'notion-bg-purple px-1 rounded-sm',
    'pink_background': 'notion-bg-pink px-1 rounded-sm',
    'red_background': 'notion-bg-red px-1 rounded-sm',
};


// 富文本渲染组件
const RichText: React.FC<{ content: any[] }> = ({ content }) => {
    if (!content) return null;
    return (
        <>
            {content.map((part, i) => {
                const { annotations = {}, text, href, type, mention } = part;
                const url = type === 'mention' ? mention?.url || href : href;
                let className = "";
                if (annotations.bold) className += " font-bold";
                if (annotations.italic) className += " italic";
                if (annotations.underline && !url) className += " underline";
                if (annotations.strikethrough) className += " line-through";
                if (annotations.code) className += " notion-inline-code font-mono bg-stone-100 px-1.5 py-0.5 rounded text-[0.9em]";
                if (annotations.color && COLOR_MAP[annotations.color]) className += ` ${COLOR_MAP[annotations.color]}`;

                const element = url ? (
                    <ArticleLink key={i} href={url} text={text} className={className} />
                ) : (
                    <span key={i} className={className}>{text}</span>
                );
                return element;
            })}
        </>
    );
};

// 品牌 Logo 组件，带加载失败回退
const BrandLogo: React.FC<{ src: string, alt: string, hClass: string, fallback: string }> = ({ src, alt, hClass, fallback }) => {
    const [hasError, setHasError] = useState(false);
    if (hasError) return <span className="font-sans font-bold italic text-[10px] text-[#111212]">{fallback}</span>;
    return (
        <img 
            src={src} 
            className={`${hClass} w-auto opacity-90 brightness-0 inline-block align-middle select-none`} 
            alt={alt} 
            onError={() => setHasError(true)}
        />
    );
};

const BrandLabel: React.FC<{ deviceString: string }> = ({ deviceString }) => {
    const s = deviceString.toLowerCase();
    
    // Apple Logo: 22px
    if (s.includes('apple') || s.includes('iphone')) {
        return <BrandLogo src="/fonts/apple.svg" alt="Apple" hClass="h-[22px]" fallback="Apple" />;
    }
    // Sony Logo: 横版，保持 8px
    if (s.includes('sony')) {
        return <BrandLogo src="/fonts/logo-sony.svg" alt="Sony" hClass="h-[8px]" fallback="SONY" />;
    }

    // 其他品牌文字回退样式
    if (s.includes('canon')) return <span className="font-sans font-normal italic text-[10px] text-[#111212]">Canon</span>;
    if (s.includes('nikon')) return <span className="font-sans font-normal italic tracking-tighter uppercase text-[11px] text-[#111212]">NIKON</span>;
    if (s.includes('fuji')) return <span className="font-sans font-normal uppercase tracking-widest text-[9px] text-[#111212]">FUJIFILM</span>;
    if (s.includes('leica')) return <span className="font-serif font-bold italic text-[11px] text-[#111212]">Leica</span>;
    
    return <span className="font-mono font-normal uppercase text-[9px] text-[#737674]">{deviceString.split(' ')[0] || 'SCAN'}</span>;
};

const parseCaptionData = (caption: string) => {
    if (!caption) return { device: '', date: '', locationMain: '', locationSub: '' };
    const parts = caption.split(/\||｜/).map(s => s.trim()).filter(Boolean);
    let device = '', date = '', others = [];
    const deviceKeywords = ['SONY', 'Sony', 'Canon', 'Nikon', 'Fuji', 'Leica', 'Apple', 'iPhone'];
    const dateRegex = /(\d{4}.*\d{1,2}.*\d{1,2})/;
    parts.forEach(part => {
        if (!device && deviceKeywords.some(k => part.toLowerCase().includes(k.toLowerCase()))) device = part;
        else if (!date && dateRegex.test(part)) date = part;
        else others.push(part);
    });
    return { device, date, locationMain: others[0] || '', locationSub: others.slice(1).join(' · ') };
};


const LinkPreviewCard: React.FC<{ url: string; caption?: any[]; variant?: 'bookmark' | 'embed' | 'link_preview' | 'file'; title?: string }> = ({ url, caption, variant = 'bookmark', title }) => {
    const link = describeLink(url, title);
    const Icon = variant === 'file' ? FileText : BookmarkIcon;
    const label = !title && !link.brand && link.host ? link.host : link.label;
    return (
        <figure className="my-5 first:mt-0">
            <a href={url} target="_blank" rel="noopener noreferrer" className="content-link flex items-center gap-3 rounded-md border border-ink/15 bg-paper-dark/50 px-3 py-2.5 hover:border-ink/35 hover:bg-paper-dark/80">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center text-base" aria-hidden="true">
                    {link.isWeb && (link.brand || variant !== 'file') ? <WebLinkMark brand={link.brand} /> : <Icon size={15} />}
                </span>
                <span className="min-w-0 flex-1 break-words text-[14px] leading-snug">
                    {label}
                    {link.host && label !== link.host && <small className="block font-mono text-[10px] text-stone-600">{link.host}</small>}
                </span>
                <ExternalLink size={13} aria-hidden="true" className="shrink-0 text-stone-500" />
            </a>
            {!!caption?.length && <figcaption className="mt-1 px-1 text-[12px] leading-normal text-stone-600"><RichText content={caption} /></figcaption>}
        </figure>
    );
};

const getNotionCalloutBg = (color?: string) => {
    const backgrounds: Record<string, string> = {
        gray_background: 'notion-callout-gray',
        brown_background: 'notion-callout-brown',
        orange_background: 'notion-callout-orange',
        yellow_background: 'notion-callout-yellow',
        green_background: 'notion-callout-green',
        blue_background: 'notion-callout-blue',
        purple_background: 'notion-callout-purple',
        pink_background: 'notion-callout-pink',
        red_background: 'notion-callout-red',
    };

    return backgrounds[color || ''] || 'notion-callout-default';
};

const isAboutLikePost = (post?: BlogPost) => {
    const category = post?.category?.toLowerCase() || '';
    const title = post?.title || '';
    return category.includes('about') || title.includes('关于') || title.toLowerCase().includes('about') || title.includes('说明书');
};

const getRelatedPosts = (current: BlogPost | undefined, allPosts: BlogPost[] = [], limit = 3) => {
    if (!current) return [];

    const currentTags = new Set((current.tags || []).map((tag) => tag.toLowerCase()));
    const postMap = new Map(allPosts.map((post) => [post.id, post]));
    const selected = new Map<string, BlogPost>();

    for (const id of current.relatedPostIds || []) {
        const post = postMap.get(id);
        if (post && post.id !== current.id) selected.set(post.id, post);
    }

    if (isAboutLikePost(current)) return Array.from(selected.values()).slice(0, limit);

    const candidates = allPosts
        .filter((post) => post.id !== current.id && !selected.has(post.id) && !isAboutLikePost(post))
        .map((post) => {
            const sharedTags = (post.tags || []).filter((tag) => currentTags.has(tag.toLowerCase())).length;
            const sameCategory = post.category && current.category && post.category === current.category;
            const score = (sameCategory ? 4 : 0) + sharedTags * 3 + (post.featured ? 1 : 0);
            return { post, score };
        })
        .sort((a, b) => {
            if (b.score !== a.score) return b.score - a.score;
            return (b.post.lastEditedTime || b.post.date || '').localeCompare(a.post.lastEditedTime || a.post.date || '');
        });

    for (const candidate of candidates) {
        selected.set(candidate.post.id, candidate.post);
        if (selected.size >= limit) break;
    }

    return Array.from(selected.values()).slice(0, limit);
};

const RelatedPosts: React.FC<{ posts: BlogPost[] }> = ({ posts }) => {
    if (!posts.length) return null;

    return (
        <div className="mt-12 border-t border-dashed border-stone-300/60 pt-7">
            <div className="mb-5 flex items-end justify-between">
                <div>
                    <p className="font-mono text-[8px] uppercase tracking-[0.24em] text-stone-400">Related Archive</p>
                    <h2 className="mt-1 font-serif text-lg font-medium leading-tight text-ink">相关档案</h2>
                </div>
                <span className="font-mono text-[8px] uppercase tracking-[0.18em] text-stone-300">NO. NEXT</span>
            </div>
            <div className="flex flex-col gap-3">
                {posts.map((post, index) => {
                    const coverSrc = blogCover(post, 360);
                    return (
                        <Link key={post.id} to={getBlogPath(post)} className="motion-card group flex min-h-[86px] overflow-hidden border border-stone-200/80 bg-paper-dark hover:bg-stone-100">
                            <div className="w-[88px] shrink-0 bg-stone-100">
                                {coverSrc ? (
                                    <img src={coverSrc} alt={post.title} loading="lazy" decoding="async" className="motion-card-media h-full w-full object-cover" />
                                ) : (
                                    <div className="flex h-full items-center justify-center font-mono text-[8px] uppercase tracking-widest text-stone-300">Archive</div>
                                )}
                            </div>
                            <div className="min-w-0 flex-1 px-3 py-2.5">
                                <div className="mb-1.5 flex items-center justify-between gap-2 font-mono text-[8px] uppercase tracking-widest text-stone-400">
                                    <span className="truncate">#{post.category || 'Blog'}</span>
                                    <span className="shrink-0">0{index + 1}</span>
                                </div>
                                <h3 className="line-clamp-2 font-serif text-[15px] font-medium leading-snug text-ink transition-colors group-hover:text-brand-accent">{post.title}</h3>
                                {post.excerpt && <p className="mt-1 line-clamp-1 font-sans text-[11px] leading-snug text-stone-500">{post.excerpt}</p>}
                            </div>
                        </Link>
                    );
                })}
            </div>
        </div>
    );
};

const GalleryLightbox: React.FC<{
    images: GalleryImage[];
    activeIndex: number;
    onClose: () => void;
    onChange: (nextIndex: number) => void;
}> = ({ images, activeIndex, onClose, onChange }) => {
    const current = images[activeIndex];
    const parsed = parseCaptionData(current?.caption || '');
    const fullSrc = optimizeImage(current?.url || '', 1800);
    const touchStartRef = useRef<{ x: number; y: number } | null>(null);
    const dragAxisRef = useRef<'x' | 'y' | null>(null);
    const pinchRef = useRef<{ dist: number; startScale: number } | null>(null);
    const panStartRef = useRef<{ x: number; y: number; origX: number; origY: number } | null>(null);
    const lastTapRef = useRef<number>(0);
    const imgStageRef = useRef<HTMLDivElement | null>(null);
    const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
    const [isDragging, setIsDragging] = useState(false);
    const [zoomScale, setZoomScale] = useState(1);
    const [panOffset, setPanOffset] = useState({ x: 0, y: 0 });
    const [isPanning, setIsPanning] = useState(false);

    const clampPan = (x: number, y: number, scale: number) => {
        const rect = imgStageRef.current?.getBoundingClientRect();
        if (!rect || scale <= 1) return { x: 0, y: 0 };
        const maxX = ((scale - 1) * rect.width) / 2;
        const maxY = ((scale - 1) * rect.height) / 2;
        return {
            x: Math.max(-maxX, Math.min(maxX, x)),
            y: Math.max(-maxY, Math.min(maxY, y)),
        };
    };

    const resetZoom = () => {
        setZoomScale(1);
        setPanOffset({ x: 0, y: 0 });
        setIsPanning(false);
    };

    const toggleZoomAtPoint = (clientX: number, clientY: number) => {
        if (zoomScale > 1.05) {
            resetZoom();
            return;
        }
        const nextScale = 2.2;
        const rect = imgStageRef.current?.getBoundingClientRect();
        if (rect) {
            const relX = clientX - (rect.left + rect.width / 2);
            const relY = clientY - (rect.top + rect.height / 2);
            setZoomScale(nextScale);
            setPanOffset(clampPan(-relX * (nextScale - 1), -relY * (nextScale - 1), nextScale));
        } else {
            setZoomScale(nextScale);
            setPanOffset({ x: 0, y: 0 });
        }
    };

    useEffect(() => {
        resetZoom();
    }, [activeIndex]);

    const dialogRef = useRef<HTMLDivElement>(null);
    const closeRef = useRef<HTMLButtonElement>(null);
    useEffect(() => {
        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        closeRef.current?.focus({ preventScroll: true });
        return () => { document.body.style.overflow = previousOverflow; };
    }, []);

    useEffect(() => {
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Tab' && dialogRef.current) {
                const controls = Array.from(dialogRef.current.querySelectorAll('button:not(:disabled)'))
                    .filter((el): el is HTMLButtonElement => el instanceof HTMLButtonElement && el.getClientRects().length > 0);
                const first = controls[0];
                const last = controls[controls.length - 1];
                if (!dialogRef.current.contains(document.activeElement) ||
                    document.activeElement === (event.shiftKey ? first : last)) {
                    event.preventDefault();
                    (event.shiftKey ? last : first)?.focus({ preventScroll: true });
                }
            }
            if (event.key === 'Escape') {
                if (zoomScale > 1.05) resetZoom();
                else onClose();
            }
            if (event.key === 'ArrowLeft' && images.length > 1) {
                onChange((activeIndex - 1 + images.length) % images.length);
            }
            if (event.key === 'ArrowRight' && images.length > 1) {
                onChange((activeIndex + 1) % images.length);
            }
        };
        document.addEventListener('keydown', onKeyDown);
        return () => {
            document.removeEventListener('keydown', onKeyDown);
        };
    }, [activeIndex, images.length, onChange, onClose, zoomScale]);

    useEffect(() => {
        if (images.length <= 1) return;
        const neighborIndices = [
            (activeIndex - 1 + images.length) % images.length,
            (activeIndex + 1) % images.length,
        ];
        neighborIndices.forEach((idx) => {
            const url = images[idx]?.url;
            if (!url) return;
            const img = new Image();
            img.decoding = 'async';
            img.src = optimizeImage(url, 1800);
        });
    }, [activeIndex, images]);

    if (!current) return null;

    const isZoomed = zoomScale > 1.05;
    const downProgress = Math.min(1, Math.max(0, dragOffset.y) / 260);
    const backdropOpacity = Math.max(0.28, 0.94 - downProgress * 0.66);
    const figureScale = 1 - downProgress * 0.14;

    return createPortal(
        <div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-label="全屏查看摄影作品"
            className="fixed inset-0 z-[100] flex flex-col items-center justify-center p-0 backdrop-blur-sm touch-none sm:p-6"
            style={{
                backgroundColor: `rgba(17, 18, 18, ${backdropOpacity})`,
                transition: isDragging ? 'none' : 'background-color 260ms ease',
            }}
            onClick={() => {
                if (isZoomed) resetZoom();
                else onClose();
            }}
            onTouchStart={(e) => {
                if (e.touches.length === 2) {
                    const dist = Math.hypot(
                        e.touches[0].clientX - e.touches[1].clientX,
                        e.touches[0].clientY - e.touches[1].clientY
                    );
                    pinchRef.current = { dist, startScale: zoomScale };
                    touchStartRef.current = null;
                    panStartRef.current = null;
                    setIsDragging(false);
                    setIsPanning(true);
                    return;
                }
                if (e.touches.length !== 1) return;
                if (isZoomed) {
                    panStartRef.current = {
                        x: e.touches[0].clientX,
                        y: e.touches[0].clientY,
                        origX: panOffset.x,
                        origY: panOffset.y,
                    };
                    setIsPanning(true);
                    return;
                }
                touchStartRef.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
                dragAxisRef.current = null;
                setIsDragging(true);
            }}
            onTouchMove={(e) => {
                if (e.touches.length === 2 && pinchRef.current) {
                    const dist = Math.hypot(
                        e.touches[0].clientX - e.touches[1].clientX,
                        e.touches[0].clientY - e.touches[1].clientY
                    );
                    const nextScale = Math.max(1, Math.min(3, pinchRef.current.startScale * (dist / Math.max(1, pinchRef.current.dist))));
                    setZoomScale(nextScale);
                    setPanOffset((prev) => clampPan(prev.x, prev.y, nextScale));
                    return;
                }
                if (e.touches.length !== 1) return;
                if (isZoomed && panStartRef.current) {
                    const dx = e.touches[0].clientX - panStartRef.current.x;
                    const dy = e.touches[0].clientY - panStartRef.current.y;
                    setPanOffset(clampPan(panStartRef.current.origX + dx, panStartRef.current.origY + dy, zoomScale));
                    return;
                }
                const start = touchStartRef.current;
                if (!start) return;
                const dx = e.touches[0].clientX - start.x;
                const dy = e.touches[0].clientY - start.y;
                if (!dragAxisRef.current && (Math.abs(dx) > 8 || Math.abs(dy) > 8)) {
                    dragAxisRef.current = Math.abs(dy) > Math.abs(dx) ? 'y' : 'x';
                }
                if (dragAxisRef.current === 'y') {
                    const dampedY = dy > 0 ? dy : dy * 0.25;
                    setDragOffset({ x: 0, y: dampedY });
                } else if (dragAxisRef.current === 'x' && images.length > 1) {
                    setDragOffset({ x: dx * 0.62, y: 0 });
                }
            }}
            onTouchEnd={(e) => {
                if (pinchRef.current) {
                    if (e.touches.length < 2) {
                        pinchRef.current = null;
                        setIsPanning(false);
                        if (zoomScale < 1.08) resetZoom();
                    }
                    return;
                }
                if (panStartRef.current) {
                    panStartRef.current = null;
                    setIsPanning(false);
                    return;
                }
                const axis = dragAxisRef.current;
                const { x, y } = dragOffset;
                touchStartRef.current = null;
                dragAxisRef.current = null;
                setIsDragging(false);
                if (axis === 'y' && y > 92) {
                    onClose();
                    return;
                }
                if (axis === 'x' && images.length > 1 && Math.abs(x) > 42) {
                    onChange(x > 0 ? (activeIndex - 1 + images.length) % images.length : (activeIndex + 1) % images.length);
                }
                setDragOffset({ x: 0, y: 0 });
            }}
            onTouchCancel={() => {
                pinchRef.current = null;
                panStartRef.current = null;
                touchStartRef.current = null;
                dragAxisRef.current = null;
                setIsDragging(false);
                setIsPanning(false);
                setDragOffset({ x: 0, y: 0 });
            }}
        >
            <div
                className="fixed top-[calc(env(safe-area-inset-top,0px)+0.85rem)] left-4 right-4 z-20 flex items-center justify-between text-[#f1f0ec]/85 transition-opacity duration-200 sm:left-6 sm:right-6"
                style={{ opacity: Math.max(0.2, 1 - downProgress * 1.4) }}
                onClick={(e) => e.stopPropagation()}
            >
                <div className="flex items-center gap-3">
                    <span className="font-mono text-[11px] tracking-[0.2em]">
                        {String(activeIndex + 1).padStart(2, '0')} / {String(images.length).padStart(2, '0')}
                    </span>
                    {isZoomed && (
                        <button
                            type="button"
                            onClick={resetZoom}
                            className="rounded-full border border-white/20 bg-black/35 px-2.5 py-0.5 font-mono text-[10px] tracking-[0.12em] text-[#f1f0ec]/90 transition-colors hover:bg-white/15"
                        >
                            {zoomScale.toFixed(1)}× · 还原
                        </button>
                    )}
                </div>
                <div className="flex items-center gap-2">
                    <button
                        type="button"
                        onClick={() => {
                            if (isZoomed) resetZoom();
                            else {
                                setZoomScale(2.2);
                                setPanOffset({ x: 0, y: 0 });
                            }
                        }}
                        aria-label={isZoomed ? '还原图片尺寸' : '放大查看细节'}
                        className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-black/30 text-[#f1f0ec] transition-colors hover:bg-white/15"
                    >
                        {isZoomed ? <ZoomOut size={17} /> : <ZoomIn size={17} />}
                    </button>
                    <button
                        type="button"
                        onClick={onClose}
                        ref={closeRef}
                        aria-label="关闭大图"
                        className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-black/30 text-[#f1f0ec] transition-colors hover:bg-white/15"
                    >
                        <X size={18} />
                    </button>
                </div>
            </div>

            {images.length > 1 && (
                <>
                    <button
                        type="button"
                        aria-label="上一张"
                        onClick={(e) => { e.stopPropagation(); onChange((activeIndex - 1 + images.length) % images.length); }}
                        className="fixed left-3 top-1/2 z-20 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/15 bg-black/40 text-[#f1f0ec] transition-colors hover:bg-white/15 sm:left-5 sm:flex"
                    >
                        <ChevronLeft size={20} />
                    </button>
                    <button
                        type="button"
                        aria-label="下一张"
                        onClick={(e) => { e.stopPropagation(); onChange((activeIndex + 1) % images.length); }}
                        className="fixed right-3 top-1/2 z-20 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/15 bg-black/40 text-[#f1f0ec] transition-colors hover:bg-white/15 sm:right-5 sm:flex"
                    >
                        <ChevronRight size={20} />
                    </button>
                </>
            )}

            <figure
                className="flex max-h-[92dvh] w-screen max-w-none flex-col items-center will-change-transform sm:max-h-[92vh] sm:w-auto sm:max-w-[94vw]"
                style={{
                    transform: `translate3d(${dragOffset.x}px, ${dragOffset.y}px, 0) scale(${figureScale})`,
                    transition: isDragging ? 'none' : 'transform 280ms cubic-bezier(0.22, 1, 0.36, 1)',
                }}
                onClick={(e) => e.stopPropagation()}
            >
                <div className="flex w-full flex-col overflow-hidden bg-white shadow-2xl sm:inline-flex sm:w-fit sm:max-w-full">
                    <div
                        ref={imgStageRef}
                        className={`relative w-full overflow-hidden bg-[#111212] ${isZoomed ? (isPanning ? 'cursor-grabbing' : 'cursor-grab') : 'cursor-zoom-in'}`}
                        onDoubleClick={(e) => {
                            e.stopPropagation();
                            toggleZoomAtPoint(e.clientX, e.clientY);
                        }}
                        onTouchEnd={(e) => {
                            if (e.changedTouches.length !== 1 || dragAxisRef.current || pinchRef.current) return;
                            const now = Date.now();
                            if (now - lastTapRef.current < 300) {
                                lastTapRef.current = 0;
                                e.stopPropagation();
                                touchStartRef.current = null;
                                panStartRef.current = null;
                                dragAxisRef.current = null;
                                setIsDragging(false);
                                setIsPanning(false);
                                setDragOffset({ x: 0, y: 0 });
                                toggleZoomAtPoint(e.changedTouches[0].clientX, e.changedTouches[0].clientY);
                            } else {
                                lastTapRef.current = now;
                            }
                        }}
                        onMouseDown={(e) => {
                            if (!isZoomed) return;
                            e.preventDefault();
                            panStartRef.current = {
                                x: e.clientX,
                                y: e.clientY,
                                origX: panOffset.x,
                                origY: panOffset.y,
                            };
                            setIsPanning(true);
                        }}
                        onMouseMove={(e) => {
                            if (!isZoomed || !panStartRef.current) return;
                            const dx = e.clientX - panStartRef.current.x;
                            const dy = e.clientY - panStartRef.current.y;
                            setPanOffset(clampPan(panStartRef.current.origX + dx, panStartRef.current.origY + dy, zoomScale));
                        }}
                        onMouseUp={() => {
                            if (!panStartRef.current) return;
                            panStartRef.current = null;
                            setIsPanning(false);
                        }}
                        onMouseLeave={() => {
                            if (!panStartRef.current) return;
                            panStartRef.current = null;
                            setIsPanning(false);
                        }}
                    >
                        <img
                            key={activeIndex}
                            src={fullSrc}
                            alt={parsed.locationMain || '摄影作品'}
                            className="lightbox-image-fade block w-full max-h-[78dvh] object-contain select-none will-change-transform sm:w-auto sm:max-h-[82vh] sm:max-w-[94vw]"
                            style={{
                                transform: `translate3d(${panOffset.x}px, ${panOffset.y}px, 0) scale(${zoomScale})`,
                                transition: isPanning ? 'none' : 'transform 240ms cubic-bezier(0.22, 1, 0.36, 1)',
                            }}
                            draggable={false}
                        />
                    </div>
                    <figcaption className="flex items-start justify-between gap-4 bg-white px-5 pb-3.5 pt-3.5 text-[#111212] sm:gap-6 sm:px-7 sm:pt-4">
                        <div className="flex flex-col text-left">
                            <span className="font-sans font-normal text-[11px] text-[#111212] uppercase tracking-tight leading-none">{parsed.device || 'Digital Camera'}</span>
                            <span className="font-sans text-[10px] text-[#90948f] mt-1">{parsed.date || 'Unknown Date'}</span>
                        </div>
                        <div className="flex items-center gap-4">
                            <div className="flex items-center h-4">
                                <BrandLabel deviceString={parsed.device || 'Digital'} />
                            </div>
                            <div className="w-[1px] h-6 bg-[#d1d3cf]"></div>
                            <div className="flex flex-col text-left">
                                <span className="font-sans font-normal text-[11px] text-[#111212] leading-none">{parsed.locationMain || 'Untitled'}</span>
                                <span className="font-sans text-[10px] text-[#90948f] mt-1 uppercase tracking-wide">
                                    {parsed.locationSub || 'Global Location'}
                                </span>
                            </div>
                        </div>
                    </figcaption>
                </div>
            </figure>

            <p
                className="fixed bottom-[calc(env(safe-area-inset-bottom,0px)+1rem)] font-mono text-[10px] tracking-[0.16em] text-[#f1f0ec]/60 sm:hidden"
                style={{ opacity: Math.max(0, 1 - downProgress * 2.2) }}
            >
                {isZoomed ? '拖动看细节 · 双击还原' : (images.length > 1 ? '双击放大 · 左右切图 · 下滑关闭' : '双击放大 · 下滑关闭')}
            </p>
        </div>,
        document.body
    );
};

const GalleryItem: React.FC<{ img: GalleryImage; index: number; onOpen: () => void }> = ({ img, index, onOpen }) => {
    const [aspectClass, setAspectClass] = useState("aspect-[3/2]");
    const [isLoaded, setIsLoaded] = useState(false);
    const parsed = parseCaptionData(img.caption);
    
    // 相册大图优化到 1200px 宽，兼顾质量和速度
    const optimizedSrc = optimizeImage(img.url, 1200);

    const handleImageLoad = (e: React.SyntheticEvent<HTMLImageElement>) => {
        const { naturalWidth, naturalHeight } = e.currentTarget;
        setAspectClass(naturalHeight > naturalWidth ? "aspect-[4/5]" : "aspect-[3/2]");
        setIsLoaded(true);
    };

    return (
        <figure className="-mx-6 mb-10 w-[calc(100%+3rem)] bg-paper last:mb-0 sm:-mx-8 sm:w-[calc(100%+4rem)]">
             <button
                type="button"
                data-photo-index={index}
                onClick={onOpen}
                aria-label={`放大查看 ${parsed.locationMain || '摄影作品'}`}
                className={`group relative block w-full cursor-zoom-in overflow-hidden bg-paper-dark ${aspectClass}`}
             >
                <img src={optimizedSrc} loading="lazy" decoding="async" alt={parsed.locationMain || '摄影作品'} className={`h-full w-full object-cover transition-all duration-700 group-hover:scale-[1.015] ${isLoaded ? 'opacity-100' : 'opacity-0'}`} onLoad={handleImageLoad} />
             </button>

             {/* 影像元数据与页面文字对齐，图片则通栏展示 */}
             <figcaption className="flex items-start justify-between gap-4 bg-white px-6 pb-3 pt-4 text-[#111212] sm:px-8">
                  <div className="flex flex-col">
                      <span className="font-sans font-normal text-[10px] text-[#111212] uppercase tracking-tight leading-none">{parsed.device || 'Digital Camera'}</span>
                      <span className="font-sans text-[9px] text-[#737674] mt-1">{parsed.date || 'Unknown Date'}</span>
                  </div>
                  
                  <div className="flex items-center gap-4">
                      <div className="flex items-center h-4">
                          <BrandLabel deviceString={parsed.device || 'Digital'} />
                      </div>
                      <div className="w-[1px] h-6 bg-[#d1d3cf]"></div>
                      <div className="flex flex-col text-left"> 
                          <span className="font-sans font-normal text-[10px] text-[#111212] leading-none">{parsed.locationMain || 'Untitled'}</span>
                          <span className="font-sans text-[9px] text-[#737674] mt-1 uppercase tracking-wide">
                              {parsed.locationSub || 'Global Location'}
                          </span>
                      </div>
                  </div>
             </figcaption>
        </figure>
    );
};

// 块渲染引擎
const NotionBlock: React.FC<{ block: any, isGallery: boolean, isManual?: boolean }> = ({ block, isGallery, isManual }) => {
    // 影像辑模式下隐藏所有图片块和空段落块
    if (isGallery && (block.type === 'image' || (block.type === 'paragraph' && !block.content?.length))) return null;

    switch (block.type) {
        case 'paragraph':
            return <p className="mb-[0.9em] leading-[1.78] text-ink/90 font-sans text-[length:var(--article-copy-size,17px)] md:text-[16px] text-justify min-h-[1em] first:mt-0"><RichText content={block.content} /></p>;
        case 'heading_1':
            return <h2 className="font-serif font-medium text-xl mt-10 mb-6 border-b border-stone-100 pb-2 first:mt-0"><RichText content={block.content} /></h2>;
        case 'heading_2':
            return <h3 className="font-serif font-medium text-lg mt-8 mb-4 first:mt-0"><RichText content={block.content} /></h3>;
        case 'heading_3':
            return <h4 className="font-serif font-medium text-base mt-6 mb-3 first:mt-0"><RichText content={block.content} /></h4>;
        case 'heading_4':
            return <h5 className="font-serif font-medium text-sm mt-5 mb-2 first:mt-0"><RichText content={block.content} /></h5>;
        case 'quote':
            return <blockquote className="whitespace-pre-line border-l-[3px] border-stone-300 pl-3 py-[1px] my-3 font-sans text-[length:var(--article-copy-size,17px)] md:text-[16px] leading-[1.78] text-ink/90 first:mt-0"><RichText content={block.content} /></blockquote>;
        case 'callout':
            if (isManual) {
                const contact = readManualContact(block);
                if (contact) return <ManualContact wechat={contact.wechat} email={contact.email}>
                    {contact.other.length > 0 && contact.other.map((child, i) => <NotionBlock key={i} block={child} isGallery={false} />)}
                </ManualContact>;
            }
            return (
                <div className={`w-full ${getNotionCalloutBg(block.color)} px-4 py-3 rounded-[3px] my-3 flex gap-3 items-start first:mt-0`}>
                    {block.icon && <span className="w-6 shrink-0 text-[18px] leading-[1.78]">{block.icon.emoji || '💡'}</span>}
                    <div className="min-w-0 flex-1 font-sans text-[length:var(--article-copy-size,17px)] md:text-[16px] leading-[1.78] text-ink/90">
                        {block.content?.length > 0 && (
                            <div className="whitespace-pre-line"><RichText content={block.content} /></div>
                        )}
                        {block.children?.length > 0 && (
                            <div className={`mt-1.5 ${block.content?.length ? 'pt-1' : ''} [&_p]:mb-1.5 [&_p:last-child]:mb-0 [&_blockquote]:my-1.5 [&_h2]:mt-3 [&_h2]:mb-1.5 [&_h3]:mt-3 [&_h3]:mb-1.5 [&_h4]:mt-2 [&_h4]:mb-1 [&_.notion-callout-child]:my-1.5`}>
                                {block.children.map((child: any, idx: number) => (
                                    <NotionBlock key={idx} block={child} isGallery={isGallery} />
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            );
        case 'list_item':
            const bullet = block.listType === 'ol' ? 'counter' : '•';
            return (
                <div className="flex gap-3 mb-2 pl-2 font-sans text-[length:var(--article-copy-size,17px)] md:text-[16px] leading-[1.78] first:mt-0">
                    <span className="text-stone-300 shrink-0 font-mono text-sm">{bullet === 'counter' ? '' : bullet}</span>
                    <div className="text-ink/90"><RichText content={block.content} /></div>
                </div>
            );
        case 'toggle':
            return (
                <details className="group mb-4 bg-stone-50/40 rounded-md border border-stone-200/60 first:mt-0">
                    <summary className="cursor-pointer list-none p-4 flex items-center gap-3 font-sans font-bold text-sm text-ink/85 hover:bg-stone-100/60 transition-colors [&::-webkit-details-marker]:hidden">
                        <ChevronRight size={14} className="shrink-0 text-stone-400 transition-transform group-open:rotate-90" />
                        <span className="min-w-0 flex-1"><RichText content={block.content} /></span>
                    </summary>
                    {block.children?.length > 0 && (
                        <div className="px-9 pb-4 pt-1 [&_p]:mb-2 [&_p:last-child]:mb-0">
                            {block.children.map((child: any, idx: number) => (
                                <NotionBlock key={idx} block={child} isGallery={isGallery} isManual={isManual} />
                            ))}
                        </div>
                    )}
                </details>
            );
        case 'bookmark':
            return <LinkPreviewCard url={block.url} caption={block.caption} variant="bookmark" />;
        case 'embed':
            return <LinkPreviewCard url={block.url} caption={block.caption} variant="embed" />;
        case 'link_preview':
            return <LinkPreviewCard url={block.url} variant="link_preview" />;
        case 'file':
            return <LinkPreviewCard url={block.url} caption={block.caption} variant="file" title={block.name} />;
        case 'code':
            return (
                <div className="notion-code-block my-8 overflow-hidden rounded-lg border border-stone-200 first:mt-0">
                    <div className="flex items-center justify-between border-b border-stone-200/70 px-4 py-2">
                        <span className="font-mono text-[9px] uppercase tracking-widest text-stone-400">{block.language || 'code'}</span>
                    </div>
                    <pre className="overflow-x-auto p-4 font-mono text-xs leading-relaxed text-ink/80"><code>{block.content?.map((part: any) => part.text).join('')}</code></pre>
                    {block.caption && block.caption.length > 0 && (
                        <p className="border-t border-stone-200/70 px-4 py-2 font-sans text-[10px] text-stone-400"><RichText content={block.caption} /></p>
                    )}
                </div>
            );
        case 'divider':
            return <DashedLine className="my-4 border-stone-400/70 first:mt-0" />;
        case 'video':
            return (
                <figure className="my-7 first:mt-0">
                    <div className="overflow-hidden rounded-lg border border-stone-200/80 bg-[#141416] shadow-sm">
                        <video
                            src={block.src}
                            controls
                            playsInline
                            preload="metadata"
                            className="block aspect-video w-full bg-black"
                        />
                    </div>
                    {block.caption && block.caption.length > 0 && (
                        <figcaption className="mt-2.5 text-center font-sans text-xs text-stone-500">
                            <RichText content={block.caption} />
                        </figcaption>
                    )}
                </figure>
            );
        case 'image': {
            // 博客内嵌图片优化
            const optimizedContentImg = optimizeImage(block.src, 960);
            const rawSrc = String(block.src || '');
            const isPaperIllustration = /\.svg(\?|$)/i.test(rawSrc) || /\/blog-illustrations\//i.test(rawSrc);
            const altText = Array.isArray(block.caption)
                ? block.caption.map((part: any) => part?.text || '').join('').trim()
                : '';
            return (
                <div className="my-10 first:mt-0">
                    <div className="rounded-sm overflow-hidden bg-paper">
                        <img
                            src={optimizedContentImg} loading="lazy" decoding="async"
                            className={`w-full h-auto ${isPaperIllustration ? 'night-paper-illustration' : 'night-article-photo'}`}
                            alt={altText || '文章配图'}
                        />
                    </div>
                    {block.caption && <p className="text-center mt-3 font-sans text-[10px] text-stone-400 tracking-wide uppercase"><RichText content={block.caption} /></p>}
                </div>
            );
        }
        default:
            return null;
    }
};

function ReadingControls({ fallback }: { fallback: string }) {
  const navigate = useNavigate();
  const [visible, setVisible] = useState(false);
  const [atTop, setAtTop] = useState(true);

  useEffect(() => {
    if (document.documentElement.dataset.standalone !== 'true' &&
        !matchMedia('(display-mode: standalone)').matches) return;

    // Clamp Safari overscroll so bouncing off the bottom doesn't summon the controls.
    const position = () => Math.max(0, Math.min(window.scrollY,
      document.documentElement.scrollHeight - window.innerHeight));
    let anchor = position();
    let touchY: number | undefined;
    let timer: number | undefined;
    const reveal = () => {
      setAtTop(position() <= 1);
      setVisible(true);
      window.clearTimeout(timer);
      timer = window.setTimeout(() => setVisible(false), 3200);
    };
    const onScroll = () => {
      const y = position();
      if (anchor - y >= 8 || (y <= 1 && anchor > 1)) {
        reveal();
        anchor = y;
      } else if (y - anchor >= 6) {
        setVisible(false);
        anchor = y;
      }
    };
    // A reader at the top (including a short article) still needs a way back.
    const onWheel = (e: WheelEvent) => {
      if (e.deltaY < 0 && !e.ctrlKey && position() <= 1) reveal();
    };
    const onTouchStart = (e: TouchEvent) => {
      touchY = e.touches.length === 1 && position() <= 1 ? e.touches[0].clientY : undefined;
    };
    const onTouchMove = (e: TouchEvent) => {
      if (touchY !== undefined && e.touches.length === 1 && e.touches[0].clientY - touchY > 12) {
        reveal();
        touchY = undefined;
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('wheel', onWheel, { passive: true });
    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: true });
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchmove', onTouchMove);
    };
  }, []);

  const goBack = () => {
    if (window.history.state?.idx > 0) navigate(-1);
    else navigate(fallback, { replace: true });
  };
  const toTop = () => window.scrollTo({
    top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
  });

  return (
    <div className="reading-controls" data-visible={visible}>
      <button type="button" onClick={goBack} aria-label="返回" title="返回">
        <ChevronLeft size={18} aria-hidden="true" />
      </button>
      {!atTop && (
        <button type="button" onClick={toTop} aria-label="返回页面顶部" title="返回顶部">
          <ArrowUp size={16} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}

export const DetailView: React.FC<DetailViewProps> = ({ initialContent, items, type, logoUrl, forceId, forceFresh, contentVersion, indexLoading, navLinks, allPosts }) => {
  const { id } = useParams();
  const location = useLocation();
  const currentId = forceId || id;
  const routeKey = currentId ? decodeURIComponent(currentId) : currentId;
  const safeItems = Array.isArray(items) ? items : [];
  const item = safeItems.find(i => i.id === routeKey || i.slug === routeKey);
  const waitingForIndex = indexLoading && !item;
  const pageId = item?.id || (waitingForIndex ? undefined : routeKey);
  const [contentImages, setContentImages] = useState<GalleryImage[]>(initialContent?.images ?? []);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const closeLightbox = () => {
    setLightboxIndex(null);
    requestAnimationFrame(() => {
      const photo = document.querySelector<HTMLButtonElement>(`button[data-photo-index="${lightboxIndex}"]`);
      if (!photo) return;
      photo.focus({ preventScroll: true });
      const rect = photo.getBoundingClientRect();
      if (rect.top < 0 || rect.bottom > window.innerHeight) {
        photo.scrollIntoView({ block: 'center', behavior: 'instant' });
      }
    });
  };
  const [readProgress, setReadProgress] = useState(0);
  const [blogBlocks, setBlogBlocks] = useState<any[]>(initialContent?.content ?? []);
  const [loading, setLoading] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);
  const [retryCount, setRetryCount] = useState(0);
  const [isDataFetched, setIsDataFetched] = useState(false);

  useEffect(() => {
    setLightboxIndex(null);
    setReadProgress(0);
  }, [currentId, type]);

  useEffect(() => {
    const updateProgress = () => {
      const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
      if (maxScroll <= 0) { setReadProgress(0); return; }
      setReadProgress(Math.min(1, Math.max(0, window.scrollY / maxScroll)));
    };
    updateProgress();
    window.addEventListener('scroll', updateProgress, { passive: true });
    window.addEventListener('resize', updateProgress, { passive: true });
    return () => {
      window.removeEventListener('scroll', updateProgress);
      window.removeEventListener('resize', updateProgress);
    };
  }, [currentId, loading]);

  useEffect(() => {
    setBlogBlocks([]);
    setContentImages([]);
    setIsDataFetched(false);
    setLoadFailed(false);

    if (!pageId) {
        setLoading(Boolean(waitingForIndex));
        setIsDataFetched(!waitingForIndex);
        return;
    }
    setLoading(true);

    // 检查是否是演示数据 ID
    if (pageId.startsWith('demo-')) {
        // 模拟加载延迟，让体验更真实
        const timer = setTimeout(() => {
            setBlogBlocks(mockNotionBlocks);
            setContentImages(mockPageImages);
            setLoading(false);
            setIsDataFetched(true);
        }, 800);
        return () => clearTimeout(timer);
    }

    const searchParams = new URLSearchParams(location.search);
    const forceRefresh = forceFresh || searchParams.get('fresh') === '1' || searchParams.get('refresh') === '1';
    if (contentVersion === null && !forceRefresh) return;

    let current = true;
    const fetchData = async () => {
        try {
            const refreshQuery = forceRefresh ? '&fresh=1' : '';
            const versionQuery = contentVersion ? `?v=${encodeURIComponent(contentVersion)}` : `?t=${Date.now()}`;
            const loadList = async (folder: string, endpoint: string, field: string) => {
                const read = async (url: string) => {
                    const response = await fetch(url, { cache: forceRefresh ? 'no-store' : 'default' });
                    if (!response.ok) throw new Error(`HTTP ${response.status}`);
                    const payload = await response.json();
                    if (!Array.isArray(payload[field])) throw new Error(`Missing ${field}`);
                    return payload[field];
                };
                if (!forceRefresh) {
                    try {
                        return await read(`/data/${folder}/${pageId}.json${versionQuery}`);
                    } catch {
                        // A static export may be unavailable during an update.
                    }
                }
                return read(`/api/${endpoint}?pageId=${pageId}${refreshQuery}`);
            };
            const [body, pictures] = await Promise.allSettled([
                loadList('pages', 'get-page-content', 'content'),
                type === 'gallery' ? loadList('page-images', 'page-images', 'images') : Promise.resolve([])
            ]);
            if (!current) return;
            if (body.status === 'fulfilled') setBlogBlocks(body.value);
            if (pictures.status === 'fulfilled') setContentImages(pictures.value);
            setLoadFailed(body.status === 'rejected' || pictures.status === 'rejected');
        } catch {
            if (current) setLoadFailed(true);
        } finally {
            if (current) {
                setLoading(false);
                setIsDataFetched(true);
            }
        }
    };
    fetchData();
    return () => { current = false; };
  }, [pageId, location.search, waitingForIndex, forceFresh, contentVersion, type, retryCount]);

  if (!pageId && isDataFetched) return <Navigate to="/" replace />;

  const isBlog = type === 'blog';
  const isArticle = isBlog && !forceId;
  const title = item?.title || (loading ? 'Loading...' : 'Untitled');
  const blogPost = item as BlogPost;
  const photoGroup = item as PhotoGroup;
  const relatedPosts = isBlog ? getRelatedPosts(blogPost, allPosts || safeItems as BlogPost[]) : [];
  
  // 详情页顶部封面图优化
  const displayImage = isBlog ? blogCover(blogPost, 1200) : optimizeImage(photoGroup?.coverUrl, 1200);

  return (
    <>
    <div className={`page-enter-soft min-h-screen w-full flex flex-col bg-texture overflow-x-hidden ${isArticle ? 'max-sm:[--article-copy-size:18px]' : ''}`}>
      <div aria-hidden="true" className="pointer-events-none fixed top-[env(safe-area-inset-top,0px)] left-0 right-0 z-[70] h-[2px] bg-transparent">
        <div
          className="h-full origin-left bg-brand-accent/85 transition-transform duration-100 ease-out"
          style={{ transform: `scaleX(${readProgress})` }}
        />
      </div>
      <main className="ticket-page-width pb-24 pt-[calc(env(safe-area-inset-top,0px)+1.25rem)] sm:pt-10">
                <div className="h-4 w-full jagged-top bg-paper"></div>
                <article data-article={isArticle || undefined} className="min-h-[80vh] text-ink relative bg-transparent">
                    <div className="ticket-copy relative z-30 px-6 sm:px-8 pt-6 pb-6">
                        <div aria-hidden="true" className={`pointer-events-none absolute inset-0 bg-paper ${displayImage ? 'ticket-notch-b' : ''}`} />
                        <div className="relative z-10">
                            <InlineTicketNav logoUrl={logoUrl} navLinks={navLinks} className="mb-8 border-b border-dashed border-stone-300/70 pb-4" />
                            <div className="flex justify-between items-center mb-10">
                                <div className="flex flex-col">
                                    <span className="font-mono text-[9px] text-stone-400 uppercase tracking-[0.2em]">{isBlog ? (blogPost?.category || 'Blog') : 'GALLERY'}</span>
                                    <div className="h-[1.5px] w-6 bg-stone-100 mt-1"></div>
                                </div>
                                <div className="border border-stone-200 rounded-sm px-2 py-0.5 flex items-center gap-1.5 opacity-60">
                                    {isBlog ? <Clock size={10} className="text-stone-400" /> : <Camera size={10} className="text-stone-400" />}
                                    <span className="font-mono text-[9px] font-bold uppercase tracking-widest text-ink">{isBlog ? blogPost?.readTime : `${photoGroup?.count} SHOTS`}</span>
                                </div>
                            </div>
                            {isArticle ? <ArticleTitle title={title} /> : (
                                <h1 className="font-serif font-medium text-balance text-ink mb-2 text-2xl leading-snug pr-4 md:text-xl">{title}</h1>
                            )}
                            <div className="flex items-center gap-3 mb-8 text-[9px] font-mono text-stone-400 uppercase tracking-widest">
                                {isArticle && <Link to="/aboutme" rel="author" className="hover:text-ink">潘志明</Link>}
                                <time dateTime={item?.date}>{item?.date || (loading ? 'Retrieving' : 'Unknown Date')}</time>
                                {!isBlog && photoGroup?.location && (
                                    <><span className="opacity-30">/</span><span>{photoGroup.location}</span></>
                                )}
                            </div>
                            <DashedLine className="opacity-10" />
                        </div>
                    </div>

                    {displayImage && (
                        <div className="ticket-cover ticket-notch-tb relative w-full aspect-[16/9] bg-stone-100 overflow-hidden">
                            <img src={displayImage} className="w-full h-full object-cover" alt={item?.title || "封面"} />
                        </div>
                    )}

                    <div className={`bg-paper px-6 sm:px-8 pb-8 pt-10 sm:pt-12 ${displayImage ? 'ticket-notch-tb' : 'ticket-notch-b'}`}>
                        {isBlog && blogPost?.excerpt && (
                            <aside aria-label={isArticle ? '文章提要' : '潘志明是谁？'} className="mb-6 font-serif text-sm leading-relaxed text-stone-600">
                                <p className="italic">{!isArticle && '我是潘志明，现居西安。'}{blogPost.excerpt}</p>
                                {!isArticle && (
                                    <p className="mt-2">
                                        想找营销方案参考，可以看<Link className="text-brand-accent" to="/works#thinkppt"> ThinkPPT </Link>。
                                        想读文案拆解，可以看<Link className="text-brand-accent" to="/works#wenan">闻案</Link>。
                                        <Link className="text-brand-accent" to="/works">查看全部作品 →</Link>
                                    </p>
                                )}
                            </aside>
                        )}
                        {loading ? (
                            <div className="flex flex-col items-center py-20 text-stone-300 font-mono text-[10px] tracking-widest"><Loader2 className="animate-spin mb-3" size={16} />LOADING CONTENT...</div>
                        ) : (
                            <div className={isBlog && blogPost?.excerpt ? undefined : '[&>*:first-child]:mt-0'}>
                                {blogBlocks.map((block, idx) => <NotionBlock key={idx} block={block} isGallery={!isBlog} isManual={location.pathname.replace(/\/$/, '') === '/aboutme'} />)}
                                {!isBlog && contentImages.map((img, idx) => <GalleryItem key={idx} index={idx} img={img} onOpen={() => setLightboxIndex(idx)} />)}
                                {!isBlog && lightboxIndex !== null && (
                                    <GalleryLightbox
                                        images={contentImages}
                                        activeIndex={lightboxIndex}
                                        onClose={closeLightbox}
                                        onChange={setLightboxIndex}
                                    />
                                )}
                                {loadFailed && <p role="status" className="my-6 text-sm text-stone-600">内容暂时没加载完整。 <button type="button" className="underline underline-offset-4" onClick={() => setRetryCount(n => n + 1)}>重新加载</button></p>}
                                {isBlog && blogPost?.id && location.pathname.replace(/\/$/, '') !== '/aboutme' && <ArticleComments key={blogPost.id} articleId={blogPost.id} />}
                                {isBlog && <RelatedPosts posts={relatedPosts} />}
                            </div>
                        )}
                    </div>

                    <TicketFooter />
                </article>
                <div className="h-4 w-full jagged-bottom bg-paper-dark"></div>
      </main>
    </div>
    {lightboxIndex === null && (
      <ReadingControls key={location.key} fallback={forceId ? '/' : type === 'gallery' ? '/gallery' : '/blog'} />
    )}
    </>
  );
};
