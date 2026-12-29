import { createContext, useContext, useEffect, useLayoutEffect } from 'react';
import { useNavigate, useLocation, useViewTransitionState, type NavigateFunction } from 'react-router-dom';

// The nested <Routes> navigator in Router 6 drops the viewTransition option.
// Keep the data router's navigate function while preserving normal modified clicks.
const TicketNavigation = createContext<NavigateFunction | null>(null);
export function useArticleClick(path: string) {
  const navigate = useContext(TicketNavigation);
  return (event: React.MouseEvent<HTMLAnchorElement>) => {
    if (!navigate || event.defaultPrevented || event.button !== 0 || event.metaKey ||
        event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    navigate(path, { viewTransition: !matchMedia('(prefers-reduced-motion: reduce)').matches });
  };
}

// React Router activates the same transition when the reader uses browser Back.
export function TicketMotion({ children }: React.PropsWithChildren) {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const transitioning = useViewTransitionState(pathname);

  useLayoutEffect(() => {
    if (!transitioning || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const page = document.documentElement;
    const article = document.querySelector('[data-article]');
    const cover = document.querySelector(article
      ? '[data-article] .ticket-cover'
      : '.article-ticket.transitioning .ticket-cover');
    if (!cover) return;

    const rect = cover.getBoundingClientRect();
    const image = cover.querySelector('img');
    if (!article && image && rect.width) {
      page.style.setProperty('--cover-zoom', String(image.getBoundingClientRect().width / rect.width));
    }
    const inView = rect.bottom > 24 && rect.top < innerHeight - 24;
    page.dataset.ticketMotion = !inView ? 'resume' : article ? 'close' : 'open';
    return () => {
      delete page.dataset.ticketMotion;
      page.style.removeProperty('--cover-zoom');
    };
  }, [transitioning]);

  useLayoutEffect(() => {
    if (document.documentElement.dataset.ticketMotion === 'open') {
      document.querySelector('[data-article]')?.closest('.page-enter-soft')?.setAttribute('data-shared-entry', '');
    }
  }, [pathname]);

  useEffect(() => {
    // Touch retains native scrolling and tap handling. Only mouse movement tilts the paper.
    const fine = matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
    let card: HTMLElement | null = null;
    let frame = 0;
    let x = 0, y = 0;
    function reset() {
      cancelAnimationFrame(frame);
      frame = 0;
      card?.style.removeProperty('--paper-x');
      card?.style.removeProperty('--paper-y');
      card = null;
    }
    function update() {
      frame = 0;
      if (!card) return;
      const bounds = card.getBoundingClientRect();
      const relative = (v: number) => Math.min(1, Math.max(-1, v * 2 - 1)).toFixed(3);
      card.style.setProperty('--paper-x', relative((x - bounds.left) / bounds.width));
      card.style.setProperty('--paper-y', relative((y - bounds.top) / bounds.height));
    }
    function move(event: PointerEvent) {
      if (event.pointerType !== 'mouse' || !fine.matches) return;
      const target = event.target instanceof Element ? event.target.closest<HTMLElement>('.motion-card, .film-ticket') : null;
      if (target !== card) reset();
      if (!target) return;
      card = target;
      x = event.clientX;
      y = event.clientY;
      if (!frame) frame = requestAnimationFrame(update);
    }
    document.addEventListener('pointermove', move, { passive: true });
    document.addEventListener('pointerleave', reset);
    window.addEventListener('blur', reset);
    return () => {
      reset();
      document.removeEventListener('pointermove', move);
      document.removeEventListener('pointerleave', reset);
      window.removeEventListener('blur', reset);
    };
  }, []);
  return <TicketNavigation.Provider value={navigate}>{children}</TicketNavigation.Provider>;
}
