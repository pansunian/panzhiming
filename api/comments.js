const { Client } = require('@notionhq/client');
const { createHmac } = require('node:crypto');
const { redisCommand } = require('./lib/redis');

const origins = new Set(['https://panzhiming.com', 'https://www.panzhiming.com', 'https://panzhiming.vercel.app']);
const uuid = /^[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}$/i;
const plain = (parts = []) => parts.map(part => part.plain_text).join('');
const rich = content => [{ text: { content } }];
let publishedIds;
let refreshAt = 0;

async function isPublished(id) {
  if (Date.now() >= refreshAt) {
    const result = await fetch('https://panzhiming.com/data/portfolio.json', { signal: AbortSignal.timeout(8000) });
    if (!result.ok) throw new Error('article_index');
    const data = await result.json();
    publishedIds = new Set(data.posts.filter(post => post.id !== data.about?.id).map(post => post.id));
    refreshAt = Date.now() + 60000;
  }
  return publishedIds.has(id);
}

module.exports = async function comments(req, res) {
  const origin = req.headers.origin;
  res.setHeader('Vary', 'Origin');
  res.setHeader('Cache-Control', 'no-store');
  if (origin && !origins.has(origin)) return res.status(403).json({ error: '来源无效。' });
  if (origin) res.setHeader('Access-Control-Allow-Origin', origin);
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (!['GET', 'POST'].includes(req.method)) return res.status(405).end();
  const { articleId, cursor } = req.query;
  if (!uuid.test(articleId || '') || (cursor && !uuid.test(cursor))) return res.status(400).json({ error: '文章编号无效。' });

  const notion = new Client({ auth: process.env.NOTION_API_KEY, timeoutMs: 10000 });
  const database_id = process.env.NOTION_COMMENTS_DB_ID;
  try {
    if (req.method === 'GET') {
      const page = await notion.databases.query({
        database_id, start_cursor: cursor || undefined, page_size: 12,
        filter: { and: [{ property: '公开', checkbox: { equals: true } }, { property: '文章', relation: { contains: articleId } }] },
        sorts: [{ timestamp: 'created_time', direction: 'descending' }]
      });
      const comments = page.results.map(row => {
        const p = row.properties;
        return { id: row.id, nickname: plain(p['昵称'].title), message: plain(p['留言'].rich_text), reply: plain(p['志明回复'].rich_text), createdAt: row.created_time };
      });
      return res.json({ comments, nextCursor: page.next_cursor });
    }
    if (!origin || !req.headers['content-type']?.startsWith('application/json')) return res.status(400).json({ error: '请在文章页提交便签。' });
    const nickname = typeof req.body?.nickname === 'string' ? req.body.nickname.trim() : '';
    const message = typeof req.body?.message === 'string' ? req.body.message.trim() : '';
    if (!nickname || nickname.length > 24 || !message || message.length > 600) return res.status(400).json({ error: '请填写昵称（最多 24 字）和留言（最多 600 字）。' });
    if (!await isPublished(articleId)) return res.status(404).json({ error: '找不到这篇文章。' });
    const ip = req.headers['x-vercel-forwarded-for'] || req.headers['x-real-ip'] || req.socket.remoteAddress;
    const hash = createHmac('sha256', process.env.NOTION_API_KEY).update(String(ip)).digest('hex');
    const limit = await redisCommand('SET', 'article-comments:' + hash, '1', 'EX', 30, 'NX');
    if (limit.error || !('result' in limit)) throw new Error('rate_service');
    if (!limit.result) return res.status(429).json({ error: '刚收到一张便签，等半分钟再发吧。' });
    await notion.pages.create({ parent: { database_id }, properties: {
      '昵称': { title: rich(nickname) }, '文章': { relation: [{ id: articleId }] },
      '留言': { rich_text: rich(message) }, '公开': { checkbox: false }
    } });
    return res.status(201).json({ received: true });
  } catch (error) {
    console.error('[article-comments]', req.method, error.code || error.name);
    return res.status(503).json({ error: '留言服务暂时没连上，请稍后再试。' });
  }
};
