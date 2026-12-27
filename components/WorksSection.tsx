import React, { useEffect, useRef } from 'react';
import { ArrowRight, ArrowUpRight, ChevronDown } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { NavLink } from '../types';
import { InlineTicketNav } from './NavBar';

type Work = {
  name: string;
  type: string;
  description: string;
  image: string;
  cover: string;
  artworkVersion?: string;
  coverAlt: string;
  action: string;
  url?: string;
  detail?: string;
  example?: string;
  story?: string;
  storeUrl?: string;
};

export const works: Work[] = [
  {
    name: '策划柿', type: 'Mac App', image: 'cehuashi', cover: 'cehuashi',
    coverAlt: '旧方案经橙色柿子印记整理，成为一份新方案',
    description: '把做过的方案存起来，让 AI 从里面学，再帮你写下一份。',
    action: 'Coming Soon',
    detail: '导入旧 PPT、Keynote 或 PDF，拆出里面的洞察、创意和做法。下次收到 Brief，就能从自己的方法库起草方案，导出可编辑的 PPT。',
  },
  {
    name: '闻案', type: 'iPhone App', image: 'wenan-typewriter', cover: 'wenan',
    coverAlt: '打字机送出一张带朱红色划线的文案小票',
    url: 'https://wenan.ink/', storeUrl: 'https://apps.apple.com/cn/app/id6788441191',
    description: '每天印一张文案小票。读到喜欢的句子，还能看看它好在哪儿。',
    action: '闻案官网', story: '/blog/wenan-typewriter',
    detail: '点一下打印键，领到今天的精选文案。可以翻文案库读写法拆解，也可以写下自己的句子，存成一张小票。',
  },
  {
    name: 'caseboard-ppt', type: 'Codex Skill', image: 'caseboard-editable', cover: 'caseboard',
    coverAlt: '案例板上的标题被紫色选框单独选中',
    description: '把项目照片和数据排成一页案例板，交付的 PPT 能改字、换图。',
    action: 'GitHub', url: 'https://github.com/pansunian/caseboard-ppt', example: '/blog/poster-first-ppt',
  },
  {
    name: 'ThinkPPT', type: '网站', image: 'thinkppt', cover: 'thinkppt',
    artworkVersion: '20261225-carousel4',
    coverAlt: 'ThinkPPT 幻灯片美术馆，红黑网点印刷的幻灯片沿两侧环形展开',
    description: '写方案前找找参考，按品牌或 IP 翻看我收集的营销方案。',
    action: '逛方案库', story: '/blog/thinkppt-museum', url: 'https://www.thinkppt.com',
  },
  {
    name: 'ZipArt', type: 'Mac App', image: 'zipart', cover: 'zipart',
    coverAlt: '蓝色拉链拉开，露出图像、文稿和图表文件',
    description: '把素材打成一个包，也能解开别人发来的 ZIP、RAR 和 7Z。',
    action: 'App Store', url: 'https://apps.apple.com/cn/app/zipart/id6749040206',
  },
  {
    name: 'PDFit', type: 'Mac App', image: 'pdfit', cover: 'pdfit',
    coverAlt: '大份 PDF 经压缩变成更小的文件，底部容量条随之缩短',
    description: '方案导出的 PDF 太大？在 Mac 上压小一点再发，文件留在本机。',
    action: 'App Store', url: 'https://apps.apple.com/cn/app/pdfit/id6748875907',
  },
];

const actionStyle = 'inline-flex min-h-10 items-center gap-1 text-xs text-brand-accent hover:underline focus-visible:underline';

function WorkCover({ work, first = false }: { work: Work; first?: boolean }) {
  const src = `/works/covers/${work.cover}.webp?v=${work.artworkVersion ?? '41a6e77f'}`;
  return (
    <div className="work-cover night-paper-illustration motion-card-media" style={{ backgroundImage: `url("${src}")` }}>
      <img src={src} alt={work.coverAlt} width={1440} height={810}
        loading={first ? 'eager' : 'lazy'} decoding="async"
        className="block aspect-video h-auto w-full object-cover" />
    </div>
  );
}

