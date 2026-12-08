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
    setPullOffset(20);
    window.setTimeout(() => {
      setPullOffset(0);
      setJustPulled(false);
    }, 180);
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
    // Elastic damping so the cord feels physically weighted
    const damped = Math.min(34, rawDelta * 0.65);
    setPullOffset(damped);
  };

  const handlePointerUp = (event: React.PointerEvent<HTMLButtonElement>) => {
    if (dragStartY.current === null) return;
    const rawDelta = event.clientY - dragStartY.current;
    dragStartY.current = null;
    setIsDragging(false);

    if (rawDelta >= 14) {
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
    triggerSpringClick(rect.left + rect.width / 2, rect.bottom - 18);
  };

  return (
    <>
      {/* 深夜书桌台灯顶部暖光光晕 */}
      <div className="desk-lamp-halo" aria-hidden="true" />

      {/* 电脑端：右上角实体台灯拉绳（支持点击或下拉拖拽，带弹性回弹） */}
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
        aria-label={isNight ? '拉动拉绳，切换回日间自然光模式' : '拉动拉绳，点亮深夜书桌台灯模式'}
        title={isNight ? '拉一下关灯 · 回到日间模式' : '拉一下开灯 · 进入深夜书桌模式'}
        className="group fixed top-0 right-7 z-[65] hidden select-none flex-col items-center px-3 pb-3 pt-0 text-stone-500 touch-none md:flex lg:right-14"
      >
        <span
          className="flex flex-col items-center"
          style={{
            transform: `translateY(${pullOffset}px)`,
            transition: isDragging
              ? 'none'
              : justPulled
                ? 'transform 160ms ease-out'
                : 'transform 380ms cubic-bezier(0.34, 1.56, 0.64, 1)',
          }}
        >
          {/* 顶部微缩金属出线口 */}
          <span className="block h-1 w-3 rounded-b-sm bg-stone-400/60" />
          {/* 细长拉绳 */}
          <span className="block h-[54px] w-[1.5px] bg-current opacity-45 transition-opacity group-hover:opacity-75" />
          {/* 陶瓷/暖光拉珠 */}
          <span
            className={`relative block h-[18px] w-[11px] rounded-full border-[1.5px] transition-all duration-300 ${
              isNight
                ? 'border-[#f3cf95] bg-[#f3cf95] shadow-[0_0_18px_rgba(243,207,149,0.75)]'
                : 'border-current bg-paper group-hover:border-brand-accent'
            }`}
          />
        </span>
        <span className="mt-2 font-mono text-[8px] uppercase tracking-[0.2em] opacity-45 transition-opacity group-hover:opacity-90">
          {isNight ? 'ON' : 'LAMP'}
        </span>
      </button>

      {/* 手机端：右下角克制的小灯珠切换钮，不遮挡顶部导航 */}
      <button
        type="button"
        onClick={(event) => {
          const rect = event.currentTarget.getBoundingClientRect();
          toggleTheme(rect.left + rect.width / 2, rect.top + rect.height / 2);
        }}
        aria-pressed={isNight}
        aria-label={isNight ? '切换回日间自然光模式' : '点亮深夜书桌台灯模式'}
        className="fixed bottom-4 right-4 z-[65] inline-flex items-center gap-2 rounded-full border border-stone-300/70 bg-paper/92 px-3 py-1.5 text-ink shadow-[0_6px_18px_rgba(0,0,0,0.12)] backdrop-blur-sm transition-colors md:hidden"
      >
        <span
          aria-hidden="true"
          className={`h-2.5 w-2.5 rounded-full transition-all duration-300 ${
            isNight
              ? 'bg-[#f3cf95] shadow-[0_0_10px_rgba(243,207,149,0.9)]'
              : 'border border-stone-500 bg-transparent'
          }`}
        />
        <span className="font-mono text-[9px] uppercase tracking-[0.16em]">
          {isNight ? 'ON' : 'LAMP'}
        </span>
      </button>
    </>
  );
};
