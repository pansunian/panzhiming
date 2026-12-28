import { useEffect, useLayoutEffect, useReducer } from 'react';
import { useLocation, useNavigationType } from 'react-router-dom';

interface Position {
  y: number;
  link?: { href: string; top: number };
}

// Keep history local to this tab, without touching React Router's history state.
const entries = new Map<string, { position?: Position; values: Map<string, unknown> }>();
function entry(key: string) {
  if (!entries.has(key)) {
    if (entries.size >= 80) entries.delete(entries.keys().next().value!);
    entries.set(key, { values: new Map() });
  }
  return entries.get(key)!;
}

export function useHistoryValue<T>(name: string, initial: T) {
  const { key } = useLocation();
  const [, refresh] = useReducer((n: number) => n + 1, 0);
  const value = (entries.get(key)?.values.get(name) as T | undefined) ?? initial;
  return [value, (next: T) => {
    entry(key).values.set(name, next);
    refresh();
  }] as const;
}

const useBrowserLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

// Mount inside Suspense so the destination is present before measuring it.
export function PagePosition() {
  const { key, pathname, hash } = useLocation();
  const action = useNavigationType();
  useBrowserLayoutEffect(() => {
    const current = entry(key);
    const saved = action === 'POP' ? current.position : undefined;
    const workId = pathname.replace(/\/$/, '') === '/works' && hash.slice(1);
    const root = document.getElementById('root')!;
    let observer: ResizeObserver | undefined;
    let timer: number | undefined;
    let restoring = Boolean(saved || workId);
    const inputs = ['wheel', 'touchstart', 'pointerdown', 'keydown'];
    const stop = () => {
      restoring = false;
      observer?.disconnect();
      window.clearTimeout(timer);
      inputs.forEach(type => window.removeEventListener(type, stop, true));
    };
    const remember = () => {
      if (!restoring) current.position = { y: window.scrollY };
    };
    const capture = (event: MouseEvent) => {
      const link = event.target instanceof Element && event.target.closest('a[href]');
      if (!(link instanceof HTMLAnchorElement) || link.origin !== location.origin ||
          link.target === '_blank' || event.metaKey || event.ctrlKey || event.shiftKey) return;
      current.position = { y: window.scrollY, link: { href: link.href, top: link.getBoundingClientRect().top } };
    };
    const restore = () => {
      const work = workId && document.getElementById(workId);
      if (!saved && work) {
        work.scrollIntoView({ block: 'start', behavior: 'instant' });
        return;
      }
      const link = saved?.link;
      // Several links (e.g. the profile and footer) may point to the same page.
      const distance = (el: HTMLAnchorElement) =>
        Math.abs(window.scrollY + el.getBoundingClientRect().top - (saved?.y ?? 0) - (link?.top ?? 0));
      const anchor = link && Array.from(root.querySelectorAll<HTMLAnchorElement>('main a[href]'))
        .filter(el => el.href === link.href && el.getClientRects().length)
        .sort((a, b) => distance(a) - distance(b))[0];
      anchor?.closest('[data-reveal]')?.setAttribute('data-revealed', 'true');
      const top = anchor && link
        ? window.scrollY + anchor.getBoundingClientRect().top - link.top
        : saved?.y ?? 0;
      window.scrollTo({ top, behavior: 'instant' });
      if (anchor && document.activeElement === document.body) anchor.focus({ preventScroll: true });
    };

    if (restoring) {
      root.dataset.restoring = 'true';
      inputs.forEach(type => window.addEventListener(type, stop, { capture: true, passive: true }));
      if (typeof ResizeObserver !== 'undefined') {
        observer = new ResizeObserver(restore);
        observer.observe(root);
      }
      timer = window.setTimeout(stop, 2000);
    }
    restore();
    window.addEventListener('scroll', remember, { passive: true });
    document.addEventListener('click', capture, true);
    return () => {
      stop();
      delete root.dataset.restoring;
      window.removeEventListener('scroll', remember);
      document.removeEventListener('click', capture, true);
    };
  }, [key, action, pathname, hash]);
  return null;
}