function useWorkFocusInView(ref: React.RefObject<HTMLElement | null>) {
  useEffect(() => {
    const container = ref.current;
    if (!container || typeof IntersectionObserver === 'undefined') return;
    const cards = Array.from(container.querySelectorAll<HTMLElement>('.work-focus-card'));
    if (!cards.length) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          entry.target.classList.toggle('is-in-view', entry.isIntersecting);
        }
      },
      { rootMargin: '-12% 0px -16% 0px', threshold: 0.45 }
    );

    cards.forEach((card) => observer.observe(card));
    return () => observer.disconnect();
  }, [ref]);
}

function WorkTicket({ work, first, expanded, index }: { work: Work; first: boolean; expanded: boolean; index: number }) {
  const cover = <WorkCover work={work} first={first} />;
  return (
    <article
      id={work.cover}
      data-reveal=""
      style={{ '--reveal-delay': `${Math.min(index % 4, 3) * 45}ms` } as React.CSSProperties}
      className="motion-card work-focus-card work-tear-card scroll-mt-3 grid grid-cols-[clamp(52px,16vw,70px)_minmax(0,1fr)] border border-stone-200/50 text-ink sm:grid-cols-[76px_minmax(0,1fr)]"
    >
      <div aria-hidden="true" className="work-stub-holes work-ticket-stub relative flex justify-center border-r border-dashed border-stone-300/85 bg-paper px-2 pt-5">
        <img src={`/works/${work.image}.webp${work.artworkVersion ? '?v=' + work.artworkVersion : ''}`}
          alt="" width={38} height={38}
          className={work.type.endsWith('App') ? 'h-fit w-full max-w-10 rounded-[20%]' : 'h-10 w-full object-contain'} />
      </div>
      <div className="min-w-0 bg-paper px-3 pt-3 sm:px-4 sm:pt-4">
        {work.url
          ? <a href={work.url} target="_blank" rel="noopener noreferrer" aria-label={`${work.name} · ${work.action}`} className="block overflow-hidden bg-paper-dark">{cover}</a>
          : <div className="overflow-hidden bg-paper-dark">{cover}</div>}
        <div className="mt-3 border-t border-dashed border-stone-300/75 pt-3">
          <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-1">
            <h2 className="font-serif text-lg font-medium leading-tight">{work.name}</h2>
            <span className="font-mono text-[9px] uppercase tracking-wider text-stone-500">{work.type}</span>
          </div>
          <p className="mt-2 mb-2 font-serif text-[13px] leading-relaxed text-stone-600">{work.description}</p>
          <div className="flex flex-wrap items-start gap-x-4 border-t border-stone-300/55">
            {work.url && <a href={work.url} target="_blank" rel="noopener noreferrer" className={actionStyle}>{work.action}<ArrowUpRight size={12} /></a>}
            {work.storeUrl && <a href={work.storeUrl} target="_blank" rel="noopener noreferrer" className={actionStyle}>App Store<ArrowUpRight size={12} /></a>}
            {work.story && <Link to={work.story} className={actionStyle}>制作手记 →</Link>}
            {work.example && <Link to={work.example} className={actionStyle}>看案例 →</Link>}
            {work.detail && <details open={expanded || undefined} className="group basis-full">
              <summary className={`${actionStyle} cursor-pointer list-none [&::-webkit-details-marker]:hidden`}>看它怎么用<ChevronDown size={13} className="transition-transform duration-200 ease-out group-open:rotate-180" /></summary>
              <p className="pb-3 font-serif text-[13px] leading-relaxed">{work.detail}</p>
            </details>}
          </div>
        </div>
      </div>
    </article>
  );
}

const HOME_WORK_KEYS = ['pdfit', 'zipart', 'wenan', 'thinkppt'] as const;

