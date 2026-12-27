import type { Profile, BlogPost, PhotoGroup } from '../types';
import { blogCover } from './imageOptimizer';
import { works } from '../components/WorksSection';
import { getBlogPath, getGalleryPath } from './routes';

type IndexData = { profile: Profile; posts: BlogPost[]; gallery: PhotoGroup[]; about?: BlogPost };
const site = '先见志明';
const author = '潘志明';

export function searchMetadata(path: string, data: IndexData, base = 'https://panzhiming.com') {
  const { profile, posts, gallery, about } = data;
  const absolute = (relative: string) => new URL(relative, base).href;
  const imageUrl = (src?: string) => {
    try {
      if (src && /^https?:/.test(absolute(src))) return absolute(src);
    } catch { /* Invalid cover, use the site's public share card. */ }
    return absolute('/og-image.jpg?v=portrait-ticket');
  };
  const sections: Record<string, [string, string]> = {
    '/': ['一个营销人的 AI Studio', '先见志明是潘志明的个人主页，记录高校营销、AI 产品开发、Notion 个人系统和纪实摄影实践。'],
    '/aboutme': ['潘志明的个人说明书', about?.excerpt || '潘志明在西安从事高校营销，用 AI 开发独立网站与应用，也拍摄纪实摄影作品。'],
    '/works': ['作品', '潘志明用 AI 开发的独立网站、应用与工具，包括' + works.map(w => w.name).join('、') + '。'],
    '/blog': ['先见档案', '潘志明关于高校营销、AI 产品开发和 Notion 的文章，收录营销寓言与产品制作过程。'],
    '/gallery': ['纪实摄影', '潘志明的纪实摄影系列，记录高速收费站、旅行与日常生活。'],
    '/uses': ['在用', '潘志明写方案、做产品和拍片时使用的硬件和软件。'],
    '/thoughts': ['灵感商店', '潘志明关于营销、AI 和日常生活的短笔记。']
  };
  let route = path.replace(/\/index\.html$/, '').replace(/\/$/, '') || '/';
  const post = posts.find(p => route === getBlogPath(p) || route === '/blog/' + p.id);
  const album = gallery.find(g => route === getGalleryPath(g) || route === '/gallery/' + g.id);
  // The personal manual is also a Notion post. Give both addresses one identity.
  const isManual = route === '/aboutme' || Boolean(post && post.id === about?.id);
  if (isManual) route = '/aboutme';
  else if (post) route = getBlogPath(post);
  else if (album) route = getGalleryPath(album);
  if (!sections[route] && !post && !album) return null;

  const article = isManual ? undefined : post;
  const title = article?.title || album?.title || sections[route]?.[0] || site;
  const description = article?.excerpt || album?.description || album?.homeCaption || sections[route]?.[1] || title;
  const pageTitle = route === '/' ? site + '｜' + title : title + (album ? '｜纪实摄影' : '') + '｜' + site;
  const image = imageUrl(isManual ? blogCover(about) : blogCover(article) || album?.coverUrl || (route === '/gallery' ? gallery[0]?.coverUrl : ''));
  const url = absolute(route);
  const person = { '@id': absolute('/#person') };
  const website = { '@id': absolute('/#website') };
  const pageId = url + '#page';
  const graph: object[] = [
    {
      '@type': 'Person', ...person, name: author, alternateName: [site, 'Pan Zhiming'],
      url: absolute('/aboutme'), image: absolute('/panzhiming.webp'),
      description: about?.excerpt || profile.bio, knowsAbout: profile.tags,
      sameAs: (profile.socials || []).filter(s => s.platform !== 'XIAOYUZHOU').map(s => s.url).filter(s => /^https:\/\/[^/]+\/[^/?#]/i.test(s))
    },
    { '@type': 'WebSite', ...website, name: site, alternateName: '潘志明个人主页', url: absolute('/'), inLanguage: 'zh-CN', publisher: person }
  ];
  let mainEntity: object | undefined;
  if (article) {
    mainEntity = { '@id': url + '#article' };
    graph.push({
      '@type': 'BlogPosting', ...mainEntity, url, headline: title, description, image,
      mainEntityOfPage: { '@id': pageId }, inLanguage: 'zh-CN', author: person, publisher: person,
      datePublished: article.date || undefined, dateModified: article.lastEditedTime || undefined,
      articleSection: article.category, keywords: article.tags?.join(', ') || undefined
    });
  } else if (isManual || route === '/') {
    mainEntity = person;
  } else if (route === '/works' || route === '/blog' || route === '/gallery') {
    const items = route === '/works' ? works.map(w => ({
      '@type': 'CreativeWork', '@id': url + '#' + w.cover, name: w.name,
      description: w.description, creator: person, genre: w.type, url: w.url || url + '#' + w.cover,
      ...(w.storeUrl && { sameAs: w.storeUrl }),
      ...((w.story || w.example) && { subjectOf: { '@type': 'BlogPosting', url: absolute(w.story || w.example) } })
    })) : route === '/blog' ? posts.map(p => ({
      '@type': 'CreativeWork', name: p.title, url: absolute(p.id === about?.id ? '/aboutme' : getBlogPath(p))
    })) : gallery.map(g => ({ '@type': 'ImageGallery', name: g.title, url: absolute(getGalleryPath(g)) }));
    mainEntity = { '@type': 'ItemList', numberOfItems: items.length,
      itemListElement: items.map((item, i) => ({ '@type': 'ListItem', position: i + 1, item })) };
  }
  const parent = article ? '/blog' : album ? '/gallery' : '';
  const crumbs = route === '/' ? [] : ['/', ...(parent ? [parent] : []), route];
  if (crumbs.length) graph.push({
    '@type': 'BreadcrumbList', '@id': url + '#breadcrumbs',
    itemListElement: crumbs.map((r, i) => ({
      '@type': 'ListItem', position: i + 1, name: r === '/' ? site : sections[r]?.[0] || title, item: absolute(r)
    }))
  });
  graph.push({
    '@type': isManual ? 'ProfilePage' : album ? 'ImageGallery' : article || route === '/' ? 'WebPage' : 'CollectionPage',
    '@id': pageId, url, name: pageTitle, description, inLanguage: 'zh-CN', isPartOf: website, author: person,
    mainEntity, ...(album && { image, creator: person }),
    ...(crumbs.length && { breadcrumb: { '@id': url + '#breadcrumbs' } })
  });
  const shareTitle = article ? title : album ? title + '｜纪实摄影' : pageTitle;
  return {
    pageTitle, url, graph: { '@context': 'https://schema.org', '@graph': graph },
    meta: {
      description, 'og:type': article ? 'article' : 'website', 'og:site_name': site, 'og:locale': 'zh_CN',
      'og:url': url, 'og:title': shareTitle, 'og:description': description, 'og:image': image,
      'og:image:alt': shareTitle, 'twitter:card': 'summary_large_image', 'twitter:title': shareTitle,
      'twitter:description': description, 'twitter:image': image
    }
  };
}

// Client navigation must replace the previous route's metadata as well as its title.
export function updatePageHead(path: string, data: IndexData) {
  const page = searchMetadata(path, data);
  if (!page) return;
  document.title = page.pageTitle;
  document.querySelector<HTMLLinkElement>('link[rel="canonical"]')?.setAttribute('href', page.url);
  for (const [key, value] of Object.entries(page.meta)) {
    const attr = key.startsWith('og:') ? 'property' : 'name';
    document.querySelector(`meta[${attr}="${key}"]`)?.setAttribute('content', value);
  }
  const schema = document.querySelector('script[type="application/ld+json"]');
  if (schema) schema.textContent = JSON.stringify(page.graph).replace(/</g, '\\u003c');
}
