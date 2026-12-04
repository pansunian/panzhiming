const { Client } = require('@notionhq/client');
const { createHmac } = require('node:crypto');

const origins = new Set(['https://panzhiming.com', 'https://www.panzhiming.com', 'https://panzhiming.vercel.app']);
const uuid = /^[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}$/i;
const plain = (parts = []) => parts.map(part => part.plain_text).join('');
const rich = content => [{ text: { content } }];
// Reserve a short submission window locally and check recent notes in Notion across instances.
const recentSenders = new Map();
function reserveSender(ip) {
  const now = Date.now();
  for (const [key, expiry] of recentSenders) if (expiry <= now) recentSenders.delete(key);
  const hash = createHmac('sha256', process.env.NOTION_API_KEY).update(String(ip)).digest('hex');
  if (recentSenders.has(hash)) return false;
  recentSenders.set(hash, now + 30000);
  return true;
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
    const ip = req.headers['x-vercel-forwarded-for'] || req.headers['x-real-ip'] || req.socket.remoteAddress;
    if (!reserveSender(ip)) return res.status(429).json({ error: '刚收到一张便签，等半分钟再发吧。' });
    const article = await notion.pages.retrieve({ page_id: articleId }).catch(error => {
      if (error.code === 'object_not_found') return null;
      throw error;
    });
    const blogId = process.env.NOTION_BLOG_DB_ID?.replace(/-/g, '');
    if (!blogId || article?.parent?.database_id?.replace(/-/g, '') !== blogId || article.archived || article.in_trash) {
      return res.status(404).json({ error: '找不到这篇文章。' });
    }
    const recent = await notion.databases.query({ database_id, page_size: 1, filter: { and: [
      { property: '文章', relation: { contains: articleId } },
      { property: '昵称', title: { equals: nickname } }, { property: '留言', rich_text: { equals: message } },
      { timestamp: 'created_time', created_time: { on_or_after: new Date(Date.now() - 300000).toISOString() } }
    ] } });
    if (recent.results.length) return res.json({ received: true });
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
