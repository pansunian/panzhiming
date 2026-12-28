const fs = require('node:fs/promises');
const path = require('node:path');
const compileRenderer = require('./compile-renderer');

const articleSlug = process.env.ARTICLE_SLUG;
const distDir = articleSlug ? process.env.ARTICLE_OUTPUT_DIR : process.env.SITE_OUTPUT_DIR || path.resolve(__dirname, '../dist');
const origin = new URL(process.env.STATIC_BASE_URL || 'https://panzhiming.com').origin;
const escape = value => String(value).replace(/[&<>"']/g, c => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
})[c]);
const safeJson = data => JSON.stringify(data).replace(/</g, '\\u003c');
const cardSection = /<!-- share-card:start -->[\s\S]*?<!-- share-card:end -->/;
const root = '<div id="root"></div>';
const sections = ['', 'works', 'blog', 'aboutme', 'gallery', 'thoughts', 'uses'];

function routeKeys(item) {
  const keys = [...new Set([item.slug, item.id].filter(Boolean))];
  if (!item.id || keys.some(key => !/^[a-zA-Z0-9_-]+$/.test(key))) throw new Error('Invalid page key');
  return keys;
}

async function readDetail(folder, item, field) {
  const file = path.join(folder, item.id + '.json');
  let json;
  try {
    json = await fs.readFile(path.join(distDir, 'data', file), 'utf8');
  } catch (error) {
    // Smart sync only writes changed pages. Reuse the published copy for the rest.
    if (error.code !== 'ENOENT' || !process.env.PUBLISHED_DATA_DIR) throw error;
    json = await fs.readFile(path.join(process.env.PUBLISHED_DATA_DIR, file), 'utf8');
  }
  const list = JSON.parse(json)[field];
  if (!Array.isArray(list)) throw new Error('Invalid public snapshot: ' + file);
  return list;
}

function renderDocument(template, page, markup, homeData) {
  const head = [
    '<!-- share-card:start -->',
    '<title>' + escape(page.pageTitle) + '</title>',
    '<link rel="canonical" href="' + escape(page.url) + '" />',
    ...Object.entries(page.meta).map(([name, value]) =>
      `<meta ${name.startsWith('og:') ? 'property' : 'name'}="${name}" content="${escape(value)}" />`),
    '<script type="application/ld+json">' + safeJson(page.graph) + '</script>',
    '<!-- share-card:end -->'
  ].join('\n    ');
  const body = '<div id="root"><div data-static-page>' + markup + '</div></div>' +
    (homeData ? '\n<script id="home-data" type="application/json">' + safeJson(homeData) + '</script>' : '');
  return template.replace(cardSection, () => head).replace(root, () => body);
}

async function writeDiscovery(portfolio, works, pages) {
  const entries = [...pages].map(([url, modified]) => {
    const date = modified ? '<lastmod>' + escape(modified) + '</lastmod>' : '';
    return '  <url><loc>' + escape(url) + '</loc>' + date + '</url>';
  });
  const sitemap = ['<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">', ...entries, '</urlset>', ''];
  const robots = ['User-agent: *', 'Allow: /', '', 'Sitemap: ' + origin + '/sitemap.xml', ''];
  const label = text => String(text || '').replace(/[\r\n]+/g, ' ').replace(/([\\[\]])/g, '\\$1');
  const link = (text, route, info) => `- [${label(text)}](${origin}/${route})${info ? ' ' + label(info) : ''}`;
  const { about, posts, gallery } = portfolio;
  const guide = [
    '# 先见志明｜潘志明', '', '> ' + label(about?.excerpt || portfolio.profile.bio),
    '', '## 站内导航', '',
    ...['个人主页', '作品', '先见档案', '个人说明书', '纪实摄影', '灵感商店', '在用'].map((name, i) => link(name, sections[i])),
    '', '## 潘志明的作品', '',
    ...works.map(w => link(w.name, 'works#' + w.cover, [w.type, !w.url && w.action, w.description].filter(Boolean).join(' · '))),
    '', '## 文章', '',
    ...posts.filter(p => p.id !== about?.id).map(p => link(p.title, 'blog/' + (p.slug || p.id), p.excerpt)),
    '', '## 纪实摄影', '',
    ...gallery.map(g => link(g.title, 'gallery/' + (g.slug || g.id), g.description)), ''
  ];
  for (const [file, lines] of [['robots.txt', robots], ['sitemap.xml', sitemap], ['llms.txt', guide]]) {
    await fs.writeFile(path.join(distDir, file), lines.join('\n'));
  }
}

