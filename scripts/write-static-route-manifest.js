const fs = require('node:fs/promises');
const path = require('node:path');

const articleSlug = process.env.ARTICLE_SLUG;
const distDir = articleSlug ? process.env.ARTICLE_OUTPUT_DIR : path.resolve(__dirname, '../dist');
const siteUrl = new URL(process.env.STATIC_BASE_URL || 'https://panzhiming.com');
const cardSection = /<!-- share-card:start -->[\s\S]*?<!-- share-card:end -->/;
const homeDataTag = /<script id="home-data" type="application\/json">[\s\S]*?<\/script>\n?/;
const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (char) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
})[char]);

function resolveCoverUrl(imageUrl) {
  let cover = new URL('/og-image.jpg?v=portrait-ticket', siteUrl);
  if (imageUrl && URL.canParse(imageUrl, siteUrl)) {
    const candidate = new URL(imageUrl, siteUrl);
    if (['https:', 'http:'].includes(candidate.protocol)) cover = candidate;
  }
  return cover.href;
}

function renderRouteHtml(template, { pageTitle, ogTitle, summary, route, imageUrl, ogType = 'website' }) {
  const safePageTitle = escapeHtml(pageTitle);
  const safeOgTitle = escapeHtml(ogTitle || pageTitle);
  const safeSummary = escapeHtml(summary || pageTitle);
  const cleanRoute = String(route || '').replace(/^\/+|\/+$/g, '');
  const url = escapeHtml(new URL(cleanRoute ? '/' + cleanRoute : '/', siteUrl).href);
  const image = escapeHtml(resolveCoverUrl(imageUrl));
  const head = [
    `<title>${safePageTitle}</title>`,
    `<link rel="canonical" href="${url}" />`,
    `<meta name="description" content="${safeSummary}" />`,
    `<meta property="og:type" content="${escapeHtml(ogType)}" />`,
    '<meta property="og:site_name" content="先见志明" />',
    `<meta property="og:url" content="${url}" />`,
    `<meta property="og:title" content="${safeOgTitle}" />`,
    `<meta property="og:description" content="${safeSummary}" />`,
    `<meta property="og:image" content="${image}" />`,
    `<meta property="og:image:alt" content="${safeOgTitle}" />`,
    '<meta name="twitter:card" content="summary_large_image" />',
    `<meta name="twitter:title" content="${safeOgTitle}" />`,
    `<meta name="twitter:description" content="${safeSummary}" />`,
    `<meta name="twitter:image" content="${image}" />`
  ].join('\n    ');
  return template.replace(cardSection, () => head);
}

function articleHtml(template, post) {
  const route = 'blog/' + encodeURIComponent(post.slug || post.id);
  return renderRouteHtml(template, {
    pageTitle: `${post.title}｜先见志明`,
    ogTitle: post.title,
    summary: post.excerpt || post.title,
    route,
    imageUrl: post.imageUrl,
    ogType: 'article'
  });
}

async function writeRouteHtml(route, html) {
  const directory = path.join(distDir, route);
  await fs.mkdir(directory, { recursive: true });
  await fs.writeFile(path.join(directory, 'index.html'), html);
}

