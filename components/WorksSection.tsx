import React from 'react';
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
  coverAlt: string;
  iconTint: string;
  action: string;
  url?: string;
  detail?: string;
  example?: string;
  storeUrl?: string;
};

const works: Work[] = [
  {
    name: '策划柿', type: 'Mac App', image: 'cehuashi', cover: 'cehuashi',
    coverAlt: '旧方案经橙色柿子印记整理，成为一份新方案', iconTint: '#efae78',
    description: '把做过的方案存起来，让 AI 从里面学，再帮你写下一份。',
    action: '看它怎么用',
    detail: '导入旧 PPT、Keynote 或 PDF，拆出里面的洞察、创意和做法。下次收到 Brief，就能从自己的方法库起草方案，导出可编辑的 PPT。',
  },
  {
    name: '闻案', type: 'iPhone App', image: 'wenan-typewriter', cover: 'wenan',
    coverAlt: '打字机送出一张带朱红色划线的文案小票', iconTint: '#c3af96',
    url: 'https://wenan.ink/', storeUrl: 'https://apps.apple.com/cn/app/id6788441191',
    description: '每天印一张文案小票。读到喜欢的句子，还能看看它好在哪儿。',
    action: '闻案官网',
    detail: '点一下打印键，领到今天的精选文案。可以翻文案库读写法拆解，也可以写下自己的句子，存成一张小票。',
  },
  {
    name: 'caseboard-ppt', type: 'Codex Skill', image: 'caseboard-editable', cover: 'caseboard',
    coverAlt: '案例板上的标题被紫色选框单独选中', iconTint: '#b4a6d0',
    description: '把项目照片和数据排成一页案例板，交付的 PPT 能改字、换图。',
    action: 'GitHub', url: 'https://github.com/pansunian/caseboard-ppt', example: '/blog/poster-first-ppt',
  },
  {
    name: 'ThinkPPT', type: '网站', image: 'thinkppt', cover: 'thinkppt',
    coverAlt: '天猫校园、山山而川等营销方案排成一列书脊', iconTint: '#bcb4a6',
    description: '写方案前找找参考，按品牌或 IP 翻看我收集的营销方案。',
    action: '逛方案库', url: 'https://www.thinkppt.com',
  },
  {
    name: 'ZipArt', type: 'Mac App', image: 'zipart', cover: 'zipart',
    coverAlt: '蓝色拉链拉开，露出图像、文稿和图表文件', iconTint: '#8cbfe6',
    description: '把素材打成一个包，也能解开别人发来的 ZIP、RAR 和 7Z。',
    action: 'App Store', url: 'https://apps.apple.com/cn/app/zipart/id6749040206',
  },
  {
    name: 'PDFit', type: 'Mac App', image: 'pdfit', cover: 'pdfit',
    coverAlt: '大份 PDF 经压缩变成更小的文件，底部容量条随之缩短', iconTint: '#9bbdcb',
    description: '方案导出的 PDF 太大？在 Mac 上压小一点再发，文件留在本机。',
    action: 'App Store', url: 'https://apps.apple.com/cn/app/pdfit/id6748875907',
  },
];

const actionStyle = 'inline-flex min-h-10 items-center gap-1 text-xs text-brand-accent hover:underline focus-visible:underline';

function WorkTicket({ work, first, expanded }: { work: Work; first: boolean; expanded: boolean }) {
  const cover = (
    <img src={`/works/covers/${work.cover}.webp?v=e5ec33f`} alt={work.coverAlt}
      width={960} height={540} loading={first ? 'eager' : 'lazy'} decoding="async"
      className="block aspect-video h-auto w-full object-cover" />
  );
  return (
    <article id={work.cover} className="scroll-mt-3 grid grid-cols-[clamp(52px,16vw,70px)_minmax(0,1fr)] border border-stone-200/50 bg-paper text-ink sm:grid-cols-[76px_minmax(0,1fr)]">
      <div aria-hidden="true" className="relative flex justify-center border-r border-dashed border-stone-300/85 px-2 pt-5">
        <img src={`/works/${work.image}.webp`} alt="" width={38} height={38} className={work.type.endsWith('App') ? 'h-fit w-full max-w-10 rounded-[20%]' : 'h-10 w-full object-contain'} />
        <div className="absolute inset-y-0 flex flex-col justify-center gap-4">
          <span className="h-3 w-3 rounded-full border border-stone-300/60 bg-texture" />
          <span className="h-3 w-3 rounded-full border border-stone-300/60 bg-texture" />
        </div>
      </div>
      <div className="min-w-0 px-3 pt-3 sm:px-4 sm:pt-4">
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
            {work.example && <Link to={work.example} className={actionStyle}>看案例 →</Link>}
            {work.detail && <details open={expanded || undefined} className="group basis-full">
              <summary className={`${actionStyle} cursor-pointer list-none [&::-webkit-details-marker]:hidden`}>看它怎么用<ChevronDown size={13} className="group-open:rotate-180" /></summary>
              <p className="pb-3 font-serif text-[13px] leading-relaxed">{work.detail}</p>
            </details>}
          </div>
        </div>
      </div>
    </article>
  );
}