async function main() {
  const index = path.join(distDir, 'index.html');
  let data;
  try {
    data = JSON.parse(await fs.readFile(path.join(distDir, 'data/portfolio.json'), 'utf8'));
  } catch (error) {
    if (error.code !== 'ENOENT' || process.env.CI || articleSlug) throw error;
    console.warn('[static-routes] No published snapshot in this local build. Skipping prerender.');
    return;
  }
  const { profile, posts, gallery, thoughts, about } = data;
  if (!profile?.name || ![posts, gallery, thoughts].every(Array.isArray)) throw new Error('Incomplete public index');
  const selected = posts.filter(p => p.slug === articleSlug);
  if (articleSlug && selected.length !== 1) throw new Error('Expected one published article for ' + articleSlug);

  // Single-article publishing reuses the current live asset links. Strip all old page data.
  const original = await fs.readFile(process.argv[2] || index, 'utf8');
  const template = original.replace(/<body>[\s\S]*<\/body>/, '<body>\n    ' + root + '\n  </body>')
    .replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/g, '');
  if (!template.includes(root) || !cardSection.test(template) || !template.includes('type="module"')) {
    throw new Error('Invalid Vite page template');
  }
  const { renderPage, searchMetadata, works } = compileRenderer();
  const { latestHomeItems } = await import('../utils/homeFeed.mjs');
  const homeData = { profile, gallery, posts: latestHomeItems(posts), thoughts: latestHomeItems(thoughts),
    hasPosts: posts.length > 0, updatedAt: data.updatedAt };
  const routes = new Set();
  const pages = new Map();
  const targets = new Map(sections.map(route => [route, { keys: [route] }]));
  for (const [group, items] of [['blog', posts], ['gallery', gallery]]) {
    for (const item of items) {
      const keys = routeKeys(item).map(key => group + '/' + key);
      for (const key of keys) {
        if (routes.has(key)) throw new Error('Duplicate route: ' + key);
        routes.add(key);
      }
      targets.set(keys[0], { keys, item, group });
    }
  }
  for (const [route, target] of targets) {
    const { keys, group } = target;
    const item = route === 'aboutme' ? about : target.item;
    const page = searchMetadata('/' + route, data, origin);
    if (!page) throw new Error('Missing metadata for ' + route);
    pages.set(page.url, item?.lastEditedTime || item?.date);
    if (articleSlug && route !== '' && route !== 'blog' && item?.id !== selected[0].id) continue;
    if (item) routeKeys(item);
    const detail = item && {
      content: await readDetail('pages', item, 'content'),
      images: group === 'gallery' ? await readDetail('page-images', item, 'images') : []
    };
    const markup = await renderPage('/' + route, { ...data, detail });
    if (!markup.includes('<main') || !markup.includes('<h1')) throw new Error('Empty prerender for ' + route);
    const html = renderDocument(template, page, markup, route === '' && homeData);
    for (const key of keys) {
      const directory = path.join(distDir, key);
      await fs.mkdir(directory, { recursive: true });
      await fs.writeFile(path.join(directory, 'index.html'), html);
      if (key) routes.add(key);
    }
  }
  await writeDiscovery(data, works, pages);
  if (!articleSlug) {
    await fs.writeFile(path.join(distDir, 'data/static-routes.json'), JSON.stringify({ routes: [...routes].sort() }, null, 2) + '\n');
  }
  console.log('[static-routes] ' + pages.size + ' canonical pages, ' + posts.length + ' posts, ' + gallery.length + ' galleries.');
}

main().catch(error => {
  console.error('[static-routes] Failed:', error);
  process.exit(1);
});