async function main() {
  const routes = new Set(['uses', 'works', 'aboutme', 'gallery', 'thoughts', 'blog']);
  let portfolio;
  try {
    portfolio = JSON.parse(await fs.readFile(path.join(distDir, 'data/portfolio.json'), 'utf8'));
  } catch (error) {
    if (error.code !== 'ENOENT' || articleSlug) throw error;
    console.warn('[static-routes] No local Notion snapshot; writing base routes only.');
    portfolio = {};
  }

  const indexPath = path.join(distDir, 'index.html');
  // A single-article publish starts with the previous live homepage.
  const template = (await fs.readFile(process.argv[2] || indexPath, 'utf8')).replace(homeDataTag, '');
  if (!cardSection.test(template)) throw new Error('Missing share card section in the HTML template.');

  const posts = portfolio.posts || [];
  const selected = articleSlug ? posts.filter(post => post.slug === articleSlug) : posts;
  if (articleSlug && selected.length !== 1) throw new Error('Expected one published article for ' + articleSlug);
  if (portfolio.profile) {
    const { latestHomeItems } = await import('../utils/homeFeed.mjs');
    const homeData = JSON.stringify({
      profile: portfolio.profile,
      posts: latestHomeItems(posts),
      thoughts: latestHomeItems(portfolio.thoughts),
      hasPosts: posts.length > 0,
      updatedAt: portfolio.updatedAt
    }).replace(/</g, '\\u003c');
    const homeHtml = template.replace('</body>', () => `<script id="home-data" type="application/json">${homeData}</script>\n</body>`);
    await fs.writeFile(indexPath, homeHtml);
  }
  for (const post of selected) {
    const html = articleHtml(template, post);
    for (const key of new Set([post.slug, post.id].filter(Boolean))) {
      if (!/^[a-zA-Z0-9_-]+$/.test(key)) throw new Error('Invalid article route: ' + key);
      const route = 'blog/' + key;
      await writeRouteHtml(route, html);
      routes.add(route);
    }
  }
  if (articleSlug) return;

  const gallery = portfolio.gallery || [];
  const staticPages = [
    {
      route: 'works',
      pageTitle: '作品｜先见志明',
      summary: '策划柿、闻案、caseboard-ppt、ThinkPPT、ZipArt、PDFit——潘志明用 AI 打造的独立产品与工具。',
      imageUrl: '/og-image.jpg?v=portrait-ticket',
    },
    {
      route: 'uses',
      pageTitle: '在用｜先见志明',
      summary: '写方案、做产品、拍片——潘志明日常主力硬件与软件装备清单。',
      imageUrl: '/og-image.jpg?v=portrait-ticket',
    },
    {
      route: 'blog',
      pageTitle: '先见档案｜先见志明',
      summary: '营销寓言、AI 现场观察与个人工作方法档案。',
      imageUrl: '/og-image.jpg?v=portrait-ticket',
    },
    {
      route: 'thoughts',
      pageTitle: '灵感商店｜先见志明',
      summary: '随机印一张今日灵感——关于营销、AI 与日常观察的短笔记小票。',
      imageUrl: '/og-image.jpg?v=portrait-ticket',
    },
    {
      route: 'gallery',
      pageTitle: '纪实摄影｜先见志明',
      summary: '100 个高速收费站、到此一游、有人放烟花与生活瞬间。',
      imageUrl: gallery[0]?.coverUrl || '/og-image.jpg?v=portrait-ticket',
    },
    {
      route: 'aboutme',
      pageTitle: '我的说明书｜先见志明',
      summary: '潘志明的个人说明书：营销手艺人 × AI Builder，校园营销、AI 工具、Notion 系统与纪实摄影。',
      imageUrl: portfolio.about?.imageUrl || '/aboutme-cover-cloud-dancer.webp',
    },
  ];

  for (const page of staticPages) {
    const html = renderRouteHtml(template, page);
    await writeRouteHtml(page.route, html);
    routes.add(page.route);
  }

  let galleryCardCount = 0;
  for (const item of gallery) {
    const html = renderRouteHtml(template, {
      pageTitle: `${item.title}｜纪实摄影｜先见志明`,
      ogTitle: `${item.title}｜纪实摄影`,
      summary: item.description || item.homeCaption || `${item.title}（${item.count || 0} 张影像记录）`,
      route: 'gallery/' + encodeURIComponent(item.slug || item.id),
      imageUrl: item.coverUrl,
      ogType: 'article',
    });
    for (const key of new Set([item.slug, item.id].filter(Boolean))) {
      if (!/^[a-zA-Z0-9_-]+$/.test(key)) continue;
      const route = 'gallery/' + key;
      await writeRouteHtml(route, html);
      routes.add(route);
    }
    galleryCardCount += 1;
  }

  await fs.mkdir(path.join(distDir, 'data'), { recursive: true });
  await fs.writeFile(path.join(distDir, 'data/static-routes.json'), JSON.stringify({ routes: [...routes].sort() }, null, 2) + '\n');
  console.log(`[static-routes] Generated share cards for ${selected.length} articles, ${galleryCardCount} galleries, ${staticPages.length} sections (${routes.size} static routes).`);
}

main().catch((error) => {
  console.error('[static-routes] Failed:', error);
  process.exit(1);
});
