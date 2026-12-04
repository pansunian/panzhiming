const uuid = /^[a-f\d]{8}-(?:[a-f\d]{4}-){3}[a-f\d]{12}$/i;
const senders = new Map();
const noteText = (parts = []) => parts.map(part => part.plain_text).join('');
const richText = content => [{ text: { content } }];
const json = (value, status = 200) => new Response(JSON.stringify(value), {
  status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'private, no-store' }
});

function websiteUrl(value) {
  if (typeof value !== 'string') return '';
  const input = value.trim();
  if (!input || input.length > 2000 || /[\s\\]/.test(input)) return '';
  try {
    const candidate = /^https?:\/\//i.test(input) ? input : 'https://' + input;
    if (!/^https?:\/\//i.test(input) && !/^[^/:?#@]+\.[^/:?#@]+(?::\d+)?(?:[/?#]|$)/.test(input)) return '';
    const url = new URL(candidate);
    if (!url.hostname.includes('.') || url.username || url.password || url.href.length > 2000) return '';
    return url.href;
  } catch { return ''; }
}

function reserveSender(address) {
  if (!address) return true;
  const now = Date.now();
  for (const [key, until] of senders) if (until <= now) senders.delete(key);
  if (senders.has(address)) return false;
  senders.set(address, now + 30000);
  return true;
}

async function notion(env, path, body) {
  const response = await fetch('https://api.notion.com/v1/' + path, {
    method: body ? 'POST' : 'GET',
    headers: { Authorization: 'Bearer ' + env.NOTION_API_KEY, 'Notion-Version': '2022-06-28', 'Content-Type': 'application/json' },
    ...(body ? { body: JSON.stringify(body) } : {})
  });
  if (response.status === 404 && path.startsWith('pages/')) return null;
  if (!response.ok) throw new Error('Notion HTTP ' + response.status);
  return response.json();
}

export default {
  async fetch(request, context, env) {
    const url = new URL(request.url);
    if (url.pathname !== '/api/comments') return json({ error: '找不到该页面。' }, 404);
    const articleId = url.searchParams.get('articleId');
    const cursor = url.searchParams.get('cursor');
    if (!uuid.test(articleId || '') || (cursor && !uuid.test(cursor))) return json({ error: '文章编号无效。' }, 400);
    const article = { property: '文章', relation: { contains: articleId } };
    try {
      const query = 'databases/' + env.NOTION_COMMENTS_DB_ID + '/query';
      if (request.method === 'GET') {
        const result = await notion(env, query, {
          filter: { and: [article, { property: '公开', checkbox: { equals: true } }] },
          sorts: [{ timestamp: 'created_time', direction: 'descending' }], page_size: 12,
          ...(cursor ? { start_cursor: cursor } : {})
        });
        const comments = result.results.map(({ id, created_time, properties: p }) => ({
          id, createdAt: created_time, nickname: noteText(p['昵称'].title), website: websiteUrl(p['个人主页']?.url), message: noteText(p['留言'].rich_text), reply: noteText(p['志明回复'].rich_text)
        }));
        return json({ comments, nextCursor: result.next_cursor });
      }
      if (request.method !== 'POST') return json({ error: '请求方式无效。' }, 405);
      if (request.headers.get('origin') !== url.origin) return json({ error: '请在文章页提交便签。' }, 403);
      if (!request.headers.get('content-type')?.startsWith('application/json')) return json({ error: '请通过留言表单提交。' }, 415);
      if (Number(request.headers.get('content-length')) > 8192) return json({ error: '这张便签太长了。' }, 413);
      const raw = await request.text();
      if (raw.length > 8192) return json({ error: '这张便签太长了。' }, 413);
      let data;
      try { data = JSON.parse(raw); } catch { return json({ error: '留言格式不正确。' }, 400); }
      const nickname = typeof data?.nickname === 'string' ? data.nickname.trim() : '';
      const message = typeof data?.message === 'string' ? data.message.trim() : '';
      if (!nickname || nickname.length > 24 || !message || message.length > 600) return json({ error: '请填写昵称（最多 24 字）和留言（最多 600 字）。' }, 400);
      const website = websiteUrl(data.website);
      if (data.website != null && (typeof data.website !== 'string' || (data.website.trim() && !website))) {
        return json({ error: '请粘贴完整的网页链接，例如 https://panzhiming.com。' }, 400);
      }
      if (!reserveSender(request.headers.get('ali-real-client-ip'))) return json({ error: '稍等半分钟，再寄下一张便签吧。' }, 429);
      const page = await notion(env, 'pages/' + articleId);
      if (!page || page.archived || page.in_trash || page.parent?.database_id?.replace(/-/g, '') !== env.NOTION_BLOG_DB_ID.replace(/-/g, '')) return json({ error: '找不到这篇文章。' }, 404);
      const duplicate = await notion(env, query, { page_size: 1, filter: { and: [
        article, { property: '昵称', title: { equals: nickname } }, { property: '留言', rich_text: { equals: message } },
        { property: '个人主页', url: website ? { equals: website } : { is_empty: true } },
        { timestamp: 'created_time', created_time: { on_or_after: new Date(Date.now() - 300000).toISOString() } }
      ] } });
      if (duplicate.results.length) return json({ received: true });
      await notion(env, 'pages', { parent: { database_id: env.NOTION_COMMENTS_DB_ID }, properties: {
        ...(website ? { '个人主页': { url: website } } : {}),
        '昵称': { title: richText(nickname) }, '文章': { relation: [{ id: articleId }] }, '留言': { rich_text: richText(message) }, '公开': { checkbox: false }
      } });
      return json({ received: true }, 201);
    } catch (error) {
      console.error('article-comments', error instanceof Error ? error.name : 'error');
      return json({ error: '留言服务暂时没连上，请稍后再试。' }, 503);
    }
  }
};
