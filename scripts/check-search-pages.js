// Inspect delivered HTML, without executing the site's JavaScript.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const slug = process.env.ARTICLE_SLUG;
const root = slug ? process.env.ARTICLE_OUTPUT_DIR : process.env.SITE_OUTPUT_DIR || path.resolve(__dirname, '../dist');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const data = JSON.parse(read('data/portfolio.json'));
const origin = new URL(process.env.STATIC_BASE_URL || 'https://panzhiming.com').origin;
const urls = [...read('sitemap.xml').matchAll(/<loc>(.*?)<\/loc>/g)].map(m => m[1]);
const directory = read('llms.txt');
assert.equal(new Set(urls).size, urls.length, 'Duplicate sitemap URLs');
assert.ok(read('robots.txt').includes('Sitemap: ' + origin + '/sitemap.xml'));
assert.ok(directory.startsWith('# 先见志明') && directory.includes('## 站内导航'));
assert.ok(!directory.includes('\ufffd') && !directory.includes('\0'), 'Invalid llms.txt encoding');
for (const url of urls) {
  assert.equal(new URL(url).origin, origin);
  assert.ok(directory.includes('](' + url + ')'), 'Missing guide entry: ' + url);
}
const selected = data.posts.find(post => post.slug === slug);
const routes = slug ? ['blog', 'blog/' + selected.id, 'blog/' + selected.slug] :
  JSON.parse(read('data/static-routes.json')).routes;
if (slug && selected.id === data.about?.id) routes.push('aboutme');
const canonical = new Set();
for (const route of ['', ...routes]) {
  const html = read(path.join(route, 'index.html'));
  assert.ok(!html.includes('\0') && !html.includes('\ufffd'), 'Invalid text encoding: ' + route);
  const body = html.split('<body>')[1].split('</body>')[0].replace(/<script[\s\S]*?<\/script>/g, '');
  if (route === '') {
    const home = JSON.parse(html.match(/<script id="home-data" type="application\/json">(.*?)<\/script>/s)[1]);
    for (const [key, card] of [['posts', /\barticle-ticket\b/g], ['thoughts', /\breceipt-reveal-item\b/g]]) {
      const count = Math.min(5, data[key].length);
      assert.equal(home[key].length, count, 'Homepage snapshot: ' + key);
      assert.equal((body.match(card) || []).length, count, 'Homepage cards: ' + key);
    }
  }
  const [url, ...extra] = [...html.matchAll(/<link rel="canonical" href="([^"]+)"/g)].map(m => m[1]);
  assert.ok(urls.includes(url) && !extra.length, 'Bad canonical: ' + route);
  if (url === origin + '/' + route) canonical.add(url);
  assert.equal((body.match(/<h1[ >]/g) || []).length, 1, 'Page heading: ' + route);
  assert.ok(body.includes('<main') && !body.includes('LOADING CONTENT...'), 'Empty content: ' + route);
  const schemas = [...html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs)];
  assert.equal(schemas.length, 1, 'Schema count: ' + route);
  const graph = JSON.parse(schemas[0][1])['@graph'];
  assert.ok(graph.some(n => n['@id'] === url + '#page' && n.url === url), 'Page identity: ' + route);
  assert.ok(graph.some(n => n['@type'] === 'Person' && n.name === '潘志明'));
  if (route.startsWith('blog/') && url !== origin + '/aboutme') {
    const article = data.posts.find(item => [item.id, item.slug].includes(route.slice(5)));
    if (article?.excerpt) {
      assert.match(body, /<aside aria-label="文章提要"[^>]*>\s*<p class="italic">/);
      assert.doesNotMatch(body, /<summary[^>]*>文章提要/);
    }
    const post = graph.find(n => n['@type'] === 'BlogPosting');
    assert.ok(post?.headline && post.author['@id'] === origin + '/#person' && post.url === url);
    if (url === origin + '/blog/thinkppt-museum') {
      const cover = '/blog-covers/thinkppt-museum-v2.png';
      assert.ok(body.includes('<img src="' + cover + '"'), 'Wrong article illustration');
      assert.equal(post.image, origin + cover);
      assert.ok(html.includes('property="og:image" content="' + post.image + '"'));
      assert.ok(html.includes('name="twitter:image" content="' + post.image + '"'));
      if (!slug) assert.ok(fs.existsSync(path.join(root, cover)), 'Missing share image');
    }
    assert.ok(body.includes('<article ') && body.includes('rel="author"'), route);
  }
}
if (!slug) assert.deepEqual(canonical, new Set(urls), 'Sitemap contains missing pages');
console.log('[search] Validated ' + (routes.length + 1) + ' documents and ' + urls.length + ' sitemap URLs.');
