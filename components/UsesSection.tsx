import React from 'react';
import { NavLink } from '../types';
import { InlineTicketNav } from './NavBar';
import { Notch } from './TicketUI';
import './UsesSection.css';

type Product = { name: string; image: string; note: string };

const hardware: Product[] = [
  { name: 'MacBook Pro', image: 'macbook', note: '带出门改方案。' },
  { name: 'Mac mini', image: 'mini-full', note: '留在桌上跑代码。' },
  { name: 'iPhone 16 Pro', image: 'iphone16pro-single', note: '路上碰见啥就拍啥。' },
  { name: 'Watch Ultra 4', image: 'watch-ultra4-umber', note: '抬腕瞄一眼消息。' },
  { name: '妙控键盘', image: 'keyboard', note: '稿子就靠它慢慢敲。' },
  { name: '妙控板', image: 'trackpad', note: '两指一捏，放大看图。' },
  { name: 'Sony α7C II', image: 'sony', note: '出门扫街就带它。' },
  { name: 'Pocket 4', image: 'pocket', note: '边走边拍点视频。' },
  { name: 'DJI Mic', image: 'dji-mic-kit', note: '夹在领口，录两句。' },
  { name: '得到 AI 录音卡', image: 'dedao-recorder', note: '录下会议，回头理重点。' },
];

const software: Product[] = [
  { name: 'Keynote', image: 'apps/keynote', note: '做方案，排案例。' },
  { name: 'Notion', image: 'apps/notion', note: '本站的文章都在这儿写。' },
  { name: 'ChatGPT', image: 'apps/chatgpt', note: '我的主力AIAgent。' },
  { name: 'Gemini', image: 'apps/gemini', note: '丢份方案，让它挑挑刺。' },
  { name: 'Claude', image: 'apps/claude', note: '稿子写完，让它读读。' },
  { name: 'Typeless', image: 'typeless-full', note: '懒得打字，就用嘴说。' },
  { name: 'Xcode', image: 'apps/xcode', note: '把写好的 App 跑一遍。' },
  { name: 'UU远程', image: 'apps/uuremote', note: '人在外面，连回 Mac。' },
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
                  <p>{note}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </section>
  );
}
