import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUp } from 'lucide-react';
import { NavLink } from '../types';

interface HomeSectionAnchor {
  id: string;
  no: string;
  label: string;
}

interface HomeFloatingNavProps {
  navLinks?: NavLink[];
  hasGallery?: boolean;
}

let previewShown = false;

export const HomeFloatingNav: React.FC<HomeFloatingNavProps> = ({ hasGallery = true }) => {
  const [rulerExpanded, setRulerExpanded] = useState(false);
  const [activeId, setActiveId] = useState<string>('home-works');
  const [showMobileTop, setShowMobileTop] = useState(false);
  const [preview, setPreview] = useState(false);
  useEffect(() => {
    if (previewShown || !window.matchMedia('(min-width: 768px)').matches) return;
    setPreview(true);
    const timer = window.setTimeout(() => {
      previewShown = true;
      setPreview(false);
    }, 1600);
    return () => window.clearTimeout(timer);
  }, []);

  const sections: HomeSectionAnchor[] = [
    { id: 'home-works', no: '01', label: '作品' },
    { id: 'home-blog', no: '02', label: '档案' },
    { id: 'home-thoughts', no: '03', label: '灵感' },
    ...(hasGallery ? [{ id: 'home-gallery', no: '04', label: '摄影' }] : []),
    { id: 'contact', no: hasGallery ? '05' : '04', label: '留言' },
  ];

  useEffect(() => {
    const onScroll = () => {
      setShowMobileTop(window.scrollY > 560);
      const triggerY = window.scrollY + window.innerHeight * 0.32;
      let current = sections[0]?.id || 'home-works';
      for (const section of sections) {
        const el = document.getElementById(section.id);
        if (el && el.offsetTop <= triggerY) {
          current = section.id;
        }
      }
      setActiveId(current);
    };

    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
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

  return (
    <>
    {/* 电脑端：无色块、建筑感极细游标刻度尺 */}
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
                aria-current={isActive ? 'location' : undefined}
                className="group/tick flex items-center gap-2.5 py-1.5 text-right focus-visible:outline-none"
              >
                <span
                  style={{ transitionDelay: rulerExpanded ? `${idx * 25}ms` : '0ms' }}
                  className={`font-serif text-[12px] tracking-wide transition-all duration-300 ${
                    rulerExpanded || preview || isActive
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
                      : rulerExpanded || preview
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

    {/* 手机端首页回顶纸质浮钮（与详情页一致，不设顶部悬浮条） */}
    <button
      type="button"
      onClick={scrollToTop}
      aria-label="返回页面顶部"
      disabled={!showMobileTop}
      aria-hidden={!showMobileTop}
      className={`fixed right-4 bottom-[calc(1.25rem+env(safe-area-inset-bottom,0px))] z-40 flex h-9 items-center gap-1 rounded-full border border-stone-300/80 bg-paper/92 px-3 font-mono text-[10px] tracking-[0.14em] text-ink/80 shadow-sm backdrop-blur-md transition-all duration-300 active:scale-95 md:hidden ${
        showMobileTop
          ? 'translate-y-0 opacity-100'
          : 'pointer-events-none translate-y-3 opacity-0'
      }`}
    >
      <ArrowUp size={11} />
      <span>TOP</span>
    </button>
    </>
  );
};
