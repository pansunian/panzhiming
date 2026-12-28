import { useHistoryValue } from '../utils/pageHistory';
import React, { useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { NavLink, Thought } from '../types';
import { BarcodeHorizontal } from './TicketUI';
import { ArrowRight, Printer, RefreshCw, X } from 'lucide-react';
import { InlineTicketNav } from './NavBar';

interface Props {
  thoughts: Thought[];
  allThoughts?: Thought[];
  showViewAll?: boolean;
  logoUrl?: string;
  showPageNav?: boolean;
  navLinks?: NavLink[];
}

const thoughtKey = (t: Thought, fallbackIndex: number) =>
  t.id || `${t.date || ''}-${t.time || ''}-${t.content?.slice(0, 24) || fallbackIndex}`;

function renderThoughtText(content: string): React.ReactNode {
  const normalized = content.replace(/([。，！？；：、》」』】）])[ \t]+/g, '$1');
  const tokens = normalized.split(/([A-Za-z][A-Za-z'-]{4,}|\/)/g);
  return tokens.map((token, idx) => {
    if (!token) return null;
    if (token === '/') {
      return (
        <React.Fragment key={idx}>
          /<wbr />
        </React.Fragment>
      );
    }
    if (/^[A-Za-z][A-Za-z'-]{4,}$/.test(token)) {
      return (
        <span key={idx} lang="en" className="thought-en-word">
          {token}
        </span>
      );
    }
    return <React.Fragment key={idx}>{token}</React.Fragment>;
  });
}

function secureRandomInt(max: number) {
  if (max <= 1) return 0;
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    const buf = new Uint32Array(1);
    crypto.getRandomValues(buf);
    return buf[0] % max;
  }
  return Math.floor(Math.random() * max);
}

function shuffleIndices(length: number): number[] {
  const indices = Array.from({ length }, (_, idx) => idx);
  for (let i = indices.length - 1; i > 0; i -= 1) {
    const j = secureRandomInt(i + 1);
    [indices[i], indices[j]] = [indices[j], indices[i]];
  }
  return indices;
}

export const ThoughtSection: React.FC<Props> = ({ thoughts, allThoughts, showViewAll, logoUrl, showPageNav, navLinks }) => {
  const [selectedTag, setSelectedTag] = useHistoryValue<string>('tag', 'ALL');
  const [printedSlip, setPrintedSlip] = useHistoryValue<{ thought: Thought; index: number } | null>('slip', null);
  const chooseTag = (tag: string) => {
    if (tag === selectedTag) return;
    setPrintedSlip(null);
    setSelectedTag(tag);
  };
  const [printSeq, setPrintSeq] = useState(0);
  const deckRef = useRef<{ signature: string; queue: number[]; lastKey: string | null }>({
    signature: '',
    queue: [],
    lastKey: null,
  });

  const tags = useMemo(() => {
    const all = thoughts.flatMap((t) => t.tags || []).map((tag) => tag.trim()).filter(Boolean);
    return Array.from(new Set(all));
  }, [thoughts]);

  const filteredThoughts = useMemo(() => {
    if (!showPageNav || selectedTag === 'ALL') return thoughts;
    return thoughts.filter((t) => (t.tags || []).some((tag) => tag.trim() === selectedTag));
  }, [showPageNav, thoughts, selectedTag]);

  const randomPool = showPageNav
    ? filteredThoughts
    : (allThoughts && allThoughts.length > 0 ? allThoughts : thoughts);

  const handlePrintRandom = () => {
    const pool = randomPool;
    if (!pool.length) return;
    if (pool.length === 1) {
      setPrintedSlip({ thought: pool[0], index: showPageNav ? thoughts.indexOf(pool[0]) : 0 });
      setPrintSeq((c) => c + 1);
      return;
    }

    const keys = pool.map((item, idx) => thoughtKey(item, idx));
    const signature = keys.join('|');
    const state = deckRef.current;

    if (state.signature !== signature || state.queue.length === 0) {
      const nextQueue = shuffleIndices(pool.length);
      if (state.lastKey && nextQueue.length > 1 && keys[nextQueue[0]] === state.lastKey) {
        const swapPos = 1 + secureRandomInt(nextQueue.length - 1);
        [nextQueue[0], nextQueue[swapPos]] = [nextQueue[swapPos], nextQueue[0]];
      }
      state.signature = signature;
      state.queue = nextQueue;
    }

    let pickedIndex = state.queue.shift()!;
    if (state.lastKey && keys[pickedIndex] === state.lastKey && pool.length > 1) {
      pickedIndex = (pickedIndex + 1 + secureRandomInt(pool.length - 1)) % pool.length;
    }

    state.lastKey = keys[pickedIndex];
    setPrintedSlip({ thought: pool[pickedIndex], index: showPageNav ? thoughts.indexOf(pool[pickedIndex]) : pickedIndex });
    setPrintSeq((c) => c + 1);
  };

  return (
    <section className="page-enter-soft flex flex-col items-center w-full scroll-mt-12">
      {showPageNav && (
        <div className="w-full pb-10">
          <div className="relative z-40">
            <div className="ticket-nav-sheet absolute inset-0 bg-paper sm:bg-paper/95 pointer-events-none" aria-hidden="true" />
            <div className="relative px-4 pt-[calc(env(safe-area-inset-top,0px)+1rem)] pb-6">
              <InlineTicketNav logoUrl={logoUrl} navLinks={navLinks} />
              <div className="mt-3 border-t border-dashed border-stone-300/70" />
            </div>
          </div>
        </div>
      )}
      <div className="flex items-end justify-between px-2 py-6 w-full border-b border-dashed border-stone-200 relative">
         <div className="flex items-end gap-3">
            {showPageNav ? (
              <h1 className="font-serif text-[1.35rem] font-medium leading-tight text-ink">灵感商店</h1>
            ) : (
              <h2 className="font-serif text-[1.35rem] font-medium leading-tight text-ink">灵感商店</h2>
            )}
            <span className="font-mono text-xs text-stone-500 mb-1">/ THOUGHTS</span>
         </div>
         {showViewAll && (
             <Link to="/thoughts" className="inline-flex items-center gap-1 font-mono text-[10px] text-stone-400 hover:text-ink transition-colors pb-1">
                 更多灵感 <ArrowRight size={10} />
             </Link>
         )}
      </div>

      {showPageNav && tags.length > 1 && (
        <div className="mb-5 mt-4 flex w-full flex-wrap gap-2 px-2" role="group" aria-label="按标签筛选灵感">
          <button
            type="button"
            aria-pressed={selectedTag === 'ALL'}
            onClick={() => chooseTag('ALL')}
            className={`rounded-full border px-3 py-1 font-serif text-xs transition-all duration-150 active:scale-[0.97] ${
              selectedTag === 'ALL'
                ? 'border-ink bg-ink text-paper'
                : 'border-stone-300/80 bg-paper/70 text-stone-600 hover:border-brand-accent hover:text-ink'
            }`}
          >
            全部 ({thoughts.length})
          </button>
          {tags.map((tag) => {
            const active = selectedTag === tag;
            return (
              <button
                key={tag}
                type="button"
                aria-pressed={active}
                onClick={() => chooseTag(tag)}
                className={`rounded-full border px-3 py-1 font-serif text-xs transition-all duration-150 active:scale-[0.97] ${
                  active
                    ? 'border-ink bg-ink text-paper'
                    : 'border-stone-300/80 bg-paper/70 text-stone-600 hover:border-brand-accent hover:text-ink'
                }`}
              >
                #{tag}
              </button>
            );
          })}
        </div>
      )}

      <div className="w-full">
          <div className="bg-paper px-6 py-8">
              <div className="text-center border-b border-dashed border-stone-300 pb-6 mb-6">
                  <svg width="60" height="46" viewBox="0 0 60 46" fill="none" stroke="currentColor" strokeWidth="1.6"
                       strokeLinecap="round" strokeLinejoin="round" className="mx-auto block text-stone-500" aria-hidden="true">
                      {/* Shopfront, display window and entrance */}
                      <path d="M7.5 20.5V42h45V20.5M4.5 42h51" />
                      <rect x="12" y="25.5" width="19.5" height="10.5" rx=".7" />
                      <path d="M11 36.5h22M36.5 41.5v-16h11v16" />
                      <path d="m16 31.5 3-3m.5 5 4.5-4.5" strokeWidth="1.1" opacity=".55" />
                      <circle cx="44.8" cy="34" r="1" fill="currentColor" stroke="none" />
                      {/* The alternating canvas panels end in five scallops. */}
                      <path d="M3 16 8 6h44l5 10v1.5a5.4 4 0 0 1-10.8 0 5.4 4 0 0 1-10.8 0 5.4 4 0 0 1-10.8 0 5.4 4 0 0 1-10.8 0 5.4 4 0 0 1-10.8 0Z" />
                      <path fill="currentColor" stroke="none" d="M8 6h8.8l-3 10v1.5a5.4 4 0 0 1-10.8 0V16Zm17.6 0h8.8l1 10v1.5a5.4 4 0 0 1-10.8 0V16Zm17.6 0H52l5 10v1.5a5.4 4 0 0 1-10.8 0V16Z" />
                      <path d="M3 16h54M9 3.5h42" strokeWidth="1.3" />
                  </svg>
                  <div className="flex justify-between text-[9px] font-mono text-stone-400 mt-2 uppercase">
                      <span>Store No. 2049</span>
                      <span>{new Date().toDateString()}</span>
                  </div>

                  {randomPool.length > 1 && (
                    <div className="mt-4 flex justify-center">
                      <button
                        type="button"
                        onClick={handlePrintRandom}
                        className="inline-flex items-center gap-1.5 border-y border-dashed border-stone-300 px-3 py-1.5 font-mono text-[10px] tracking-[0.16em] text-stone-500 transition-colors hover:border-ink/40 hover:text-ink"
                      >
                        <Printer size={11} aria-hidden="true" />
                        <span className="max-w-[10.4em] truncate">{selectedTag === 'ALL'
                          ? (printedSlip ? '再印一张今日灵感' : '随机印一张今日灵感')
                          : `${printedSlip ? '再印' : '随机印'}一张 #${selectedTag}`}</span>
                      </button>
                    </div>
                  )}

                  {printedSlip && (
                    <div
                      key={`${printedSlip.thought.id}-${printSeq}`}
                      className="receipt-print-enter ticket-notch-tb-sm relative -mx-6 mt-5 bg-[#fcfcfa] px-6 py-4 text-left"
                    >
                      <div aria-hidden="true" className="ticket-perf-x absolute top-0 left-3 right-3 -translate-y-1/2" />
                      <div aria-hidden="true" className="ticket-perf-x absolute bottom-0 left-3 right-3 translate-y-1/2" />
                      <div className="mb-2 flex items-center justify-between font-mono text-[9px] uppercase tracking-[0.18em] text-stone-500">
                        <span>DAILY SLIP · NO.{String(printedSlip.index + 1).padStart(3, '0')}</span>
                        <div className="flex items-center gap-2.5">
                          <button
                            type="button"
                            onClick={handlePrintRandom}
                            aria-label="随机换一张灵感"
                            title="随机换一张灵感"
                            className="inline-flex items-center gap-1 text-stone-500 transition-transform duration-200 hover:text-brand-accent active:rotate-180"
                          >
                            <RefreshCw size={10} />
                          </button>
                          <button
                            type="button"
                            onClick={() => setPrintedSlip(null)}
                            aria-label="收起小票"
                            className="text-stone-500 hover:text-ink"
                          >
                            <X size={11} />
                          </button>
                        </div>
                      </div>
                      <p className="thought-copy font-serif text-[14.5px] leading-7 text-ink">{renderThoughtText(printedSlip.thought.content)}</p>
                      <div className="mt-2.5 flex items-center justify-between text-[9px] font-mono text-stone-500">
                        <span>{printedSlip.thought.date}</span>
                        <div className="flex gap-1.5">
                          {printedSlip.thought.tags.map((tag) => (
                            <span key={tag} className="border border-stone-300/80 px-1 rounded-sm text-stone-500">
                              #{tag}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
              </div>
              <div key={showPageNav ? selectedTag : 'home'} className={`space-y-8 ${showPageNav ? 'filter-fade-enter' : ''}`}>
                  {filteredThoughts.map((thought, index) => (
                      <div
                          key={thought.id}
                          data-reveal="receipt"
                          style={{ '--reveal-delay': `${Math.min(index % 4, 3) * 55}ms` } as React.CSSProperties}
                          className="motion-card receipt-reveal-item group"
                      >
                          <div className="flex justify-between items-baseline mb-2">
                              <span className="text-[10px] text-stone-300 font-[system-ui,sans-serif] tracking-widest">{String(thoughts.indexOf(thought) + 1).padStart(3, '0')}</span>
                              <span className="text-[9px] font-mono text-stone-400">{thought.date} {thought.time}</span>
                          </div>
                          <p className="thought-copy font-serif text-ink text-[15px] leading-7 mb-2">{renderThoughtText(thought.content)}</p>
                          <div className="flex justify-start gap-2 opacity-60">
                               {thought.tags.map(tag => <span key={tag} className="text-[9px] text-stone-500 border border-stone-200 px-1 rounded-sm font-[system-ui,sans-serif]">#{tag}</span>)}
                          </div>
                      </div>
                  ))}
              </div>
              <div className="border-t border-dashed border-stone-300 mt-8 pt-6 text-center">
                  <div className="flex justify-between font-bold mb-6 font-mono text-xs border-b border-stone-100 pb-4">
                      <span>TOTAL ITEMS</span>
                      <span>{filteredThoughts.length}</span>
                  </div>
                  <BarcodeHorizontal className="w-full h-10 justify-center opacity-40 mb-2" />
                  {showViewAll && (
                    <div>
                      <Link to="/thoughts" className="inline-flex font-serif text-[10px] text-stone-400 mt-2 hover:text-ink transition-colors">
                        &gt; 阅读全部灵感 &lt;
                      </Link>
                    </div>
                  )}
                  <p className="mt-4 pt-3 border-t border-dashed border-stone-200/80 font-serif text-[11px] text-stone-500">
                    喜欢这种小票感？我把它做成了一个 iPhone App{' '}
                    <Link to="/works#wenan" className="text-brand-accent hover:underline">
                      「闻案」→
                    </Link>
                  </p>
              </div>
          </div>
      </div>
    </section>
  );
};
