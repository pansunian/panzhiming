import React from 'react';
import { NavLink } from '../types';
import { InlineTicketNav } from './NavBar';
import { Notch } from './TicketUI';
import './UsesSection.css';

type Product = { name: string; image: string; note?: string };

const hardware: Product[] = [
  { name: 'MacBook Pro', image: 'macbook' },
  { name: 'Mac mini', image: 'mini-full' },
  { name: 'iPhone 16 Pro', image: 'iphone' },
  { name: 'Apple Watch Ultra 4', image: 'watch' },
  { name: '妙控键盘', image: 'keyboard' },
  { name: '妙控板', image: 'trackpad' },
  { name: 'Sony α7C II', image: 'sony' },
  { name: 'DJI Osmo Pocket 4', image: 'pocket' },
  { name: 'DJI Mic 2', image: 'mic' },
];

const software: Product[] = [
  { name: 'Keynote', image: 'keynote', note: '做方案，排案例。' },
  { name: 'Notion', image: 'notion', note: '这个网站的文章就在这儿写。' },
  { name: 'ChatGPT', image: 'chatgpt' },
  { name: 'Gemini', image: 'gemini' },
  { name: 'Claude', image: 'claude' },
  { name: 'Typeless', image: 'typeless-full' },
  { name: 'Xcode', image: 'xcode' },
  { name: 'UU远程', image: 'uuremote' },
];

export function UsesSection({ logoUrl, navLinks }: { logoUrl?: string; navLinks?: NavLink[] }) {
  return (
    <section className="uses-page page-enter-soft" aria-labelledby="uses-title">
      <div className="uses-nav relative z-40">
        <div aria-hidden="true" className="ticket-nav-sheet pointer-events-none absolute inset-0 bg-paper" />
        <InlineTicketNav logoUrl={logoUrl} navLinks={navLinks} />
      </div>
      <header className="uses-masthead">
        <h1 id="uses-title" className="font-serif">在用</h1>
        <span className="uses-kicker font-mono">/ IN USE</span>
      </header>
      {[{ label: '硬件', id: 'hardware', items: hardware }, { label: '软件', id: 'software', items: software }].map(({ label, id, items }) => (
        <section key={id} className={'uses-section uses-section-' + id} aria-labelledby={'uses-' + id}>
          <header className="uses-section-title">
            <h2 id={'uses-' + id} className="font-serif">{label}</h2>
            <span className="uses-kicker font-mono">{id}</span>
            <span className="uses-count font-mono">{items.length} {id === 'hardware' ? '件' : '款'}</span>
            <Notch className="-left-2 -bottom-2 !h-4 !w-4" />
            <Notch className="-right-2 -bottom-2 !h-4 !w-4" />
          </header>
          <ul className={'uses-grid uses-' + id}>
            {items.map(({ name, image, note }, index) => (
              <li key={image}>
                <div className="uses-image">
                  <img src={'/uses/' + image + '.webp'} alt="" loading={id === 'hardware' && index < 3 ? 'eager' : 'lazy'} decoding="async" />
                </div>
                <div className="uses-caption">
                  <span className="font-serif">{name}</span>
                  {note && <p>{note}</p>}
                </div>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </section>
  );
}
