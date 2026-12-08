import React, { useEffect, useState } from 'react';

const STORAGE_KEY = 'panzhiming_film_mode';

function readInitialMode(): 'color' | 'bw' {
  try {
    return localStorage.getItem(STORAGE_KEY) === 'bw' ? 'bw' : 'color';
  } catch {
    return 'color';
  }
}

export const FilmModeToggle: React.FC = () => {
  const [mode, setMode] = useState<'color' | 'bw'>(readInitialMode);

  useEffect(() => {
    const root = document.documentElement;
    if (mode === 'bw') {
      root.setAttribute('data-film-mode', 'bw');
    } else {
      root.removeAttribute('data-film-mode');
    }
    try {
      localStorage.setItem(STORAGE_KEY, mode);
    } catch {
      /* Ignore storage restrictions */
    }
  }, [mode]);

  const isBW = mode === 'bw';

  return (
    <button
      type="button"
      onClick={() => setMode((prev) => (prev === 'bw' ? 'color' : 'bw'))}
      aria-pressed={isBW}
      aria-label={isBW ? '切换回彩色原片模式' : '切换为黑白银盐模式（悬停显影恢复彩色）'}
      title={isBW ? '黑白银盐模式 · 悬停图片显影恢复彩色' : '切换黑白银盐模式'}
      className="fixed bottom-4 right-4 z-40 inline-flex items-center gap-2 rounded-full border border-stone-300/80 bg-paper/92 px-3 py-1.5 text-ink shadow-[0_6px_18px_rgba(17,18,18,0.08)] backdrop-blur-sm transition-all duration-200 hover:border-ink/45 sm:bottom-5 sm:right-5"
    >
      <span
        aria-hidden="true"
        className="relative flex h-3.5 w-3.5 items-center justify-center overflow-hidden rounded-full border border-ink/55"
      >
        <span
          className={`absolute inset-y-0 left-0 w-1/2 transition-colors duration-300 ${
            isBW ? 'bg-ink' : 'bg-brand-accent'
          }`}
        />
        <span
          className={`absolute inset-y-0 right-0 w-1/2 transition-colors duration-300 ${
            isBW ? 'bg-paper' : 'bg-[#d89b6a]'
          }`}
        />
      </span>
      <span className="font-mono text-[9px] uppercase tracking-[0.16em] text-ink/85">
        {isBW ? 'B&W' : 'COLOR'}
      </span>
      <span className="hidden font-serif text-[10px] text-stone-500 sm:inline">
        {isBW ? '银盐' : '原片'}
      </span>
    </button>
  );
};
