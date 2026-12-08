import React, { useEffect, useId, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUp, BookOpen, Home, Menu, X } from 'lucide-react';
import { NavLink } from '../types';
import { getDrawerNavLinks } from '../utils/navigation';

interface HomeSectionAnchor {
  id: string;
  no: string;
  label: string;
}

interface HomeFloatingNavProps {
  navLinks?: NavLink[];
  hasGallery?: boolean;
}

export const HomeFloatingNav: React.FC<HomeFloatingNavProps> = ({ navLinks, hasGallery = true }) => {
  const [visible, setVisible] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [rulerExpanded, setRulerExpanded] = useState(false);
  const [activeId, setActiveId] = useState<string>('home-works');
  const menuId = useId();
  const navRef = useRef<HTMLDivElement>(null);

  const links = getDrawerNavLinks(navLinks);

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
      setVisible(y > 460);
      if (y <= 460) setMenuOpen(false);

      const triggerY = y + window.innerHeight * 0.32;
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
    return () => window.removeEventListener('scroll', onScroll);
  }, [hasGallery]);

  useEffect(() => {
    if (!menuOpen) return;
    const onPointerDown = (event: PointerEvent) => {
      if (navRef.current && !navRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [menuOpen]);

  const scrollToTop = () => {
    setMenuOpen(false);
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
      {/* 仅手机端保留：与画布同色的贴顶轻雾眉栏 */}
      <div
        ref={navRef}
        className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 md:hidden ${
          visible
            ? 'translate-y-0 opacity-100'
            : '-translate-y-full opacity-0 pointer-events-none'
        }`}
      >
        <div className="w-full border-b border-dashed border-stone-400/35 bg-bg/82 backdrop-blur-md">
          <div className="mx-auto flex max-w-[420px] items-center justify-between px-4 py-2">
            <button
              type="button"
              onClick={scrollToTop}
              aria-label="回到顶部"
              className="flex items-center gap-2 py-0.5 text-ink/80 transition-opacity hover:opacity-70"
            >
              <img
                src="/pwa-icon-192.png?v=portrait-blue"
                width={22}
                height={22}
                alt=""
                className="h-[22px] w-[22px] rounded-full object-cover"
              />
              <span className="font-serif text-[13px] tracking-wide">先见志明</span>
            </button>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={scrollToTop}
                aria-label="返回顶部"
                title="返回顶部"
                className="flex h-8 w-8 items-center justify-center text-stone-500 transition-colors hover:text-ink"
              >
                <ArrowUp size={14} />
              </button>
              <span className="h-3 border-l border-stone-400/40" aria-hidden="true" />
              <button
                type="button"
                aria-label={menuOpen ? '收起导航' : '展开导航'}
                aria-expanded={menuOpen}
                aria-controls={menuOpen ? menuId : undefined}
                onClick={() => setMenuOpen((prev) => !prev)}
                className={`flex h-8 w-8 items-center justify-center transition-colors ${
                  menuOpen ? 'text-brand-accent' : 'text-ink/80 hover:text-ink'
                }`}
              >
                <div className={`transition-transform duration-300 ${menuOpen ? 'rotate-90' : 'rotate-0'}`}>
                  {menuOpen ? <X size={16} /> : <Menu size={16} />}
                </div>
              </button>
            </div>
          </div>
        </div>

        {menuOpen && (
          <div className="mx-auto max-w-[420px] px-4">
            <nav
              id={menuId}
              aria-label="快速导航"
              className="menu-paper-enter mt-2 ml-auto w-44 border border-stone-200/80 bg-paper shadow-[0_10px_24px_rgba(36,33,29,0.12)]"
            >
              <div className="flex flex-col">
                {links.map((link) => {
                  if (link.path === '/') {
                    return (
                      <button
                        key={link.id}
                        type="button"
                        onClick={scrollToTop}
                        className="nav-popover-link flex min-h-[40px] w-full items-center justify-between border-b border-dashed border-stone-200 px-3.5 py-2 text-left transition-colors hover:bg-stone-50"
                      >
                        <div className="flex items-baseline gap-2">
                          <span className="font-serif text-[13px] text-brand-accent">{link.label}</span>
                          <span className="font-mono text-[8px] uppercase tracking-widest text-stone-400">{link.en}</span>
                        </div>
                        <Home size={13} aria-hidden="true" className="text-ink/70" />
                      </button>
                    );
                  }
                  return (
                    <Link
                      key={link.id}
                      to={link.path}
                      onClick={() => setMenuOpen(false)}
                      className="nav-popover-link flex min-h-[40px] items-center justify-between border-b border-dashed border-stone-200 px-3.5 py-2 transition-colors hover:bg-stone-50"
                    >
                      <span className="font-serif text-[13px] text-ink">{link.label}</span>
                      <span className="font-mono text-[8px] uppercase tracking-widest text-stone-400">
                        {link.en}
                      </span>
                    </Link>
                  );
                })}
                <Link
                  to="/aboutme"
                  onClick={() => setMenuOpen(false)}
                  className="nav-popover-link flex min-h-[40px] items-center justify-between px-3.5 py-2 transition-colors hover:bg-stone-50"
                >
                  <span className="font-serif text-[13px] text-ink">我的说明书</span>
                  <BookOpen size={12} className="text-stone-400" />
                </Link>
              </div>
            </nav>
          </div>
        )}
      </div>

      {/* 电脑端：无色块、建筑感极细游标刻度尺，平时静浮最右侧边缘，鼠标靠近后向左优雅舒展 */}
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
                  {/* 平时隐藏、探索展开时轻柔浮现的中文标题 */}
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

                  {/* 编号：当前项始终微弱可见，展开时全部显现 */}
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

                  {/* 游标刻度短线（零色块，悬停/激活时精准伸长） */}
                  <span
                    aria-hidden="true"
                    className={`block transition-all duration-300 ease-[cubic-bezier(0.19,1,0.22,1)] ${
                      isActive
                        ? 'h-[1.5px] w-6 bg-brand-accent'
                        : 'h-[1px] w-2.5 bg-stone-400/65 group-hover/tick:w-5 group-hover/tick:bg-ink'
                    }`}
                  />
                </button>

                {/* 两个主刻度之间的精细毫米微刻度 */}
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

        {/* 展开时在刻度尺下方浮现的轻量跨页快捷入口 */}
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
