import { NavLink } from '../types';

export const HOME_LINK: NavLink = { id: 'home', path: '/', label: '首页', en: 'HOME' };
export const WORKS_LINK: NavLink = { id: 'works', path: '/works', label: '作品', en: 'WORKS' };
export const BLOG_LINK: NavLink = { id: 'blog', path: '/blog', label: '博客', en: 'BLOG' };
export const THOUGHTS_LINK: NavLink = { id: 'thoughts', path: '/thoughts', label: '灵感', en: 'NOTES' };
export const GALLERY_LINK: NavLink = { id: 'gallery', path: '/gallery', label: '摄影', en: 'GALLERY' };
export const USES_LINK: NavLink = { id: 'uses', path: '/uses', label: '在用', en: 'USES' };

export const DEFAULT_NAV_LINKS: NavLink[] = [
  WORKS_LINK,
  BLOG_LINK,
  THOUGHTS_LINK,
  GALLERY_LINK,
  USES_LINK,
];

const pathAliases: Record<string, string> = {
  '': '/',
  '/': '/',
  '/home': '/',
  '/index': '/',
  '/works': '/works',
  '/work': '/works',
  '/uses': '/uses',
  '/photos': '/gallery',
  '/photo': '/gallery',
  '/gallery': '/gallery',
  '/idea': '/thoughts',
  '/ideas': '/thoughts',
  '/note': '/thoughts',
  '/notes': '/thoughts',
  '/thought': '/thoughts',
  '/thoughts': '/thoughts',
  '/article': '/blog',
  '/articles': '/blog',
  '/post': '/blog',
  '/posts': '/blog',
  '/blog': '/blog',
};

export const normalizeNavPath = (value: string) => {
  if (!value) return '/';

  try {
    const parsed = new URL(value, 'https://panzhiming.com');
    const isOwnSite = /(^|\.)panzhiming\.com$/.test(parsed.hostname);
    if (!isOwnSite && value.startsWith('http')) return value;
    const normalized = parsed.pathname.replace(/\/+$/, '') || '/';
    return pathAliases[normalized.toLowerCase()] || normalized;
  } catch {
    const normalized = value.startsWith('/') ? value : `/${value}`;
    return pathAliases[normalized.toLowerCase()] || normalized;
  }
};

const inferNavId = (path: string, label: string) => {
  if (path === '/') return 'home';
  if (path === '/works') return 'works';
  if (path === '/uses') return 'uses';
  if (path.startsWith('/gallery')) return 'gallery';
  if (path.startsWith('/thoughts')) return 'thoughts';
  if (path.startsWith('/blog')) return 'blog';
  return label.toLowerCase().replace(/\s+/g, '-');
};

const inferNavEn = (path: string) => {
  if (path === '/') return 'HOME';
  if (path === '/works') return 'WORKS';
  if (path === '/uses') return 'USES';
  if (path.startsWith('/gallery')) return 'GALLERY';
  if (path.startsWith('/thoughts')) return 'NOTES';
  if (path.startsWith('/blog')) return 'BLOG';
  return '';
};

export const normalizeNavLinks = (links?: NavLink[]) => {
  if (!Array.isArray(links) || links.length === 0) return DEFAULT_NAV_LINKS;

  const byPath = new Map<string, NavLink>();
  for (const link of links) {
    const path = normalizeNavPath(link.path);
    const label = link.label?.trim();
    if (!label || !path || path === '/') continue;
    if (!byPath.has(path)) {
      byPath.set(path, {
        id: link.id || inferNavId(path, label),
        path,
        label,
        en: link.en || inferNavEn(path),
      });
    }
  }

  // Ensure canonical sections exist in a clean, predictable order.
  const ordered: NavLink[] = [
    byPath.get('/works') || WORKS_LINK,
    byPath.get('/blog') || BLOG_LINK,
    byPath.get('/thoughts') || THOUGHTS_LINK,
    byPath.get('/gallery') || GALLERY_LINK,
    byPath.get('/uses') || USES_LINK,
  ];

  // Append any extra custom routes from Notion if present.
  const known = new Set(ordered.map((item) => item.path));
  for (const item of byPath.values()) {
    if (!known.has(item.path)) ordered.push(item);
  }

  return ordered;
};

export const getDrawerNavLinks = (links?: NavLink[]) => [
  HOME_LINK,
  ...normalizeNavLinks(links).filter((link) => link.path !== '/'),
];
