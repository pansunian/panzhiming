import React, { useEffect, useRef, useState } from 'react';
import { Moon, Sun } from 'lucide-react';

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
  if (next === 'night') {
    root.setAttribute('data-theme', 'night');
  } else {
    root.removeAttribute('data-theme');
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
      if (!reduced && originX !== undefined && originY !== undefined) {
        const wave = document.createElement('div');
        wave.setAttribute('aria-hidden', 'true');
        wave.className = `lamp-wave-fallback ${next === 'night' ? 'is-night' : 'is-day'}`;
        wave.style.setProperty('--wave-x', `${originX}px`);
        wave.style.setProperty('--wave-y', `${originY}px`);
        document.body.appendChild(wave);
        window.setTimeout(() => wave.remove(), 560);
      }
    }
  };

  return { theme, isNight: theme === 'night', toggleTheme };
}

/* 手机端极简明暗切换按钮（导航栏内嵌 & 首页海报右上角） */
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
        aria-label={isNight ? '切回日间模式' : '切换深夜模式'}
        className={`flex h-7 w-7 items-center justify-center rounded-full border backdrop-blur-sm transition-all duration-150 active:scale-90 md:hidden ${
          isNight
            ? 'border-[#f6d598]/45 bg-[#181a1b]/50 text-[#f6d598]'
            : 'border-ink/15 bg-paper/75 text-ink/75 hover:text-ink'
        } ${className}`}
      >
        {isNight ? <Sun size={13} strokeWidth={1.7} /> : <Moon size={13} strokeWidth={1.7} />}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-pressed={isNight}
      aria-label={isNight ? '切回日间模式' : '切换深夜模式'}
      title={isNight ? '日间模式' : '深夜模式'}
      className={`flex h-8 w-8 items-center justify-center transition-all duration-150 active:scale-90 md:hidden ${
        isNight ? 'text-[#f3cf95]' : 'text-stone-500 hover:text-ink'
      } ${className}`}
    >
      {isNight ? <Sun size={15} strokeWidth={1.65} /> : <Moon size={15} strokeWidth={1.65} />}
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
      {/* 深夜书桌台灯顶部暖光光晕（仅桌面端显示，手机端保持顶部背景纯净通透） */}
      <div className="desk-lamp-halo hidden md:block" aria-hidden="true" />

      {/* 电脑端：右上角包豪斯吊灯 + 物理拉绳开关（日夜造型完全一致，仅切换灯泡亮灭） */}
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
            className={isNight ? 'text-[#454a4d]' : 'text-[#2f3335]'}
          />
          {/* 包豪斯半圆灯罩（日夜结构与材质完全一致） */}
          <path
            d="M8.5 25.5C8.5 18.6 14.1 13.5 21 13.5C27.9 13.5 33.5 18.6 33.5 25.5H8.5Z"
            fill="currentColor"
            className={`transition-colors duration-300 ${
              isNight ? 'text-[#363b3e]' : 'text-[#2f3335] group-hover:text-ink'
            }`}
          />
          {/* 灯罩下沿金属边（日夜同结构，白天哑光香槟金、夜晚亮暖金） */}
          <line
            x1="8"
            y1="25.5"
            x2="34"
            y2="25.5"
            stroke="currentColor"
            strokeWidth="1.2"
            className={isNight ? 'text-[#f3cf95]/80' : 'text-[#c9b48a]'}
          />
          {/* 小灯泡（日夜均为实心半圆，无黑线描边，仅切换灭灯哑光与开灯暖金） */}
          <path
            d="M17.5 25.5A3.5 3.5 0 0 0 24.5 25.5Z"
            fill={isNight ? '#f6d598' : '#d6c297'}
            className="transition-colors duration-300"
          />
        </svg>

        {/* 可拖拽下拉的细拉绳与实心小拉珠（日夜外观统一） */}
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
              isNight ? 'bg-[#f3cf95]/70' : 'bg-[#8d8576]/75 group-hover:bg-ink/80'
            }`}
          />
          <span
            className={`block h-2.5 w-2.5 rounded-full transition-all duration-300 ${
              isNight
                ? 'bg-[#f6d598] shadow-[0_0_12px_rgba(246,213,152,0.8)]'
                : 'bg-[#c9b48a] group-hover:bg-[#b59c6c]'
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
    </>
  );
};
