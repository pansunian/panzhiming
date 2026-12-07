import React from 'react';
import { ArrowUpRight, ChevronDown } from 'lucide-react';
import { Link } from 'react-router-dom';
import { NavLink } from '../types';
import { InlineTicketNav } from './NavBar';
import { DashedLine, Notch } from './TicketUI';

type Work = {
  name: string;
  type: string;
  description: string;
  image: string;
  tint: string;
  imageStyle?: string;
  action: string;
  url?: string;
  detail?: string;
  example?: string;
};

const works: Work[] = [
  {
    name: '策划柿', type: 'Mac App', image: 'cehuashi', tint: '#e4cbb9',
    description: '把做过的方案存起来，让 AI 从里面学，再帮你写下一份。',
    action: '看它怎么用',
    detail: '导入旧 PPT、Keynote 或 PDF，拆出里面的洞察、创意和做法。下次收到 Brief，就能从自己的方法库起草方案，导出可编辑的 PPT。',
  },
  {
    name: '闻案', type: 'iPhone App', image: 'wenan', tint: '#d6d9c9',
    description: '每天印一张文案小票。读到喜欢的句子，还能看看它好在哪儿。',
    action: '看它怎么用',
    detail: '点一下打印键，领到今天的精选文案。可以翻文案库读写法拆解，也可以写下自己的句子，存成一张小票。',
  },
  {
    name: 'caseboard-ppt', type: 'Codex Skill', image: 'caseboard', tint: '#cecadb',
    imageStyle: 'w-[85%] h-auto -rotate-3 border-2 border-white/90',
    description: '把项目照片和数据排成一页案例板，交付的 PPT 能改字、换图。',
    action: 'GitHub', url: 'https://github.com/pansunian/caseboard-ppt', example: '/blog/poster-first-ppt',
  },
  {
    name: 'ThinkPPT', type: '网站', image: 'thinkppt', tint: '#ded8c9',
    imageStyle: 'w-[76%] h-auto',
    description: '写方案前找找参考，按品牌或 IP 翻看我收集的营销方案。',
    action: '逛方案库', url: 'https://www.thinkppt.com',
  },
  {
    name: 'ZipArt', type: 'Mac App', image: 'zipart', tint: '#c6d7df',
    description: '把素材打成一个包，也能解开别人发来的 ZIP、RAR 和 7Z。',
    action: 'App Store', url: 'https://apps.apple.com/cn/app/zipart/id6749040206',
  },
  {
    name: 'PDFit', type: 'Mac App', image: 'pdfit', tint: '#c7d8d4',
    description: '方案导出的 PDF 太大？在 Mac 上压小一点再发，文件留在本机。',
    action: 'App Store', url: 'https://apps.apple.com/cn/app/pdfit/id6748875907',
  },
];

const actionStyle = 'inline-flex min-h-8 items-center gap-1 text-xs text-brand-accent hover:underline focus-visible:underline';

function WorkTicket({ work }: { work: Work }) {
  const visual = (
    <img src={`/works/${work.image}.webp`} alt=""
      className={work.imageStyle || 'h-auto w-[52%] max-w-[64px] rounded-[20%]'} />
  );
  const stubStyle = 'flex w-[30%] max-w-[122px] shrink-0 items-center justify-center rounded-l-sm';
  return (
    <article className="relative isolate flex min-h-[132px] text-ink">
      {work.url ? (
        <a href={work.url} aria-hidden="true" tabIndex={-1} className={stubStyle} style={{ backgroundColor: work.tint }}>{visual}</a>
      ) : (
        <div className={stubStyle} style={{ backgroundColor: work.tint }}>{visual}</div>
      )}
      <div className="relative z-10 w-0 pointer-events-none">
        <DashedLine vertical />
        <Notch className="!w-4 !h-4 -left-2 -top-2" />
        <Notch className="!w-4 !h-4 -left-2 -bottom-2" />
      </div>
      <div className="jagged-right-round relative min-w-0 flex-1 bg-paper py-3 pl-4 pr-5">
        <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-stone-500">{work.type}</p>
        <h2 className="mt-1 font-serif text-lg font-medium leading-tight">{work.name}</h2>
        <p className="mt-1 mb-2 font-serif text-[13px] leading-relaxed text-stone-600">{work.description}</p>
        <div className="border-t border-stone-300/60">
          {work.url ? (
            <div className="flex flex-wrap items-center gap-x-4">
              <a href={work.url} aria-label={`${work.name} · ${work.action}`} className={`${actionStyle} after:absolute after:inset-0`}>{work.action}<ArrowUpRight size={12} /></a>
              {work.example && <Link to={work.example} className={`${actionStyle} relative z-10`}>看案例 →</Link>}
            </div>
          ) : (
            <details className="group">
              <summary className={`${actionStyle} cursor-pointer list-none [&::-webkit-details-marker]:hidden`}>{work.action}<ChevronDown size={13} className="group-open:rotate-180" /></summary>
              <p className="pb-1 font-serif text-[13px] leading-relaxed">{work.detail}</p>
            </details>
          )}
        </div>
      </div>
    </article>
  );
}

export function WorksSection({ logoUrl, navLinks }: { logoUrl?: string; navLinks?: NavLink[] }) {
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
        {works.map(work => <WorkTicket key={work.name} work={work} />)}
      </div>
    </section>
  );
}
