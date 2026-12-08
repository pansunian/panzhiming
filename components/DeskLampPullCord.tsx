import React, { useEffect, useRef, useState } from 'react';

const STORAGE_KEY = 'panzhiming_theme_mode';
const THEME_EVENT = 'panzhiming-theme-change';

function readInitialTheme(): 'day' | 'night' {
  try {
    return localStorage.getItem(STORAGE_KEY) === 'night' ? 'night' : 'day';
  } catch {
    return 'day';
  }
}

function applyThemeToDom(next: 'day' | 'night') {
  const root = document.documentElement;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (next === 'night') {
    root.setAttribute('data-theme', 'night');
    if (meta) meta.setAttribute('content', '#121314');
  } else {
    root.removeAttribute('data-theme');
    if (meta) meta.setAttribute('content', '#e3e4e2');
  }
  try {
    localStorage.setItem(STORAGE_KEY, next);
  } catch {
    /* Ignore storage restrictions */
  }
}

export function useDeskLampTheme() {
  const [theme, setTheme] = useState<'day' | 'night'>(readInitialTheme);

  useEffect(() => {
    applyThemeToDom(theme);
  }, [theme]);

  useEffect(() => {
    const onThemeEvent = (event: Event) => {
      const next = (event as CustomEvent<'day' | 'night'>).detail;
      if (next === 'day' || next === 'night') {
        setTheme(next);
      }
    };
    window.addEventListener(THEME_EVENT, onThemeEvent);
    return () => window.removeEventListener(THEME_EVENT, onThemeEvent);
  }, []);

  const toggleTheme = (originX?: number, originY?: number) => {
    const next: 'day' | 'night' = theme === 'night' ? 'day' : 'night';
    const commit = () => {
      applyThemeToDom(next);
      setTheme(next);
      window.dispatchEvent(new CustomEvent(THEME_EVENT, { detail: next }));
    };

    const doc = document as Document & {
      startViewTransition?: (cb: () => void) => { ready: Promise<void> };
    };
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (!reduced && typeof doc.startViewTransition === 'function' && originX !== undefined && originY !== undefined) {
      const maxRadius = Math.hypot(
        Math.max(originX, window.innerWidth - originX),
        Math.max(originY, window.innerHeight - originY)
      );
      const transition = doc.startViewTransition(commit);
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
      commit();
    }
  };

  return { theme, isNight: theme === 'night', toggleTheme };
}

