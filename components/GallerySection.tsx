import React, { useEffect, useRef } from 'react';
import './GallerySection.css';
import { Link } from 'react-router-dom';
import { NavLink, PhotoGroup } from '../types';
import { ArrowRight, MapPin } from 'lucide-react';
import { InlineTicketNav } from './NavBar';
import { getGalleryPath } from '../utils/routes';

interface Props {
  groups: PhotoGroup[];
  onViewAll?: boolean;
  title?: string;
  logoUrl?: string;
  showPageNav?: boolean;
  navLinks?: NavLink[];
}

const editions = new Map([
  ['100个高速收费站', 'toll'],
  ['到此一游', 'travel'],
  ['有人放烟花', 'fireworks'],
  ['瞬间', 'instant'],
]);

function GalleryDiaryCard({ group, index, ticket }: { group: PhotoGroup; index: number; ticket: boolean }) {
  const edition = editions.get(group.title);
  const roll = group.ticketNumber?.match(/^P-(\d+)$/i);
  const number = String(roll ? Number(roll[1]) : index + 1).padStart(2, '0');
  const years = group.shootingYears;

  const canister = (
      <div className="film-stage" aria-hidden="true">
        <span className="film-leader" aria-hidden="true" />
        <div className="film-can" aria-hidden="true">
          <span className="film-lid" /><span className="film-spindle" />
          <svg className="film-base" viewBox="0 0 100 12" preserveAspectRatio="none">
            <path fill="url(#gallery-rim)" d="M0 .8C4 3 25 4.2 50 4.2S96 3 100 .8Q101.1 .8 101.1 2.1V7.9Q101.1 8.9 100 9.2C91 11 70 12 50 12S9 11 0 9.2Q-1.1 8.9-1.1 7.9V2.1Q-1.1 .8 0 .8Z" />
          </svg>
        </div>
        <div className="film-label">
          <span className="film-number">ROLL {number}</span>
          <div className={edition ? 'film-lettering' : 'film-plain-title'}>
            <span className={edition ? 'sr-only' : undefined}>{group.title}</span>
          </div>
          {group.coverUrl && (
            <div className="film-frame" aria-hidden="true">
              <img src={group.coverUrl} alt="" loading="lazy" decoding="async" />
            </div>
          )}
          <span className="film-count">{group.count} SHOTS</span>
        </div>
      </div>
  );
  const caption = ticket ? group.description : (group.homeCaption || group.description);
  const note = caption && <p className="film-note">{caption}</p>;
  const locationText = group.location?.replace(/\+/g, '、').trim() || '';
  const dates = !!years?.length && <span className="film-years">{years.join('-')} 年</span>;
  const ticketDates = !!years?.length && <span className="film-years">{years.join('–')}</span>;

  return (
    <Link
      to={getGalleryPath(group)}
      className={ticket ? 'film-card film-ticket' : 'film-card'}
      data-edition={edition}
      data-reveal=""
      style={{ '--reveal-delay': `${Math.min(index % 4, 3) * 50}ms` } as React.CSSProperties}
      aria-label={group.title}
    >
      {ticket ? (
        <>
          <div className="film-ticket-stub">{canister}</div>
          <div className="film-ticket-info">
            <div className="film-ticket-head">
              <h3>{group.title}</h3>
              {ticketDates}
            </div>
            {note}
            {locationText && (
              <div className="film-ticket-foot">
                <MapPin size={10.5} className="film-place-icon" aria-hidden="true" />
                <span className="film-place" title={locationText}>{locationText}</span>
              </div>
            )}
          </div>
        </>
      ) : (
        <>{canister}{note}{dates}</>
      )}
    </Link>
  );
}

export const GalleryDiarySection: React.FC<Props> = ({ groups, onViewAll, title = "纪实摄影", logoUrl, showPageNav, navLinks }) => {
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const container = sectionRef.current;
    if (!container || typeof IntersectionObserver === 'undefined') return;
    const cards = Array.from(container.querySelectorAll<HTMLElement>('.film-card'));
    if (!cards.length) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          entry.target.classList.toggle('is-in-view', entry.isIntersecting);
        }
      },
      { rootMargin: '-14% 0px -18% 0px', threshold: 0.35 }
    );

    cards.forEach((card) => observer.observe(card));
    return () => observer.disconnect();
  }, [groups.length, showPageNav]);

  if (!groups.length) return null;

  return (
    <section ref={sectionRef} className="page-enter-soft scroll-mt-24 w-full">
      {showPageNav && (
        <div className="mb-10">
          <div className="relative z-40">
            <div className="ticket-nav-sheet absolute inset-0 bg-paper sm:bg-paper/95 pointer-events-none" aria-hidden="true" />
            <div className="relative px-4 pt-[calc(env(safe-area-inset-top,0px)+1rem)] pb-6">
              <InlineTicketNav logoUrl={logoUrl} navLinks={navLinks} />
              <div className="mt-3 border-t border-dashed border-stone-300/70" />
            </div>
          </div>
        </div>
      )}
      <div className="flex items-end justify-between mb-6 px-2">
         <div className="flex items-end gap-3">
            {showPageNav ? (
              <h1 className="font-serif text-[1.35rem] font-medium leading-tight text-ink">{title}</h1>
            ) : (
              <h2 className="font-serif text-[1.35rem] font-medium leading-tight text-ink">{title}</h2>
            )}
            <span className="font-mono text-xs text-stone-500 mb-1">/ GALLERY</span>
         </div>
         {onViewAll ? (
             <Link to="/gallery" className="inline-flex items-center gap-1 font-mono text-[10px] text-stone-400 hover:text-ink transition-colors pb-1">
                 更多相册 <ArrowRight size={10} />
             </Link>
         ) : (
             <span className="font-mono text-[10px] tracking-wider text-stone-500 pb-1">{String(groups.length).padStart(2, '0')} 卷</span>
         )}
      </div>
      <svg width="0" height="0" className="absolute" aria-hidden="true" focusable="false">
        <defs>
          <linearGradient id="gallery-rim">
            <stop stopColor="#484c49" /><stop offset=".29" stopColor="#767a75" />
            <stop offset=".62" stopColor="#5d625d" /><stop offset="1" stopColor="#464a47" />
          </linearGradient>
          <clipPath id="gallery-wrap" clipPathUnits="objectBoundingBox">
            <path d="M0 0C0 .044 .224 .079 .5 .079S1 .044 1 0V.921C1 .965 .776 1 .5 1S0 .965 0 .921Z" />
          </clipPath>
        </defs>
      </svg>
      <div className={showPageNav ? 'film-ticket-list' : 'film-shelf'}>
        {groups.map((group, idx) => <GalleryDiaryCard key={group.id} group={group} index={idx} ticket={!!showPageNav} />)}
      </div>
    </section>
  );
};
