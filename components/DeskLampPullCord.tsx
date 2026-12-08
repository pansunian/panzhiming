import React, { useEffect, useRef, useState } from 'react';

const STORAGE_KEY = 'panzhiming_theme_mode';

function readInitialTheme(): 'day' | 'night' {
  try {
    return localStorage.getItem(STORAGE_KEY) === 'night' ? 'night' : 'day';
  } catch {
    return 'day';
  }
}

export const DeskLampPullCord: React.FC = () => {
  const [theme, setTheme] = useState<'day' | 'night'>(readInitialTheme);
  const [pullOffset, setPullOffset] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [justPulled, setJustPulled] = useState(false);
  const dragStartY = useRef<number | null>(null);
  const didDragToggle = useRef(false);

  const isNight = theme === 'night';

  useEffect(() => {
    const root = document.documentElement;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (isNight) {
      root.setAttribute('data-theme', 'night');
      if (meta) meta.setAttribute('content', '#121314');
    } else {
      root.removeAttribute('data-theme');
      if (meta) meta.setAttribute('content', '#e3e4e2');
    }
    try {
      localStorage.setItem(STORAGE_KEY, theme);
    } catch {
      /* Ignore storage restrictions */
    }
  }, [isNight, theme]);

  const toggleTheme = (originX?: number, originY?: number) => {
    const next: 'day' | 'night' = isNight ? 'day' : 'night';
    const doc = document as Document & {
      startViewTransition?: (cb: () => void) => { ready: Promise<void> };
    };
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (!reduced && typeof doc.startViewTransition === 'function' && originX !== undefined && originY !== undefined) {
      const maxRadius = Math.hypot(
        Math.max(originX, window.innerWidth - originX),
        Math.max(originY, window.innerHeight - originY)
      );
      const transition = doc.startViewTransition(() => {
        setTheme(next);
      });
      transition.ready.then(() => {
        document.documentElement.animate(
          {
            clipPath: [
              `circle(0px at ${originX}px ${originY}px)`,
              `circle(${maxRadius}px at ${originX}px ${originY}px)`,
            ],
          },
          {
            duration: 520,
            easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
            pseudoElement: '::view-transition-new(root)',
          }
        );
      }).catch(() => {});
    } else {
      setTheme(next);
    }
  };

  const triggerSpringClick = (x: number, y: number) => {
    setJustPulled(true);
    setPullOffset(18);
    window.setTimeout(() => {
      setPullOffset(0);
      setJustPulled(false);
    }, 170);
    toggleTheme(x, y);
  };

  const handlePointerDown = (event: React.PointerEvent<HTMLButtonElement>) => {
    dragStartY.current = event.clientY;
    didDragToggle.current = false;
    setIsDragging(true);
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLButtonElement>) => {
    if (dragStartY.current === null) return;
    const rawDelta = Math.max(0, event.clientY - dragStartY.current);
    const damped = Math.min(30, rawDelta * 0.65);
    setPullOffset(damped);
  };

  const handlePointerUp = (event: React.PointerEvent<HTMLButtonElement>) => {
    if (dragStartY.current === null) return;
    const rawDelta = event.clientY - dragStartY.current;
    dragStartY.current = null;
    setIsDragging(false);

    if (rawDelta >= 12) {
      didDragToggle.current = true;
      setPullOffset(0);
      toggleTheme(event.clientX, event.clientY);
    } else {
      setPullOffset(0);
    }
  };

  const handleClick = (event: React.MouseEvent<HTMLButtonElement>) => {
    if (didDragToggle.current) {
      didDragToggle.current = false;
      return;
    }
    const rect = event.currentTarget.getBoundingClientRect();
    triggerSpringClick(rect.left + rect.width / 2, rect.top + 38);
  };

  return (
    <>
      {/* 深夜书桌台灯顶部暖光光晕 */}
      <div className="desk-lamp-halo" aria-hidden="true" />

      {/* 电脑端：右上角极简包豪斯吊灯 + 物理拉绳开关，一眼看懂是台灯 */}
      <button
        type="button"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={() => {
          dragStartY.current = null;
          setIsDragging(false);
          setPullOffset(0);
        }}
        onClick={handleClick}
        aria-pressed={isNight}
        aria-label={isNight ? '关掉夜灯，切回日间模式' : '拉动台灯，进入深夜书桌模式'}
        title={isNight ? '点击或下拉切换回日间模式' : '点击或下拉开启深夜台灯模式'}
        className="group fixed top-0 right-6 z-[65] hidden select-none flex-col items-center px-2.5 pb-2 pt-0 touch-none md:flex lg:right-12"
      >
        {/* 吊灯灯体（固定在顶部，点亮时向下洒出微弱暖光锥） */}
        <svg
          width="42"
          height="36"
          viewBox="0 0 42 36"
          fill="none"
          aria-hidden="true"
          className="overflow-visible"
        >
          <defs>
            <radialGradient id="studio-lamp-cone" cx="50%" cy="0%" r="100%">
              <stop offset="0%" stopColor="#f6d598" stopOpacity="0.48" />
              <stop offset="55%" stopColor="#f6d598" stopOpacity="0.14" />
              <stop offset="100%" stopColor="#f6d598" stopOpacity="0" />
            </radialGradient>
          </defs>
          {/* 开灯时的柔光光锥 */}
          <path
            d="M11 26 L1 62 L41 62 L31 26 Z"
            fill="url(#studio-lamp-cone)"
            className={`transition-opacity duration-500 ${isNight ? 'opacity-100' : 'opacity-0'}`}
          />
          {/* 吊线 */}
          <line
            x1="21"
            y1="0"
            x2="21"
            y2="13"
            stroke="currentColor"
            strokeWidth="1.4"
            className="text-stone-500/70"
          />
          {/* 灯罩顶部旋钮 */}
          <rect
            x="18.5"
            y="11.5"
            width="5"
            height="3"
            rx="1"
            fill="currentColor"
            className="text-ink/75"
          />
          {/* 包豪斯半圆灯罩 */}
          <path
            d="M8.5 25.5C8.5 18.6 14.1 13.5 21 13.5C27.9 13.5 33.5 18.6 33.5 25.5H8.5Z"
            fill="currentColor"
            className={`transition-colors duration-300 ${
              isNight ? 'text-[#2f3335]' : 'text-ink/82 group-hover:text-ink'
            }`}
          />
          {/* 灯罩下沿金属边 */}
          <line
            x1="8"
            y1="25.5"
            x2="34"
            y2="25.5"
            stroke="currentColor"
            strokeWidth="1.2"
            className={isNight ? 'text-[#f3cf95]/75' : 'text-ink/85'}
          />
          {/* 露出的小灯泡 */}
          <path
            d="M17.5 25.5A3.5 3.5 0 0 0 24.5 25.5Z"
            fill={isNight ? '#f6d598' : '#d7d9d6'}
            className="transition-colors duration-300"
          />
        </svg>

        {/* 可拖拽下拉的细拉绳与小拉珠 */}
        <span
          className="-mt-[9px] flex flex-col items-center"
          style={{
            transform: `translateY(${pullOffset}px)`,
            transition: isDragging
              ? 'none'
              : justPulled
                ? 'transform 150ms ease-out'
                : 'transform 380ms cubic-bezier(0.34, 1.56, 0.64, 1)',
          }}
        >
          <span
            className={`block h-[26px] w-[1.2px] transition-colors ${
              isNight ? 'bg-[#f3cf95]/70' : 'bg-stone-500/55 group-hover:bg-ink/75'
            }`}
          />
          <span
            className={`block h-2.5 w-2.5 rounded-full border transition-all duration-300 ${
              isNight
                ? 'border-[#f6d598] bg-[#f6d598] shadow-[0_0_12px_rgba(246,213,152,0.8)]'
                : 'border-ink/60 bg-paper group-hover:border-brand-accent'
            }`}
          />
        </span>

        {/* 清晰直观的中文提示 */}
        <span
          className={`mt-1.5 font-serif text-[10px] tracking-[0.12em] transition-all duration-200 ${
            isNight
              ? 'text-[#f3cf95]/85 group-hover:text-[#f6d598]'
              : 'text-stone-500 opacity-75 group-hover:text-ink group-hover:opacity-100'
          }`}
        >
          {isNight ? '关灯' : '开灯'}
        </span>
      </button>

      {/* 手机端：右下角清晰的开灯/关灯小钮 */}
      <button
        type="button"
        onClick={(event) => {
          const rect = event.currentTarget.getBoundingClientRect();
          toggleTheme(rect.left + rect.width / 2, rect.top + rect.height / 2);
        }}
        aria-pressed={isNight}
        aria-label={isNight ? '关灯切回日间模式' : '开灯进入深夜书桌模式'}
        className="fixed bottom-4 right-4 z-[65] inline-flex items-center gap-1.5 rounded-full border border-stone-300/75 bg-paper/92 px-3 py-1.5 text-ink shadow-[0_6px_18px_rgba(0,0,0,0.12)] backdrop-blur-sm transition-colors md:hidden"
      >
        <span
          aria-hidden="true"
          className={`h-2.5 w-2.5 rounded-full transition-all duration-300 ${
            isNight
              ? 'bg-[#f6d598] shadow-[0_0_10px_rgba(246,213,152,0.9)]'
              : 'border border-stone-500 bg-transparent'
          }`}
        />
        <span className="font-serif text-[11px] tracking-wide">
          {isNight ? '关灯' : '开灯'}
        </span>
      </button>
    </>
  );
};
