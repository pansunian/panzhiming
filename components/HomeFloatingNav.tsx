import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUp } from 'lucide-react';
import { NavLink } from '../types';
import { MobileLampButton } from './DeskLampPullCord';

interface HomeSectionAnchor {
  id: string;
  no: string;
  label: string;
}

interface HomeFloatingNavProps {
  navLinks?: NavLink[];
  hasGallery?: boolean;
}

export const HomeFloatingNav: React.FC<HomeFloatingNavProps> = ({ hasGallery = true }) => {
  const [rulerExpanded, setRulerExpanded] = useState(false);
  const [activeId, setActiveId] = useState<string>('home-works');
  const [showMobileHeader, setShowMobileHeader] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);

  const sections: HomeSectionAnchor[] = [
    { id: 'home-works', no: '01', label: '作品' },
    { id: 'home-blog', no: '02', label: '档案' },
    { id: 'home-thoughts', no: '03', label: '灵感' },
    ...(hasGallery ? [{ id: 'home-gallery', no: '04', label: '摄影' }] : []),
    { id: 'contact', no: hasGallery ? '05' : '04', label: '留言' },
  ];

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      const triggerY = y + window.innerHeight * 0.32;
      let current = sections[0]?.id || 'home-works';
      for (const section of sections) {
        const el = document.getElementById(section.id);
        if (el && el.offsetTop <= triggerY) {
          current = section.id;
        }
      }
      setActiveId(current);
      setShowMobileHeader(y > 380);
      const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
      setScrollProgress(maxScroll > 0 ? Math.min(1, Math.max(0, y / maxScroll)) : 0);
    };

    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [hasGallery]);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const activeSection = sections.find((s) => s.id === activeId) || sections[0];

  return (
    <>
      {/* 手机端：滑过主图后浮现的极窄吸顶票眉 + 底部墨水阅读进度线 */}
      <header
        aria-label="移动端快捷页眉"
        className={`fixed inset-x-0 top-0 z-50 transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] md:hidden ${
          showMobileHeader
            ? 'translate-y-0 opacity-100'
            : 'pointer-events-none -translate-y-full opacity-0'
        }`}
      >
        <div className="relative border-b border-dashed border-stone-300/60 bg-paper/90 px-4 pb-2 pt-[calc(env(safe-area-inset-top,0px)+0.45rem)] backdrop-blur-md">
          <div className="mx-auto flex max-w-[420px] items-center justify-between gap-2">
            <button
              type="button"
              onClick={scrollToTop}
              aria-label="回到页面顶部"
              className="flex items-center gap-2 text-left active:opacity-70"
            >
              <span className="font-serif text-[13px] font-medium tracking-[0.18em] text-ink">先见志明</span>
              <span className="text-stone-300" aria-hidden="true">/</span>
              <span className="font-mono text-[10px] tracking-[0.12em] text-brand-accent">
                {activeSection?.no} {activeSection?.label}
              </span>
            </button>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={scrollToTop}
                aria-label="返回顶部"
                className="flex h-7 items-center gap-0.5 px-1.5 font-mono text-[10px] tracking-[0.08em] text-stone-500 active:scale-95"
              >
                <ArrowUp size={11} />
                <span>TOP</span>
              </button>
              <MobileLampButton variant="nav" />
            </div>
          </div>
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-[1.5px] bg-transparent">
            <div
              className="h-full origin-left bg-brand-accent/80 transition-transform duration-100 ease-out"
              style={{ transform: `scaleX(${scrollProgress})` }}
            />
          </div>
        </div>
      </header>

      {/* 电脑端保留：无色块、建筑感极细游标刻度尺 */}
      <aside
        aria-label="首页目录"
        onMouseEnter={() => setRulerExpanded(true)}
        onMouseLeave={() => setRulerExpanded(false)}
        onFocus={() => setRulerExpanded(true)}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) {
            setRulerExpanded(false);
          }
        }}
        className="fixed right-3 top-1/2 z-40 hidden -translate-y-1/2 flex-col items-end py-4 pl-6 pr-2 md:flex lg:right-5"
      >
        <ul className="flex flex-col items-end">
          {sections.map((section, idx) => {
            const isActive = activeId === section.id;
            return (
              <li key={section.id} className="flex flex-col items-end">
                <button
                  type="button"
                  onClick={() => scrollToSection(section.id)}
                  className="group/tick flex items-center gap-2.5 py-1.5 text-right focus-visible:outline-none"
                >
                  <span
                    style={{ transitionDelay: rulerExpanded ? `${idx * 25}ms` : '0ms' }}
                    className={`font-serif text-[12px] tracking-wide transition-all duration-300 ${
                      rulerExpanded
                        ? 'translate-x-0 opacity-100'
                        : 'pointer-events-none translate-x-2 opacity-0'
                    } ${
                      isActive
                        ? 'font-medium text-ink'
                        : 'text-stone-500 group-hover/tick:text-ink'
                    }`}
                  >
                    {section.label}
                  </span>

                  <span
                    className={`font-mono text-[9px] tracking-[0.14em] transition-all duration-300 ${
                      isActive
                        ? 'font-bold text-brand-accent opacity-100'
                        : rulerExpanded
                          ? 'text-stone-400 opacity-85 group-hover/tick:text-ink'
                          : 'opacity-0'
                    }`}
                  >
                    {section.no}
                  </span>

                  <span
                    aria-hidden="true"
                    className={`block transition-all duration-300 ease-[cubic-bezier(0.19,1,0.22,1)] ${
                      isActive
                        ? 'h-[1.5px] w-6 bg-brand-accent'
                        : 'h-[1px] w-2.5 bg-stone-400/65 group-hover/tick:w-5 group-hover/tick:bg-ink'
                    }`}
                  />
                </button>

                {idx < sections.length - 1 && (
                  <div className="flex flex-col items-end gap-1.5 py-0.5 pr-0" aria-hidden="true">
                    <span className="block h-[1px] w-1 bg-stone-400/35" />
                    <span className="block h-[1px] w-1.5 bg-stone-400/30" />
                    <span className="block h-[1px] w-1 bg-stone-400/35" />
                  </div>
                )}
              </li>
            );
          })}
        </ul>

        <div
          className={`mt-3 flex flex-col items-end gap-1.5 border-t border-dashed border-stone-400/40 pt-2.5 transition-all duration-300 ${
            rulerExpanded
              ? 'translate-y-0 opacity-100'
              : 'pointer-events-none translate-y-1 opacity-0'
          }`}
        >
          <div className="flex items-center gap-2 font-serif text-[11px] text-stone-500">
            <Link to="/uses" className="transition-colors hover:text-brand-accent">在用</Link>
            <span className="opacity-35">·</span>
            <Link to="/aboutme" className="transition-colors hover:text-brand-accent">说明书</Link>
          </div>
          <button
            type="button"
            onClick={scrollToTop}
            className="inline-flex items-center gap-1 font-mono text-[9px] uppercase tracking-[0.18em] text-stone-400 transition-colors hover:text-ink"
          >
            <span>Top</span>
            <ArrowUp size={9} />
          </button>
        </div>
      </aside>
    </>
  );
};