export function HomeWorksSection() {
  return (
    <section aria-labelledby="home-works-title" className="w-full">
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
        {works.slice(0, 4).map(work => {
          const externalUrl = work.storeUrl || work.url;
          const label = work.storeUrl ? 'App Store' : externalUrl ? work.action : '查看作品介绍';
          const cardStyle = 'motion-card group flex min-w-0 flex-col overflow-hidden rounded-sm bg-paper text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-accent';
          const content = <>
            <div className="grid aspect-video place-items-center overflow-hidden"
              style={{ backgroundColor: `color-mix(in srgb, rgb(var(--c-paper)) 78%, ${work.iconTint})` }}>
              <img src={`/works/${work.image}.webp`} alt="" loading="lazy" decoding="async"
                className={`motion-card-media block max-h-[60%] max-w-[62%] object-contain ${work.type.endsWith('App') ? 'h-[58%] rounded-[21%]' : 'w-[48%]'}`} />
            </div>
            <div aria-hidden="true" className="relative h-0">
              <span className="pointer-events-none absolute -top-1.5 -left-1.5 h-3 w-3 rounded-full bg-texture" />
              <span className="pointer-events-none absolute -top-1.5 -right-1.5 h-3 w-3 rounded-full bg-texture" />
            </div>
            <div className="flex min-h-[148px] flex-1 flex-col px-3 pb-5 pt-4">
              <p className="font-mono text-[9px] uppercase tracking-wider text-stone-500">{work.type}</p>
              <h3 className="mt-1.5 font-serif text-[17px] font-medium leading-tight group-hover:text-brand-accent">{work.name}</h3>
              <p className="mt-2.5 font-serif text-[13px] leading-relaxed text-stone-600">{work.description}</p>
            </div>
            <div aria-hidden="true" className="relative px-2.5">
              <div className="ticket-perf-x w-full" />
              <span className="pointer-events-none absolute -top-[4.5px] -left-1.5 h-3 w-3 rounded-full bg-texture" />
              <span className="pointer-events-none absolute -top-[4.5px] -right-1.5 h-3 w-3 rounded-full bg-texture" />
            </div>
            <div className="px-3 py-2.5 transition-colors duration-200 group-hover:bg-white">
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
            ? <a key={work.cover} href={externalUrl} target="_blank" rel="noopener noreferrer" className={cardStyle} aria-label={`${work.name} · ${label}`}>{content}</a>
            : <Link key={work.cover} to={`/works#${work.cover}`} className={cardStyle} aria-label={`${work.name} · ${label}`}>{content}</Link>;
        })}
      </div>
    </section>
  );
}

export function WorksSection({ logoUrl, navLinks }: { logoUrl?: string; navLinks?: NavLink[] }) {
  const { hash } = useLocation();
  return (
    <section aria-labelledby="works-title" className="page-enter-soft w-full">
      <div className="relative z-40 -mx-2 mb-8 px-4 pt-4 pb-6 sm:mx-0">
        <div aria-hidden="true" className="ticket-nav-sheet pointer-events-none absolute inset-0 bg-paper" />
        <InlineTicketNav logoUrl={logoUrl} navLinks={navLinks} />
        <div className="relative mt-3 border-t border-dashed border-stone-300/70" />
      </div>
      <header className="mb-5 flex items-baseline gap-3 px-2">
        <h1 id="works-title" className="font-serif text-[1.35rem] font-medium text-ink">作品</h1>
        <span className="font-mono text-xs text-stone-500">/ WORKS</span>
      </header>
      <div className="flex flex-col gap-6">
        {works.map((work, index) => <WorkTicket key={work.name} work={work} first={index === 0} expanded={hash === `#${work.cover}`} />)}
      </div>
    </section>
  );
}
