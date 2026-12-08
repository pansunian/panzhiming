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
  const [drawerOpen, setDrawerOpen] = useState(false);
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

  const activeSection = sections.find((s) => s.id === activeId) || sections[0];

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
        <div className="w-full border-b border-dashed border-stone-400/35 bg-[#e3e4e2]/82 backdrop-blur-md">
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
              className="menu-paper-enter mt-2 ml-auto w-44 border border-stone-200/80 bg-paper shadow-[0_10px_24px_rgba(36,33,29,0.10)]"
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

      {/* 电脑端：藏于屏幕最右侧边缘的探索式档案书签，鼠标靠近时平滑滑出 */}
      <aside
        aria-label="首页目录"
        onMouseEnter={() => setDrawerOpen(true)}
        onMouseLeave={() => setDrawerOpen(false)}
        onFocus={() => setDrawerOpen(true)}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) {
            setDrawerOpen(false);
          }
        }}
        className="fixed right-0 top-1/2 z-40 hidden -translate-y-1/2 items-center md:flex"
      >
        <div
          className={`flex items-stretch transition-transform duration-300 ease-[cubic-bezier(0.19,1,0.22,1)] ${
            drawerOpen ? 'translate-x-0' : 'translate-x-[calc(100%-26px)]'
          }`}
        >
          {/* 露出屏幕边缘的极轻书签拉耳 */}
          <button
            type="button"
            aria-label={drawerOpen ? '收起右侧目录' : '展开右侧目录'}
            aria-expanded={drawerOpen}
            onClick={() => setDrawerOpen((prev) => !prev)}
            className="flex w-[26px] shrink-0 flex-col items-center justify-center gap-2.5 rounded-l-sm border border-r-0 border-stone-300/75 bg-paper/92 py-4 text-stone-400 shadow-[-4px_0_14px_rgba(17,18,18,0.05)] transition-colors hover:text-ink"
          >
            <span className="font-mono text-[8px] tracking-[0.2em] [writing-mode:vertical-rl]">
              {activeSection?.no || '01'}
            </span>
            <span className="flex flex-col gap-1.5" aria-hidden="true">
              {sections.map((section) => {
                const isActive = activeId === section.id;
                return (
                  <span
                    key={section.id}
                    className={`block rounded-full transition-all duration-300 ${
                      isActive
                        ? 'h-3 w-1 bg-brand-accent'
                        : 'h-1 w-1 bg-stone-400/50'
                    }`}
                  />
                );
              })}
            </span>
          </button>

          {/* 滑出展开的纸质目录存根 */}
          <div className="w-[128px] border-y border-l border-dashed border-stone-300/85 bg-paper px-3.5 py-4 shadow-[-10px_8px_24px_rgba(17,18,18,0.08)]">
            <div className="mb-3 flex items-center justify-between border-b border-dashed border-stone-300/70 pb-2">
              <span className="font-mono text-[8px] uppercase tracking-[0.22em] text-stone-400">
                Index
              </span>
              <span className="font-mono text-[8px] tracking-widest text-brand-accent">
                {activeSection?.no} / 0{sections.length}
              </span>
            </div>

            <ul className="flex flex-col gap-1.5">
              {sections.map((section) => {
                const isActive = activeId === section.id;
                return (
                  <li key={section.id}>
                    <button
                      type="button"
                      onClick={() => scrollToSection(section.id)}
                      className={`group flex w-full items-baseline justify-between rounded-sm px-1.5 py-1 text-left transition-colors ${
                        isActive
                          ? 'bg-white text-ink'
                          : 'text-stone-500 hover:bg-white/60 hover:text-ink'
                      }`}
                    >
                      <span className={`font-serif text-[12px] ${isActive ? 'font-medium text-ink' : ''}`}>
                        {section.label}
                      </span>
                      <span
                        className={`font-mono text-[9px] tracking-wider ${
                          isActive ? 'font-bold text-brand-accent' : 'text-stone-400/80'
                        }`}
                      >
                        {section.no}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>

            <div className="mt-3 flex flex-col gap-1 border-t border-dashed border-stone-300/70 pt-2.5">
              <Link
                to="/uses"
                className="flex items-center justify-between px-1.5 py-0.5 font-serif text-[11px] text-stone-500 transition-colors hover:text-brand-accent"
              >
                <span>在用</span>
                <span className="font-mono text-[8px] uppercase tracking-wider text-stone-400">Uses</span>
              </Link>
              <Link
                to="/aboutme"
                className="flex items-center justify-between px-1.5 py-0.5 font-serif text-[11px] text-stone-500 transition-colors hover:text-brand-accent"
              >
                <span>说明书</span>
                <span className="font-mono text-[8px] uppercase tracking-wider text-stone-400">Bio</span>
              </Link>
              <button
                type="button"
                onClick={scrollToTop}
                className="mt-1 inline-flex items-center justify-between px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-wider text-stone-400 transition-colors hover:text-ink"
              >
                <span>Top</span>
                <ArrowUp size={10} />
              </button>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
};
