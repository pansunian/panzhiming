import React from 'react';
import { NavLink } from '../types';
import { InlineTicketNav } from './NavBar';
import { TicketBase, Notch } from './TicketUI';
import './UsesSection.css';

const hardware = [
  { name: 'MacBook Pro', image: 'macbook' },
  { name: 'Mac mini', image: 'mini' },
  { name: 'iPhone 16 Pro', image: 'iphone' },
  { name: 'Apple Watch Ultra 4', image: 'watch' },
  { name: '妙控键盘', image: 'keyboard' },
  { name: '妙控板', image: 'trackpad' },
  { name: 'Sony α7C II', image: 'sony' },
  { name: 'DJI Osmo Pocket 4', image: 'pocket' },
  { name: 'DJI Mic 2', image: 'mic' },
];

const software = [
  { name: 'Keynote', image: 'keynote' },
  { name: 'Notion', image: 'notion' },
  { name: 'ChatGPT', image: 'chatgpt' },
  { name: 'Gemini', image: 'gemini' },
  { name: 'Claude', image: 'claude' },
  { name: 'Typeless', image: 'typeless' },
  { name: 'Xcode', image: 'xcode' },
  { name: 'UU远程', image: 'uuremote' },
];

export function UsesSection({ logoUrl, navLinks }: { logoUrl?: string; navLinks?: NavLink[] }) {
  return (
    <section className="page-enter-soft w-full" aria-labelledby="uses-title">
      <div className="relative z-40 -mx-2 mb-8 px-4 pt-4 pb-6 sm:mx-0">
        <div aria-hidden="true" className="ticket-nav-sheet pointer-events-none absolute inset-0 bg-paper" />
        <InlineTicketNav logoUrl={logoUrl} navLinks={navLinks} />
        <div className="relative mt-3 border-t border-dashed border-stone-300/70" />
      </div>
      <header className="mb-5 flex items-baseline gap-3 px-2">
        <h1 id="uses-title" className="font-serif text-[1.35rem] font-medium text-ink">在用</h1>
        <span className="font-mono text-xs text-stone-500">/ IN USE</span>
      </header>
      {[{ label: '硬件', id: 'hardware', items: hardware }, { label: '软件', id: 'software', items: software }].map(({ label, id, items }) => (
        <TicketBase key={id} className="mb-6 overflow-hidden rounded-sm">
          <section aria-labelledby={'uses-' + id}>
            <header className="relative flex items-baseline gap-2 border-b border-dashed border-stone-300 px-5 py-4">
              <h2 id={'uses-' + id} className="font-serif text-lg">{label}</h2>
              <span className="font-mono text-[10px] uppercase tracking-widest text-stone-500">{id}</span>
              <Notch className="-left-2 -bottom-2 !h-4 !w-4" />
              <Notch className="-right-2 -bottom-2 !h-4 !w-4" />
            </header>
            <ul className={'uses-grid uses-' + id}>
              {items.map(({ name, image }, index) => (
                <li key={image}>
                  <img src={'/uses/' + image + '.webp'} alt="" loading={id === 'hardware' && index === 0 ? 'eager' : 'lazy'} decoding="async" />
                  <span className="font-serif">{name}</span>
                </li>
              ))}
            </ul>
          </section>
        </TicketBase>
      ))}
    </section>
  );
}
