import React from 'react';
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

function GalleryDiaryCard({ group, index }: { group: PhotoGroup; index: number }) {
  const edition = editions.get(group.title);
  const roll = group.ticketNumber?.match(/^P-(\d+)$/i);
  const number = String(roll ? Number(roll[1]) : index + 1).padStart(2, '0');
  const date = group.date?.replace(/\./g, '-');
  const parsed = new Date(date);
  const weekday = Number.isNaN(parsed.getTime()) ? '' : ['周日', '周一', '周二', '周三', '周四', '周五', '周六'][parsed.getUTCDay()];

  return (
    <Link to={getGalleryPath(group)} className="film-card" data-edition={edition} aria-label={group.title}>
      <div className="film-stage">
        <div className="film-can" aria-hidden="true">
          <span className="film-lid" /><span className="film-spindle" />
          <span className="film-base" /><span className="film-gate" />
        </div>
        <div className="film-label">
          <span className="film-number">ROLL {number}</span>
          <h3 className={edition ? 'film-lettering' : 'film-plain-title'}>
            <span className={edition ? 'sr-only' : undefined}>{group.title}</span>
          </h3>
          <span className="film-count">{group.count} SHOTS</span>
        </div>
        <div className="film-strip" aria-hidden="true">
          <span className="film-index">{number}</span>
          <div className="film-frame">
            {group.coverUrl && <img src={group.coverUrl} alt="" loading="lazy" decoding="async" />}
          </div>
        </div>
      </div>
      <p className="film-note">{group.description || `${group.count} 张影像，记录一个现场。`}</p>
      <div className="film-footer">
        <div className="film-place">
          {group.location && <><MapPin size={12} aria-hidden="true" /><span>{group.location.replace(/\+/g, '、')}</span></>}
        </div>
        {date && <time dateTime={weekday ? date : undefined}>{date.replace(/-/g, '.')}<small>{weekday}</small></time>}
      </div>
    </Link>
  );
}

export const GalleryDiarySection: React.FC<Props> = ({ groups, onViewAll, title = "纪实摄影", logoUrl, showPageNav, navLinks }) => {
  if (!groups.length) return null;

  return (
    <section className="page-enter-soft scroll-mt-24 w-full">
      {showPageNav && (
        <div className="-mx-2 mb-10 sm:mx-0">
          <div className="relative z-40">
            <div className="ticket-nav-sheet absolute inset-0 bg-paper sm:bg-paper/95 pointer-events-none" aria-hidden="true" />
            <div className="relative px-4 pt-4 pb-6">
              <InlineTicketNav logoUrl={logoUrl} navLinks={navLinks} />
              <div className="mt-3 border-t border-dashed border-stone-300/70" />
            </div>
          </div>
        </div>
      )}
      <div className="flex items-end justify-between mb-6 px-2">
         <div className="flex items-end gap-3">
            <h2 className="font-serif text-[1.35rem] font-medium leading-tight text-ink">{title}</h2>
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
      <div className="flex flex-col gap-5 w-full">
        {groups.map((group, idx) => <GalleryDiaryCard key={group.id} group={group} index={idx} />)}
      </div>
    </section>
  );
};
