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

function articleHtml(template, post) {
  const title = escapeHtml(post.title);
  const summary = escapeHtml(post.excerpt || post.title);
  const url = escapeHtml(new URL('/blog/' + encodeURIComponent(post.slug || post.id), siteUrl).href);
  let cover = new URL('/og-image.jpg?v=portrait-ticket', siteUrl);
  if (post.imageUrl && URL.canParse(post.imageUrl, siteUrl)) {
    const candidate = new URL(post.imageUrl, siteUrl);
    if (['https:', 'http:'].includes(candidate.protocol)) cover = candidate;
  }
  const image = escapeHtml(cover.href);
  const head = [
    `<title>${title}｜先见志明</title>`,
    `<link rel="canonical" href="${url}" />`,
    `<meta name="description" content="${summary}" />`,
    '<meta property="og:type" content="article" />',
    '<meta property="og:site_name" content="先见志明" />',
    `<meta property="og:url" content="${url}" />`,
    `<meta property="og:title" content="${title}" />`,
    `<meta property="og:description" content="${summary}" />`,
    `<meta property="og:image" content="${image}" />`,
    `<meta property="og:image:alt" content="${title}" />`,
    '<meta name="twitter:card" content="summary_large_image" />',
    `<meta name="twitter:title" content="${title}" />`,
    `<meta name="twitter:description" content="${summary}" />`,
    `<meta name="twitter:image" content="${image}" />`
  ].join('\n    ');
  return template.replace(cardSection, () => head);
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
      const directory = path.join(distDir, route);
      await fs.mkdir(directory, { recursive: true });
      await fs.writeFile(path.join(directory, 'index.html'), html);
      routes.add(route);
    }
  }
  if (articleSlug) return;

  for (const item of portfolio.gallery || []) {
    for (const key of [item.id, item.slug].filter(Boolean)) routes.add('gallery/' + key);
  }
  await fs.mkdir(path.join(distDir, 'data'), { recursive: true });
  await fs.writeFile(path.join(distDir, 'data/static-routes.json'), JSON.stringify({ routes: [...routes].sort() }, null, 2) + '\n');
  console.log(`[static-routes] Generated share cards for ${selected.length} articles, ${routes.size} static routes.`);
}

main().catch((error) => {
  console.error('[static-routes] Failed:', error);
  process.exit(1);
});
