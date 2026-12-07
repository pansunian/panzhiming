import React from 'react';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { NavLink } from '../types';
import { InlineTicketNav } from './NavBar';
import { DashedLine, Notch } from './TicketUI';

const apps = [
  { name: 'ZipArt', icon: '/works/zipart.webp', description: '把一堆素材打成一个包，也能解开别人发来的 ZIP、RAR 和 7Z。', url: 'https://apps.apple.com/cn/app/zipart/id6749040206' },
  { name: 'PDFit', icon: '/works/pdfit.webp', description: '方案导出的 PDF 太大？在 Mac 上压小一点再发，文件留在本机。', url: 'https://apps.apple.com/cn/app/pdfit/id6748875907' },
];

const actionStyle = 'mt-3 inline-flex items-center gap-1 text-xs text-brand-accent group-hover:underline';
const labelStyle = 'font-mono text-[10px] uppercase tracking-[0.14em] text-stone-500';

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
      <div className="overflow-hidden rounded-sm bg-paper text-ink">
        <Link to="/blog/poster-first-ppt" className="group block focus-visible:outline-offset-[-3px]">
          <img src="/works/caseboard.webp" width="840" height="472" alt="天猫高校毕业晚会案例页设计稿" className="block h-auto w-full" />
          <div className="px-5 py-5">
            <p className={labelStyle}>Codex Skill</p>
            <h2 className="mt-1 font-serif text-xl">可编辑的案例页 PPT</h2>
            <p className="mt-2 font-serif text-sm leading-relaxed">给 Codex 照片、文案和数据，先看整页设计。定稿后拆成 PPT，下次提案还能换图、改字。</p>
            <span className={actionStyle}>看设计稿和 PPT 分层对比 <ArrowRight size={13} /></span>
          </div>
        </Link>
        <div className="relative">
          <Notch className="!w-4 !h-4 -left-2 -top-2" />
          <Notch className="!w-4 !h-4 -right-2 -top-2" />
          <DashedLine className="mx-4" />
        </div>
        <a href="https://www.thinkppt.com" className="group block px-5 py-5 focus-visible:outline-offset-[-3px]">
          <p className={labelStyle}>网站</p>
          <h2 className="mt-2"><img src="/works/thinkppt.webp" width="300" height="98" alt="ThinkPPT" className="h-auto w-28" /></h2>
          <p className="mt-2 font-serif text-sm leading-relaxed">我做的 IP 方案鉴赏站。写方案想找参考，可以按品牌或 IP 翻一翻。</p>
          <span className={actionStyle}>去 ThinkPPT 逛逛 <ArrowUpRight size={13} /></span>
        </a>
      </div>
      <div className="mt-5 divide-y divide-dashed divide-stone-300 rounded-sm bg-paper px-5">
        {apps.map(app => (
          <a key={app.name} href={app.url} className="group flex items-start gap-3 py-5">
            <img src={app.icon} width="56" height="56" alt="" className="h-14 w-14 shrink-0 rounded-xl" />
            <div>
              <div className="flex flex-wrap items-baseline gap-x-2">
                <h2 className="font-serif text-lg text-ink">{app.name}</h2><span className={labelStyle}>Mac App</span>
              </div>
              <p className="mt-1 font-serif text-sm leading-relaxed">{app.description}</p>
              <span className={actionStyle}>在 App Store 查看 <ArrowUpRight size={13} /></span>
            </div>
          </a>
        ))}
      </div>
    </section>
  );
}