/* 手机端内嵌在导航栏 / 首页海报右上角的精巧迷你吊灯开关 */
export const MobileLampButton: React.FC<{ variant?: 'nav' | 'hero'; className?: string }> = ({
  variant = 'nav',
  className = '',
}) => {
  const { isNight, toggleTheme } = useDeskLampTheme();

  const handleClick = (event: React.MouseEvent<HTMLButtonElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    toggleTheme(rect.left + rect.width / 2, rect.top + rect.height / 2);
  };

  if (variant === 'hero') {
    return (
      <button
        type="button"
        onClick={handleClick}
        aria-pressed={isNight}
        aria-label={isNight ? '关灯切回日间模式' : '开灯进入深夜模式'}
        className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[9px] font-mono backdrop-blur-sm transition-all md:hidden ${
          isNight
            ? 'border-[#f6d598]/60 bg-[#181a1b]/55 text-[#f6d598]'
            : 'border-ink/20 bg-paper/75 text-ink/80 hover:bg-paper/90'
        } ${className}`}
      >
        <svg width="13" height="13" viewBox="0 0 20 20" fill="none" aria-hidden="true">
          <line x1="10" y1="1.5" x2="10" y2="5.5" stroke="currentColor" strokeWidth="1.4" />
          <path d="M4.5 12.5C4.5 8.8 7 6 10 6C13 6 15.5 8.8 15.5 12.5H4.5Z" fill="currentColor" />
          <path
            d="M8 12.5A2 2 0 0 0 12 12.5Z"
            fill={isNight ? '#f6d598' : '#ffffff'}
            stroke={isNight ? '#f6d598' : 'currentColor'}
            strokeWidth="0.9"
          />
          <line x1="10" y1="14.5" x2="10" y2="18.2" stroke="currentColor" strokeWidth="1.1" opacity="0.7" />
        </svg>
        <span>{isNight ? '关灯' : '开灯'}</span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-pressed={isNight}
      aria-label={isNight ? '关灯切回日间模式' : '开灯进入深夜模式'}
      title={isNight ? '关灯' : '开灯'}
      className={`flex h-9 w-9 items-center justify-center transition-colors md:hidden ${
        isNight ? 'text-[#f3cf95]' : 'text-stone-500 hover:text-ink'
      } ${className}`}
    >
      <svg width="18" height="18" viewBox="0 0 20 20" fill="none" aria-hidden="true">
        <line x1="10" y1="1.5" x2="10" y2="5.5" stroke="currentColor" strokeWidth="1.3" />
        <path d="M4 12.5C4 8.6 6.7 5.8 10 5.8C13.3 5.8 16 8.6 16 12.5H4Z" fill="currentColor" />
        <path
          d="M7.6 12.5A2.4 2.4 0 0 0 12.4 12.5Z"
          fill={isNight ? '#f6d598' : '#ffffff'}
          stroke={isNight ? '#f6d598' : 'currentColor'}
          strokeWidth="1"
        />
        <line x1="10" y1="15" x2="10" y2="18.5" stroke="currentColor" strokeWidth="1.1" opacity="0.65" />
      </svg>
    </button>
  );
};

export const DeskLampPullCord: React.FC = () => {
  const { isNight, toggleTheme } = useDeskLampTheme();
  const [pullOffset, setPullOffset] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [justPulled, setJustPulled] = useState(false);
  const dragStartY = useRef<number | null>(null);
  const didDragToggle = useRef(false);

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

      {/* 电脑端：右上角包豪斯吊灯 + 物理拉绳开关（白天强化乳白玻璃灯泡轮廓与灯丝细节） */}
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
        <svg
          width="44"
          height="38"
          viewBox="0 0 44 38"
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
            d="M11 26 L1 64 L43 64 L33 26 Z"
            fill="url(#studio-lamp-cone)"
            className={`transition-opacity duration-500 ${isNight ? 'opacity-100' : 'opacity-0'}`}
          />
          {/* 吊线 */}
          <line
            x1="22"
            y1="0"
            x2="22"
            y2="12.5"
            stroke="currentColor"
            strokeWidth="1.4"
            className="text-stone-600/75"
          />
          {/* 灯罩顶部旋钮 */}
          <rect
            x="19.2"
            y="11"
            width="5.6"
            height="3"
            rx="1"
            fill="currentColor"
            className="text-ink/80"
          />
          {/* 包豪斯半圆灯罩 */}
          <path
            d="M8.5 25.5C8.5 18.4 14.5 13 22 13C29.5 13 35.5 18.4 35.5 25.5H8.5Z"
            fill="currentColor"
            className={`transition-colors duration-300 ${
              isNight ? 'text-[#2f3335]' : 'text-[#2c2f30] group-hover:text-ink'
            }`}
          />
          {/* 白天灯罩左弧极淡高光，增强立体感 */}
          <path
            d="M12.5 23C13.4 18.5 16.5 15.8 20.5 15"
            stroke="#ffffff"
            strokeWidth="1.1"
            strokeLinecap="round"
            opacity={isNight ? '0.16' : '0.26'}
          />
          {/* 灯罩内壁亮沿 */}
          <line
            x1="8"
            y1="25.5"
            x2="36"
            y2="25.5"
            stroke={isNight ? '#f3cf95' : '#111212'}
            strokeWidth="1.2"
            opacity={isNight ? '0.8' : '0.9'}
          />
          {/* 清晰的乳白玻璃灯泡（白天带深色细描边与微缩灯丝，夜晚点亮暖金） */}
          <path
            d="M17.5 25.5A4.5 4.5 0 0 0 26.5 25.5Z"
            fill={isNight ? '#f6d598' : '#ffffff'}
            stroke={isNight ? '#f6d598' : '#3a3d3c'}
            strokeWidth="1.15"
            className="transition-colors duration-300"
          />
          {!isNight && (
            <path
              d="M20.3 25.8C20.8 27.6 23.2 27.6 23.7 25.8"
              stroke="#5f7d8d"
              strokeWidth="0.9"
              strokeLinecap="round"
              opacity="0.75"
            />
          )}
        </svg>

        {/* 可拖拽下拉的细拉绳与小拉珠 */}
        <span
          className="-mt-[8px] flex flex-col items-center"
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
            className={`block h-[24px] w-[1.2px] transition-colors ${
              isNight ? 'bg-[#f3cf95]/70' : 'bg-stone-600/65 group-hover:bg-ink'
            }`}
          />
          <span
            className={`block h-2.5 w-2.5 rounded-full border transition-all duration-300 ${
              isNight
                ? 'border-[#f6d598] bg-[#f6d598] shadow-[0_0_12px_rgba(246,213,152,0.8)]'
                : 'border-ink/75 bg-white group-hover:border-brand-accent'
            }`}
          />
        </span>

        {/* 清晰直观的中文提示 */}
        <span
          className={`mt-1.5 font-serif text-[10px] tracking-[0.12em] transition-all duration-200 ${
            isNight
              ? 'text-[#f3cf95]/85 group-hover:text-[#f6d598]'
              : 'text-stone-600 opacity-80 group-hover:text-ink group-hover:opacity-100'
          }`}
        >
          {isNight ? '关灯' : '开灯'}
        </span>
      </button>
    </>
  );
};
