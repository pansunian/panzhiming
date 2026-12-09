import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { NavLink } from '../types';
import { getDrawerNavLinks } from '../utils/navigation';

// 扁平化半圆打孔，移除任何阴影，实现纯粹的切割感
export const Notch = ({ className = "" }: { className?: string }) => (
  <div 
    className={`w-8 h-8 rounded-full absolute z-30 bg-texture pointer-events-none ${className}`} 
  />
);

// 虚线装饰
export const DashedLine = ({ vertical = false, className = "" }: { vertical?: boolean, className?: string }) => (
  <div className={`${vertical ? 'h-full w-[0px] border-l' : 'w-full h-[0px] border-t'} border-dashed border-stone-300/70 ${className}`} />
);

export const TicketBase: React.FC<{ children: React.ReactNode; className?: string; color?: string; }> = ({ children, className = "", color = "bg-paper" }) => {
  return <div className={`${color} text-ink relative ${className}`}>{children}</div>;
};

const HORIZONTAL_BARS = [1,0,1,1,0,1,0,0,1,1,0,0,1,0,1,1,1,0,1,0,0,1,0,1,1,0,1,0,1,0];
const VERTICAL_BARS = [1,0,0,1,1,0,1,0,0,1,0,1,1,0,1];
const SMALL_BARS = [1,0,1,1,0,0,1,0,1,0,1,1,0,1,0,0,1,1,0,1];

export const BarcodeHorizontal = ({ className = "" }: { className?: string }) => (
    <div className={`flex justify-center gap-[3px] h-8 ${className}`}>
        {HORIZONTAL_BARS.map((wide, i) => (
            <div key={i} className={`bg-ink h-full ${wide ? 'w-[3px]' : 'w-[1px]'}`} />
        ))}
    </div>
);

export const BarcodeVertical = ({ className = "" }: { className?: string }) => (
    <div className={`flex flex-col gap-[2px] w-full h-full opacity-70 ${className}`}>
        {VERTICAL_BARS.map((tall, i) => (
            <div key={i} className={`bg-ink w-full ${tall ? 'h-2' : 'h-[2px]'}`} />
        ))}
    </div>
);

export const BarcodeSmall = ({ className = "" }: { className?: string }) => (
    <div className={`flex justify-between w-full overflow-hidden ${className}`}>
        {SMALL_BARS.map((wide, i) => (
            <div key={i} className={`bg-ink h-full ${wide ? 'w-[2px]' : 'w-[1px]'}`} />
        ))}
    </div>
);

export const FooterSignature = () => (
    <span className="flex flex-col items-center gap-1 px-4">
        <span className="whitespace-nowrap font-serif font-bold tracking-[0.3em]">先见志明</span>
        <span className="whitespace-nowrap font-mono text-[0.7em] tracking-[0.4em]">PANZHIMING.COM</span>
    </span>
);

export const TicketFooter = () => (
    <footer className="ticket-notch-t bg-paper-dark p-6 sm:p-8 relative">
        <div aria-hidden="true" className="pointer-events-none absolute top-0 left-5 right-5 border-t border-dashed border-stone-300/60" />
        <div className="flex justify-between items-center text-[10px] opacity-30">
            <div className="w-8 h-10 overflow-hidden shrink-0"><BarcodeVertical /></div>
            <FooterSignature />
            <div className="w-8 h-10 overflow-hidden shrink-0"><BarcodeVertical /></div>
        </div>
    </footer>
);

interface ListTicketFooterProps {
  navLinks?: NavLink[];
  archiveLabel?: string;
}

export const ListTicketFooter: React.FC<ListTicketFooterProps> = ({ navLinks, archiveLabel }) => {
  const location = useLocation();
  const links = getDrawerNavLinks(navLinks);
  const year = new Date().getFullYear();

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="ticket-footer-sheet relative bg-paper px-[18px] pt-5 pb-4 transition-colors">
      <div className="flex items-center justify-between gap-2.5 border-b border-dashed border-stone-300/80 pb-3">
        <nav aria-label="栏目快速跳转" className="flex flex-wrap items-center gap-x-[11px] gap-y-1.5 font-serif text-[12px]">
          {links.map((link) => {
            const isHome = link.path === '/';
            const isActive = isHome
              ? location.pathname === '/'
              : location.pathname === link.path || location.pathname.startsWith(`${link.path}/`);
            return (
              <Link
                key={link.id}
                to={link.path}
                aria-current={isActive ? 'page' : undefined}
                className={`relative transition-colors ${
                  isActive
                    ? 'font-semibold text-ink after:absolute after:inset-x-0 after:-bottom-[3px] after:h-[1.5px] after:bg-brand-accent after:content-[""]'
                    : 'text-stone-600 hover:text-brand-accent'
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>
        <button
          type="button"
          onClick={scrollToTop}
          aria-label="回到页面顶部"
          className="shrink-0 py-0.5 font-mono text-[10.5px] tracking-[0.06em] text-stone-500 transition-all hover:-translate-y-0.5 hover:text-brand-accent"
        >
          ↑ TOP
        </button>
      </div>

      <div className="flex items-end justify-between gap-3 pt-3.5">
        <Link to="/" aria-label="先见志明，返回首页" className="group flex flex-col gap-0.5">
          <span className="whitespace-nowrap font-serif text-[13px] font-semibold tracking-[0.28em] text-ink transition-colors group-hover:text-brand-accent">
            先见志明
          </span>
          <span className="whitespace-nowrap font-mono text-[9px] tracking-[0.34em] text-stone-500">
            PANZHIMING.COM
          </span>
        </Link>
        <div className="flex flex-col items-end gap-1.5 font-mono leading-none">
          {archiveLabel && (
            <span className="text-[9.5px] tracking-[0.12em] text-stone-500 uppercase">
              {archiveLabel}
            </span>
          )}
          <span className="text-[9px] tracking-[0.1em] text-stone-400">© {year}</span>
        </div>
      </div>
    </footer>
  );
};