export function HomeWorksSection() {
  const sectionRef = useRef<HTMLElement>(null);
  useWorkFocusInView(sectionRef);
  const homeWorks = HOME_WORK_KEYS
    .map((key) => works.find((work) => work.cover === key))
    .filter((work): work is Work => Boolean(work));

  return (
    <section ref={sectionRef} aria-labelledby="home-works-title" className="w-full">
      <header className="mb-5 flex items-baseline justify-between gap-2 px-2">
        <div className="flex items-baseline gap-3">
          <h2 id="home-works-title" className="font-serif text-[1.35rem] font-medium leading-tight text-ink">我的作品</h2>
          <span className="font-mono text-xs text-stone-500">/ WORKS</span>
        </div>
        <Link to="/works" className="inline-flex shrink-0 items-center gap-1 py-2 font-mono text-[11px] text-stone-500 hover:text-ink">
          全部 {works.length} 件 <ArrowRight size={12} />
        </Link>
      </header>
      <div className="grid grid-cols-2 items-stretch gap-3">
        {homeWorks.map((work, index) => {
          const externalUrl = work.storeUrl || work.url;
          const label = work.storeUrl ? 'App Store' : work.action;
          const cardStyle = 'motion-card work-focus-card work-tear-card group flex min-w-0 flex-col overflow-hidden rounded-sm text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-accent';
          const revealStyle = { '--reveal-delay': `${index * 45}ms` } as React.CSSProperties;
          const content = <>
            <div className="ticket-notch-b-xs overflow-hidden bg-paper-dark">
              <WorkCover work={work} />
            </div>
            <div className="ticket-notch-t-xs relative flex min-h-[148px] flex-1 flex-col bg-paper px-3 pb-4 pt-3.5">
              <div aria-hidden="true" className="ticket-perf-x pointer-events-none absolute top-0 left-2.5 right-2.5 z-10 -translate-y-1/2" />
              <p className="font-mono text-[9px] uppercase tracking-wider text-stone-500">{work.type}</p>
              <h3 className="mt-1.5 font-serif text-[17px] font-medium leading-tight group-hover:text-brand-accent">{work.name}</h3>
              <p className="mt-2.5 font-serif text-[13px] leading-relaxed text-stone-600">{work.description}</p>
            </div>
            <div aria-hidden="true" className="home-work-perforation" />
            <div className="work-ticket-stub-bottom bg-paper px-3 py-2.5">
              <span className="flex items-center justify-between text-xs text-brand-accent transition-colors group-hover:text-ink">
                <span>{label}</span>
                {externalUrl ? (
                  <ArrowUpRight size={12} className="transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                ) : (
                  <ArrowRight size={12} className="transition-transform duration-200 group-hover:translate-x-1" />
                )}
              </span>
            </div>
          </>;
          return externalUrl
            ? <a key={work.cover} href={externalUrl} target="_blank" rel="noopener noreferrer" data-reveal="" style={revealStyle} className={cardStyle} aria-label={`${work.name} · ${label}`}>{content}</a>
            : <Link key={work.cover} to={`/works#${work.cover}`} data-reveal="" style={revealStyle} className={cardStyle} aria-label={`${work.name} · ${label}`}>{content}</Link>;
        })}
      </div>
    </section>
  );
}

export function WorksSection({ logoUrl, navLinks }: { logoUrl?: string; navLinks?: NavLink[] }) {
  const { hash } = useLocation();
  const sectionRef = useRef<HTMLElement>(null);
  useWorkFocusInView(sectionRef);
  return (
    <section ref={sectionRef} aria-labelledby="works-title" className="page-enter-soft w-full">
      <div className="relative z-40 mb-8 px-4 pt-[calc(env(safe-area-inset-top,0px)+1rem)] pb-6">
        <div aria-hidden="true" className="ticket-nav-sheet pointer-events-none absolute inset-0 bg-paper" />
        <InlineTicketNav logoUrl={logoUrl} navLinks={navLinks} />
        <div className="relative mt-3 border-t border-dashed border-stone-300/70" />
      </div>
      <header className="mb-5 flex items-baseline gap-3 px-2">
        <h1 id="works-title" className="font-serif text-[1.35rem] font-medium text-ink">作品</h1>
        <span className="font-mono text-xs text-stone-500">/ WORKS</span>
      </header>
      <div className="flex flex-col gap-6">
        {works.map((work, index) => <WorkTicket key={work.name} work={work} first={index === 0} expanded={hash === `#${work.cover}`} index={index} />)}
      </div>
    </section>
  );
}
