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
      {/* 滚动过首屏后浮现的顶部迷你切页导航 */}
      <div
        ref={navRef}
        className={`fixed top-3 left-1/2 z-50 w-[calc(100%-1.5rem)] max-w-[404px] -translate-x-1/2 transition-all duration-300 ${
          visible
            ? 'translate-y-0 opacity-100'
            : '-translate-y-3 opacity-0 pointer-events-none'
        }`}
      >
        <div className="border border-stone-300/75 bg-paper/95 shadow-[0_8px_20px_rgba(17,18,18,0.08)] backdrop-blur-sm">
          <div className="flex items-center justify-between gap-2 px-3.5 py-2">
            <button
              type="button"
              onClick={scrollToTop}
              aria-label="回到顶部"
              className="flex items-center gap-2 py-0.5 text-ink/85 transition-opacity hover:opacity-75"
            >
              <img
                src="/pwa-icon-192.png?v=portrait-blue"
                width={24}
                height={24}
                alt=""
                className="h-6 w-6 rounded-full object-cover"
              />
              <span className="font-serif text-[13px] tracking-wide">先见志明</span>
            </button>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={scrollToTop}
                aria-label="返回顶部"
                title="返回顶部"
                className="flex h-8 w-8 items-center justify-center text-stone-500 transition-colors hover:bg-stone-200/55 hover:text-ink"
              >
                <ArrowUp size={14} />
              </button>
              <span className="h-3.5 border-l border-stone-300/70" aria-hidden="true" />
              <button
                type="button"
                aria-label={menuOpen ? '收起导航' : '展开导航'}
                aria-expanded={menuOpen}
                aria-controls={menuOpen ? menuId : undefined}
                onClick={() => setMenuOpen((prev) => !prev)}
                className={`flex h-8 w-8 items-center justify-center transition-colors ${
                  menuOpen
                    ? 'text-brand-accent'
                    : 'text-ink/80 hover:bg-stone-200/55 hover:text-ink'
                }`}
              >
                <div className={`transition-transform duration-300 ${menuOpen ? 'rotate-90' : 'rotate-0'}`}>
                  {menuOpen ? <X size={16} /> : <Menu size={16} />}
                </div>
              </button>
            </div>
          </div>
          <div className="mx-3 border-t border-dashed border-stone-300/65" aria-hidden="true" />
        </div>

        {menuOpen && (
          <nav
            id={menuId}
            aria-label="快速导航"
            className="menu-paper-enter mt-1.5 ml-auto w-44 border border-stone-200/80 bg-paper shadow-[0_10px_24px_rgba(36,33,29,0.12)]"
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
        )}
      </div>

      {/* 桌面宽屏右侧悬浮票根目录 */}
      <aside
        aria-label="首页目录"
        className="fixed top-1/2 left-[calc(50%+244px)] z-30 hidden -translate-y-1/2 flex-col gap-2.5 border-l border-dashed border-stone-400/50 pl-3.5 xl:flex"
      >
        <span className="font-mono text-[8px] uppercase tracking-[0.24em] text-stone-400">
          Index
        </span>
        <ul className="flex flex-col gap-2">
          {sections.map((section) => {
            const isActive = activeId === section.id;
            return (
              <li key={section.id}>
                <button
                  type="button"
                  onClick={() => scrollToSection(section.id)}
                  className={`group flex items-baseline gap-2 text-left transition-colors ${
                    isActive ? 'text-ink' : 'text-stone-400 hover:text-stone-600'
                  }`}
                >
                  <span
                    className={`font-mono text-[9px] tracking-wider transition-colors ${
                      isActive ? 'text-brand-accent font-bold' : 'text-stone-400/80'
                    }`}
                  >
                    {section.no}
                  </span>
                  <span className={`font-serif text-[12px] ${isActive ? 'font-medium' : ''}`}>
                    {section.label}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
        <button
          type="button"
          onClick={scrollToTop}
          className={`mt-1 inline-flex items-center gap-1 font-mono text-[9px] uppercase tracking-wider text-stone-400 transition-opacity hover:text-ink ${
            visible ? 'opacity-100' : 'opacity-0 pointer-events-none'
          }`}
        >
          <ArrowUp size={10} />
          Top
        </button>
      </aside>
    </>
  );
};
