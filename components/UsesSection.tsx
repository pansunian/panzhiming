import React, { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { NavLink } from '../types';
import { InlineTicketNav } from './NavBar';
import { Notch } from './TicketUI';
import './UsesSection.css';

type SceneKey = 'all' | 'plan' | 'build' | 'shoot';

type Product = {
  name: string;
  image: string;
  note: string;
  scenes: Exclude<SceneKey, 'all'>[];
  to?: string;
  linkLabel?: string;
};

const SCENES: { key: SceneKey; label: string }[] = [
  { key: 'all', label: '全部' },
  { key: 'plan', label: '写方案' },
  { key: 'build', label: '做产品' },
  { key: 'shoot', label: '拍片' },
];

const hardware: Product[] = [
  { name: 'MacBook Pro', image: 'macbook', note: '带出门改方案。', scenes: ['plan', 'build'] },
  { name: 'Mac mini', image: 'mini-full', note: '留在桌上跑代码。', scenes: ['build'] },
  { name: 'iPhone 16 Pro', image: 'iphone16pro-single', note: '路上碰见啥就拍啥。', scenes: ['shoot'] },
  { name: 'Watch Ultra 4', image: 'watch-ultra4-umber', note: '抬腕瞄一眼消息。', scenes: ['plan', 'shoot'] },
  { name: '妙控键盘', image: 'keyboard', note: '稿子就靠它慢慢敲。', scenes: ['plan', 'build'] },
  { name: '妙控板', image: 'trackpad', note: '两指一捏，放大看图。', scenes: ['plan', 'build'] },
  { name: 'Sony α7C II', image: 'sony', note: '出门扫街就带它。', scenes: ['shoot'], to: '/gallery', linkLabel: '看影像辑' },
  { name: 'Pocket 4', image: 'pocket', note: '边走边拍点视频。', scenes: ['shoot'] },
  { name: 'DJI Mic', image: 'dji-mic-kit', note: '夹在领口，录两句。', scenes: ['shoot'] },
  { name: '得到 AI 录音卡', image: 'dedao-recorder', note: '录下会议，回头理重点。', scenes: ['plan'] },
];

const software: Product[] = [
  { name: 'Keynote', image: 'apps/keynote', note: '做方案，排案例。', scenes: ['plan'], to: '/works', linkLabel: '看相关作品' },
  { name: 'Notion', image: 'apps/notion', note: '本站的文章都在这儿写。', scenes: ['plan'], to: '/blog', linkLabel: '读先见档案' },
  { name: 'ChatGPT', image: 'apps/chatgpt', note: '我的主力AIAgent。', scenes: ['plan', 'build'] },
  { name: 'Gemini', image: 'apps/gemini', note: '丢份方案，让它挑挑刺。', scenes: ['plan'] },
  { name: 'Claude', image: 'apps/claude', note: '稿子写完，让它读读。', scenes: ['plan', 'build'] },
  { name: 'Typeless', image: 'typeless-full', note: '懒得打字，就用嘴写。', scenes: ['plan'] },
  { name: 'Xcode', image: 'apps/xcode', note: '把写好的 App 跑一遍。', scenes: ['build'], to: '/works', linkLabel: '看做的 App' },
  { name: 'UU远程', image: 'apps/uuremote', note: '人在外面，连回 Mac。', scenes: ['build', 'plan'] },
];

export function UsesSection({ logoUrl, navLinks }: { logoUrl?: string; navLinks?: NavLink[] }) {
  const [activeScene, setActiveScene] = useState<SceneKey>('all');

  const filterItems = (items: Product[]) =>
    activeScene === 'all' ? items : items.filter((item) => item.scenes.includes(activeScene));

  const sections = [
    { label: '硬件', id: 'hardware', unit: '件', items: filterItems(hardware) },
    { label: '软件', id: 'software', unit: '款', items: filterItems(software) },
  ].filter((section) => section.items.length > 0);

  return (
    <section className="uses-page page-enter-soft" aria-labelledby="uses-title">
      <div className="uses-nav relative z-40 -mx-2 sm:mx-0">
        <div aria-hidden="true" className="ticket-nav-sheet pointer-events-none absolute inset-0 bg-paper" />
        <InlineTicketNav logoUrl={logoUrl} navLinks={navLinks} />
        <div className="relative mt-3 border-t border-dashed border-stone-300/70" />
      </div>

      <header className="uses-masthead">
        <h1 id="uses-title" className="font-serif">在用</h1>
        <span className="uses-kicker font-mono">/ IN USE</span>
      </header>

      <div className="uses-filters" role="group" aria-label="按使用场景筛选">
        {SCENES.map((scene) => {
          const isActive = activeScene === scene.key;
          return (
            <button
              key={scene.key}
              type="button"
              aria-pressed={isActive}
              onClick={() => setActiveScene(scene.key)}
              className={`uses-filter-pill font-serif ${isActive ? 'is-active' : ''}`}
            >
              {scene.label}
            </button>
          );
        })}
      </div>

      {sections.map(({ label, id, unit, items }, sectionIndex) => (
        <div key={id} className="uses-ticket-wrap">
          <section className={'uses-section uses-section-' + id} aria-labelledby={'uses-' + id}>
            <header className="uses-section-title">
              <h2 id={'uses-' + id} className="font-serif">{label}</h2>
              <span className="uses-kicker font-mono">{id}</span>
              <span className="uses-count font-mono">{items.length} {unit}</span>
              <Notch className="-left-2 -bottom-2 !h-4 !w-4" />
              <Notch className="-right-2 -bottom-2 !h-4 !w-4" />
            </header>
            <ul className={'uses-grid uses-' + id}>
              {items.map(({ name, image, note, to, linkLabel }, index) => {
                const body = (
                  <>
                    <div className="uses-image">
                      <img
                        src={'/uses/' + image + '.webp'}
                        alt=""
                        loading={id === 'hardware' && index < 3 ? 'eager' : 'lazy'}
                        decoding="async"
                      />
                    </div>
                    <div className="uses-caption">
                      <span className="uses-name font-serif">{name}</span>
                      <p>{note}</p>
                      {to && linkLabel && (
                        <span className="uses-link-cue font-mono">
                          {linkLabel}
                          <ArrowRight size={10} aria-hidden="true" />
                        </span>
                      )}
                    </div>
                  </>
                );
                return (
                  <li key={image} className={to ? 'uses-item-linked' : undefined}>
                    {to ? (
                      <Link to={to} className="uses-item-link">
                        {body}
                      </Link>
                    ) : (
                      body
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
          {sectionIndex < sections.length - 1 && <div className="h-2.5 w-full jagged-bottom bg-paper" aria-hidden="true" />}
        </div>
      ))}
    </section>
  );
}
