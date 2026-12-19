const fs = require('fs/promises');
const path = require('path');
const crypto = require('crypto');
const { Client } = require('@notionhq/client');
const { parseRichText } = require('../api/lib/notion-rich-text');

const rootDir = path.resolve(__dirname, '..');
const articleSlug = process.env.ARTICLE_SLUG || '';
const publicDir = articleSlug ? process.env.ARTICLE_OUTPUT_DIR : path.join(rootDir, 'public');
if (!publicDir) throw new Error('ARTICLE_OUTPUT_DIR is required for single-article sync.');
const dataDir = path.join(publicDir, 'data');
const pagesDir = path.join(dataDir, 'pages');
const pageImagesDir = path.join(dataDir, 'page-images');
const assetDir = path.join(publicDir, 'notion-assets');

const requiredEnv = [
  'NOTION_API_KEY',
  'NOTION_PROFILE_DB_ID',
  'NOTION_GALLERY_DB_ID',
  'NOTION_THOUGHTS_DB_ID',
  'NOTION_BLOG_DB_ID'
];

const missingEnv = requiredEnv.filter((key) => !process.env[key]);

if (missingEnv.length > 0 || process.env.SKIP_NOTION_SYNC === '1') {
  console.log(`[sync-notion-static] Skipped. Missing env: ${missingEnv.join(', ') || 'none'}`);
  process.exit(0);
}

const notion = new Client({ auth: process.env.NOTION_API_KEY });
const assetCache = new Map();
const buildVersion = new Date().toISOString();
let sharpPromise = null;
let heicConvertPromise = null;
const updateMode = process.env.UPDATE_MODE === 'smart' ? 'smart' : 'full';
const staticBaseUrl = (process.env.STATIC_BASE_URL || 'https://panzhiming.com').replace(/\/+$/, '');

const ensureDirs = async () => {
  await fs.mkdir(pagesDir, { recursive: true });
  await fs.mkdir(pageImagesDir, { recursive: true });
  await fs.mkdir(assetDir, { recursive: true });
};

const writeJson = async (filePath, data) => {
  await fs.writeFile(filePath, `${JSON.stringify(data, null, 2)}\n`);
};

const fetchPreviousJson = async (relativePath) => {
  if (!articleSlug && updateMode !== 'smart') return null;

  try {
    const url = `${staticBaseUrl}/${relativePath.replace(/^\/+/, '')}?t=${Date.now()}`;
    const response = await fetch(url);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return await response.json();
  } catch (error) {
    console.warn(`[sync-notion-static] Previous ${relativePath} unavailable, falling back as needed: ${error.message}`);
    return null;
  }
};

const getPropValue = (prop) => {
  if (!prop) return null;
  const type = prop.type;
  switch (type) {
    case 'rich_text': return prop.rich_text?.map((t) => t.plain_text).join('') || '';
    case 'title': return prop.title?.map((t) => t.plain_text).join('') || '';
    case 'url': return prop.url || '';
    case 'email': return prop.email || '';
    case 'select': return prop.select?.name || '';
    case 'multi_select': return prop.multi_select?.map((o) => o.name) || [];
    case 'date': return prop.date?.start || '';
    case 'checkbox': return prop.checkbox || false;
    case 'number': return prop.number || 0;
    case 'files': return (prop.files && prop.files.length > 0) ? (prop.files[0].file?.url || prop.files[0].external?.url || '') : '';
    default: return '';
  }
};

const getRelationIds = (properties, names) => {
  const keys = Object.keys(properties || {});
  for (const name of names) {
    const key = keys.find((k) => k.trim().toLowerCase() === name.toLowerCase());
    const prop = key ? properties[key] : null;
    if (prop?.type === 'relation' && Array.isArray(prop.relation)) {
      return prop.relation.map((item) => item.id).filter(Boolean);
    }
  }
  return [];
};

const normalizeSlug = (value) => {
  return String(value || '')
    .normalize('NFKC')
    .trim()
    .toLowerCase()
    .replace(/[｜|]/g, '-')
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)
    .replace(/-+$/g, '');
};

const shortId = (id) => String(id || '').replace(/-/g, '').slice(0, 6);

const titleKeywordMap = [
  ['个人说明书', 'manual'],
  ['个人主页', 'personal-site'],
  ['作品集', 'portfolio'],
  ['营销寓言故事', 'fable'],
  ['营销寓言', 'fable'],
  ['皇帝的新装', 'emperor'],
  ['掩耳盗铃', 'bell'],
  ['刻舟求剑', 'sword'],
  ['小猴子下山', 'monkey'],
  ['高速收费站', 'toll'],
  ['收费站', 'toll'],
  ['纪实摄影', 'photo'],
  ['摄影', 'photo'],
  ['内容创作', 'content'],
  ['自媒体', 'self-media'],
  ['工作流', 'workflow'],
  ['工具', 'tools'],
  ['新手村', 'village'],
  ['学徒', 'apprentice'],
  ['师傅', 'master'],
  ['团队', 'team'],
  ['项目', 'project'],
  ['系统', 'system'],
  ['搭建', 'build'],
  ['缓存', 'cache'],
  ['封面', 'cover'],
  ['阅读', 'reading'],
  ['播客', 'podcast'],
  ['博客', 'blog'],
  ['春节', 'spring-festival'],
  ['仪式感', 'ritual'],
  ['中年危机', 'midlife'],
  ['小学生', 'student'],
  ['得到', 'dedao'],
  ['南京大学', 'nju'],
  ['校庆', 'anniversary'],
  ['星光集市', 'market'],
  ['社团巡礼', 'club-fair'],
  ['毕业作品展', 'grad-show'],
  ['中央美术学院', 'cafa'],
];

const importantEnglishWords = new Set([
  'ai', 'html', 'ppt', 'notion', 'github', 'claude', 'gemini', 'codex',
  'prompt', 'ipad', 'iphone', 'z-library', 'app'
]);

const addSlugParts = (parts, slug) => {
  for (const part of normalizeSlug(slug).split('-')) {
    if (part) parts.push(part);
  }
};

const generateTitleSlug = (title, id) => {
  const source = String(title || '').normalize('NFKC');
  const lower = source.toLowerCase();

  if (lower.includes('html') && lower.includes('ppt')) {
    return 'html-new-ppt';
  }

  const matches = [];

  for (const [keyword, slug] of titleKeywordMap) {
    const index = source.indexOf(keyword);
    if (index >= 0) matches.push({ index, slug });
  }

  const englishPattern = /[a-z][a-z0-9]*(?:-[a-z0-9]+)*/gi;
  let match;
  while ((match = englishPattern.exec(source)) !== null) {
    const word = match[0].toLowerCase();
    if (importantEnglishWords.has(word) || word.length >= 3) {
      matches.push({ index: match.index, slug: word });
    }
  }

  const numberPattern = /\d{1,4}/g;
  while ((match = numberPattern.exec(source)) !== null) {
    matches.push({ index: match.index, slug: match[0] });
  }

  const parts = [];
  const seen = new Set();
  matches
    .sort((a, b) => a.index - b.index)
    .forEach(({ slug }) => {
      const nextParts = [];
      addSlugParts(nextParts, slug);
      for (const part of nextParts) {
        if (!seen.has(part)) {
          seen.add(part);
          parts.push(part);
        }
      }
    });

  if (!parts.length) return `post-${shortId(id)}`;

  const nonNumericParts = parts.filter((part) => !/^\d+$/.test(part));
  const compactParts = nonNumericParts.length >= 2
    ? nonNumericParts
    : parts.filter((part) => !/^\d{4}$/.test(part));
  return (compactParts.length ? compactParts : parts).slice(0, 3).join('-');
};

const assignSlugs = (items) => {
  const used = new Set();

  return items.map((item) => {
    let base = item.slug ? normalizeSlug(item.slug) : generateTitleSlug(item.title, item.id);
    if (!base) base = `item-${shortId(item.id)}`;
    let slug = base;
    let index = 2;

    while (used.has(slug)) {
      slug = `${base}-${shortId(item.id) || index}`;
      if (!used.has(slug)) break;
      slug = `${base}-${index}`;
      index += 1;
    }

    used.add(slug);
    return { ...item, slug };
  });
};

const getImageUrl = (page, propertyKey = 'Cover', preferPageCover = true) => {
  if (preferPageCover && page.cover) return page.cover.file?.url || page.cover.external?.url;
  if (page.properties && page.properties[propertyKey]) {
    const url = getPropValue(page.properties[propertyKey]);
    if (url) return url;
  }
  return '';
};

const normalizeNavPath = (value) => {
  if (!value) return '/';
  try {
    const parsed = new URL(value, 'https://panzhiming.com');
    const isOwnSite = /(^|\.)panzhiming\.com$/.test(parsed.hostname);
    if (!isOwnSite && value.startsWith('http')) return value;
    const pathName = parsed.pathname.replace(/\/+$/, '') || '/';
    const aliases = {
      '/photos': '/gallery',
      '/photo': '/gallery',
      '/idea': '/thoughts',
      '/ideas': '/thoughts',
      '/notes': '/thoughts',
      '/note': '/thoughts',
      '/article': '/blog',
      '/articles': '/blog',
      '/posts': '/blog',
      '/post': '/blog',
    };
    return aliases[pathName.toLowerCase()] || pathName;
  } catch {
    return value.startsWith('/') ? value : `/${value}`;
  }
};

const inferNavEn = (pathName) => {
  if (pathName === '/') return 'HOME';
  if (pathName.startsWith('/gallery')) return 'GALLERY';
  if (pathName.startsWith('/thoughts')) return 'NOTES';
  if (pathName.startsWith('/blog')) return 'BLOG';
  return '';
};

const parseNavLinks = (value) => {
  if (!value || typeof value !== 'string') return [];

  const links = [];
  const markdownLinkPattern = /\[([^\]]+)\]\(([^)]+)\)/g;
  let match;
  while ((match = markdownLinkPattern.exec(value)) !== null) {
    const pathName = normalizeNavPath(match[2]);
    links.push({
      id: pathName === '/' ? 'home' : pathName.replace(/^\//, '').replace(/\//g, '-'),
      path: pathName,
      label: match[1].trim(),
      en: inferNavEn(pathName)
    });
  }

  if (links.length > 0) return links;

  return value
    .split(/\||｜|,|，|\n/)
    .map((label) => label.trim())
    .filter(Boolean)
    .map((label, index) => {
      const fallbackPaths = ['/', '/thoughts', '/gallery', '/blog'];
      const pathName = fallbackPaths[index] || '/';
      return {
        id: pathName === '/' ? 'home' : pathName.slice(1),
        path: pathName,
        label,
        en: inferNavEn(pathName)
      };
    });
};

const safeName = (value) => value.replace(/[^a-zA-Z0-9_-]/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '').slice(0, 96);

const stableAssetSignature = (url) => {
  try {
    const parsed = new URL(url);
    const isSignedNotionAsset =
      parsed.hostname.includes('prod-files-secure.s3') ||
      parsed.hostname.includes('s3.us-west-2.amazonaws.com');

    if (isSignedNotionAsset) {
      parsed.search = '';
    }

    return crypto
      .createHash('sha1')
      .update(parsed.toString())
      .digest('hex')
      .slice(0, 10);
  } catch {
    return crypto.createHash('sha1').update(url).digest('hex').slice(0, 10);
  }
};

const extFromContentType = (contentType) => {
  if (!contentType) return '';
  if (contentType.includes('jpeg')) return '.jpg';
  if (contentType.includes('png')) return '.png';
  if (contentType.includes('webp')) return '.webp';
  if (contentType.includes('heic')) return '.heic';
  if (contentType.includes('heif')) return '.heif';
  if (contentType.includes('gif')) return '.gif';
  if (contentType.includes('svg')) return '.svg';
  return '';
};

const extFromUrl = (url) => {
  try {
    const ext = path.extname(new URL(url).pathname).toLowerCase();
    return ext && ext.length <= 6 ? ext : '';
  } catch {
    return '';
  }
};

const shouldCompressImage = (contentType, ext) => {
  if (process.env.DISABLE_IMAGE_OPTIMIZATION === '1') return false;
  const normalizedExt = (ext || '').toLowerCase();
  if (isHeicImage(contentType, normalizedExt)) return true;
  if (!contentType.startsWith('image/')) return false;
  if (contentType.includes('svg') || contentType.includes('gif')) return false;
  if (normalizedExt === '.svg' || normalizedExt === '.gif') return false;
  return true;
};

const isHeicImage = (contentType = '', ext = '') => {
  const normalizedType = (contentType || '').toLowerCase();
  const normalizedExt = (ext || '').toLowerCase();
  return normalizedType.includes('heic') ||
    normalizedType.includes('heif') ||
    normalizedExt === '.heic' ||
    normalizedExt === '.heif';
};

const getSharp = async () => {
  if (!sharpPromise) {
    sharpPromise = import('sharp')
      .then((mod) => mod.default || mod)
      .catch((error) => {
        console.warn(`[sync-notion-static] Sharp unavailable, images will stay original: ${error.message}`);
        return null;
      });
  }
  return sharpPromise;
};

const getHeicConvert = async () => {
  if (!heicConvertPromise) {
    heicConvertPromise = Promise.resolve()
      .then(() => require('heic-convert'))
      .catch((error) => {
        console.warn(`[sync-notion-static] HEIC converter unavailable: ${error.message}`);
        return null;
      });
  }
  return heicConvertPromise;
};

const convertHeicToJpeg = async (bytes, originalUrl) => {
  const convert = await getHeicConvert();
  if (!convert) {
    throw new Error('HEIC converter is unavailable. Install heic-convert before syncing HEIC images.');
  }

  const converted = await convert({
    buffer: bytes,
    format: 'JPEG',
    quality: 0.92
  });

  const convertedBytes = Buffer.from(converted);
  console.log(`[sync-notion-static] Converted HEIC to JPEG ${originalUrl} (${bytes.length} -> ${convertedBytes.length})`);
  return convertedBytes;
};

const writeOptimizedImage = async ({ bytes, filePath, publicUrl, originalUrl, contentType, ext }) => {
  if (!shouldCompressImage(contentType, ext)) {
    await fs.writeFile(filePath, bytes);
    return publicUrl;
  }

  const isHeic = isHeicImage(contentType, ext);

  try {
    const sourceBytes = isHeic ? await convertHeicToJpeg(bytes, originalUrl) : bytes;
    const sharp = await getSharp();
    if (!sharp) {
      if (isHeic) {
        const jpegFilePath = filePath.replace(/\.[^.]+$/, '.jpg');
        const jpegPublicUrl = publicUrl.replace(/\.[^.]+$/, '.jpg');
        await fs.writeFile(jpegFilePath, sourceBytes);
        return jpegPublicUrl;
      }
      await fs.writeFile(filePath, sourceBytes);
      return publicUrl;
    }

    const optimizedBytes = await sharp(sourceBytes)
      .rotate()
      .resize({ width: 1600, withoutEnlargement: true })
      .toColorspace('srgb')
      .webp({ quality: 78, effort: 4 })
      .toBuffer();

    const webpFilePath = filePath.replace(/\.[^.]+$/, '.webp');
    const webpPublicUrl = publicUrl.replace(/\.[^.]+$/, '.webp');
    await fs.writeFile(webpFilePath, optimizedBytes);
    console.log(`[sync-notion-static] Optimized image ${originalUrl} (${bytes.length} -> ${optimizedBytes.length})`);
    return webpPublicUrl;
  } catch (error) {
    if (isHeic) {
      throw new Error(`HEIC conversion failed for ${originalUrl}: ${error.message}`);
    }
    console.warn(`[sync-notion-static] Image optimization failed, using original: ${originalUrl} (${error.message})`);
    await fs.writeFile(filePath, bytes);
    return publicUrl;
  }
};

const downloadAsset = async (url, key) => {
  if (!url || !/^https?:\/\//.test(url)) return url || '';
  if (assetCache.has(url)) return assetCache.get(url);

  const assetKey = safeName(key || Buffer.from(url).toString('base64url').slice(0, 48));
  let contentType = '';
  let ext = '';

  try {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);

    contentType = response.headers.get('content-type') || '';
    ext = extFromContentType(contentType) || extFromUrl(url) || '.bin';
    const fileName = `${assetKey}-${stableAssetSignature(url)}${ext}`;
    const filePath = path.join(assetDir, fileName);
    const bytes = Buffer.from(await response.arrayBuffer());

    const publicUrl = `/notion-assets/${fileName}`;
    const optimizedPublicUrl = await writeOptimizedImage({
      bytes,
      filePath,
      publicUrl,
      originalUrl: url,
      contentType,
      ext
    });
    assetCache.set(url, optimizedPublicUrl);
    return optimizedPublicUrl;
  } catch (error) {
    if (isHeicImage(contentType, ext)) {
      throw error;
    }
    console.warn(`[sync-notion-static] Asset download failed: ${url} (${error.message})`);
    assetCache.set(url, url);
    return url;
  }
};

const fetchAllChildren = async (blockId) => {
  const results = [];
  let cursor;
  do {
    const response = await notion.blocks.children.list({
      block_id: blockId,
      start_cursor: cursor,
      page_size: 100
    });
    results.push(...response.results);
    cursor = response.has_more ? response.next_cursor : undefined;
  } while (cursor);
  return results;
};

const queryDatabase = async (databaseId, mapper) => {
  const pages = [];
  let cursor;
  do {
    const response = await notion.databases.query({
      database_id: databaseId,
      start_cursor: cursor,
      page_size: 100
    });
    pages.push(...response.results);
    cursor = response.has_more ? response.next_cursor : undefined;
  } while (cursor);

  const mapped = [];
  for (const page of pages) mapped.push(await mapper(page));
  mapped.sort((a, b) => {
    const dateCompare = (b.date || '0000').localeCompare(a.date || '0000');
    if (dateCompare !== 0) return dateCompare;
    return (b.lastEditedTime || '').localeCompare(a.lastEditedTime || '');
  });
  return mapped;
};


const transformBlocks = async (blocks) => {
  const content = [];

  for (const block of blocks) {
    if (block.type === 'column_list') {
      try {
        const columns = await fetchAllChildren(block.id);
        for (const column of columns) {
          if (column.type === 'column') {
            content.push(...await transformBlocks(await fetchAllChildren(column.id)));
          }
        }
      } catch (error) {
        console.warn(`[sync-notion-static] Failed to fetch column content: ${error.message}`);
      }
      continue;
    }

    const transformed = await transformBlock(block);
    if (transformed) content.push(transformed);
  }

  return content;
};

const transformBlock = async (block) => {
  if (block.type === 'paragraph') return { type: 'paragraph', content: parseRichText(block.paragraph.rich_text) };
  if (block.type.startsWith('heading_')) {
    const type = block.type;
    return { type, content: parseRichText(block[type]?.rich_text) };
  }
  if (block.type === 'callout') {
    const children = block.has_children ? await transformBlocks(await fetchAllChildren(block.id)) : [];
    return {
      type: 'callout',
      icon: block.callout.icon,
      color: block.callout.color,
      content: parseRichText(block.callout.rich_text),
      children
    };
  }
  if (block.type === 'quote') return { type: 'quote', content: parseRichText(block.quote.rich_text) };
  if (block.type === 'bulleted_list_item' || block.type === 'numbered_list_item') {
    return {
      type: 'list_item',
      listType: block.type === 'numbered_list_item' ? 'ol' : 'ul',
      content: parseRichText(block[block.type].rich_text)
    };
  }
  if (block.type === 'toggle') return { type: 'toggle', content: parseRichText(block.toggle.rich_text), hasChildren: block.has_children };
  if (block.type === 'image') {
    const src = block.image.type === 'external' ? block.image.external.url : block.image.file.url;
    return {
      type: 'image',
      src: await downloadAsset(src, `block-${block.id}`),
      caption: parseRichText(block.image.caption)
    };
  }
  if (block.type === 'video') {
    const src = block.video.type === 'external' ? block.video.external.url : block.video.file.url;
    const resolvedSrc = /^https?:\/\/(?:www\.)?panzhiming\.com\//i.test(src)
      ? new URL(src).pathname
      : await downloadAsset(src, `block-${block.id}`);
    return {
      type: 'video',
      src: resolvedSrc,
      caption: parseRichText(block.video.caption)
    };
  }
  if (block.type === 'bookmark') return { type: 'bookmark', url: block.bookmark.url, caption: parseRichText(block.bookmark.caption) };
  if (block.type === 'embed') return { type: 'embed', url: block.embed.url, caption: parseRichText(block.embed.caption) };
  if (block.type === 'link_preview') return { type: 'link_preview', url: block.link_preview.url };
  if (block.type === 'code') return { type: 'code', language: block.code.language, content: parseRichText(block.code.rich_text), caption: parseRichText(block.code.caption) };
  if (block.type === 'file') {
    const file = block.file;
    const src = file.type === 'external' ? file.external.url : file.file.url;
    return { type: 'file', name: file.name, url: src, caption: parseRichText(file.caption) };
  }
  if (block.type === 'divider') return { type: 'divider' };
  return null;
};

const fetchPageImages = async (pageId) => {
  const blocks = await fetchAllChildren(pageId);
  const images = [];

  for (let index = 0; index < blocks.length; index += 1) {
    const block = blocks[index];
    if (block.type !== 'image') continue;
    const type = block.image.type;
    const url = block.image[type].url;
    const caption = block.image.caption?.length > 0 ? block.image.caption.map((t) => t.plain_text).join('') : '';
    images.push({
      url: await downloadAsset(url, `page-${pageId}-image-${index}`),
      caption
    });
  }

  return images;
};

const buildProfile = async () => {
  const profileRes = await notion.databases.query({ database_id: process.env.NOTION_PROFILE_DB_ID, page_size: 1 });
  if (profileRes.results.length === 0) return null;

  const page = profileRes.results[0];
  const p = page.properties;
  const actualKeys = Object.keys(p);
  const platformMapping = {
    '小红书': 'XIAOHONGSHU', xiaohongshu: 'XIAOHONGSHU',
    '即刻': 'JIKE', jike: 'JIKE',
    '哔哩哔哩': 'BILIBILI', bilibili: 'BILIBILI',
    '小宇宙': 'XIAOYUZHOU', cosmos: 'XIAOYUZHOU',
    '公众号': 'WECHAT', '微信': 'WECHAT',
    instagram: 'INSTAGRAM', twitter: 'TWITTER', x: 'TWITTER',
    weibo: 'WEIBO', '微博': 'WEIBO',
    github: 'GITHUB', email: 'EMAIL', '邮箱': 'EMAIL',
    linkedin: 'LINKEDIN', youtube: 'YOUTUBE'
  };
  const socials = [];

  for (const [columnName, platformCode] of Object.entries(platformMapping)) {
    const matchedKey = actualKeys.find((k) => k.trim() === columnName);
    if (!matchedKey) continue;
    const url = getPropValue(p[matchedKey]);
    if (url) socials.push({ platform: platformCode, url, handle: matchedKey });
  }

  return {
    name: getPropValue(p.Name || p.Title) || 'Untitled',
    role: getPropValue(p.Role),
    bio: getPropValue(p.Bio),
    location: getPropValue(p.Location),
    avatarUrl: await downloadAsset(getImageUrl(page, 'Avatar', false), 'profile-avatar'),
    logoUrl: await downloadAsset(getImageUrl(page, 'Logo', false), 'profile-logo'),
    tags: getPropValue(p.Tags) || [],
    navLinks: parseNavLinks(getPropValue(p['导航 1'] || p.Nav || p.Navigation || p.NavLinks || p['导航'])),
    socials
  };
};

const getShootingYears = (images) => {
  const years = images.flatMap(({ caption }) =>
    Array.from((caption || '').matchAll(/\b((?:19|20)\d{2})\s*(?:年|[-/.]\s*\d{1,2}\b)/g), match => Number(match[1]))
  );
  if (!years.length) return [];
  return [...new Set([Math.min(...years), Math.max(...years)])];
};

const syncDetails = async (items) => {
  for (const item of items) {
    const blocks = await transformBlocks(await fetchAllChildren(item.id));
    const images = await fetchPageImages(item.id);
    if ('coverUrl' in item) item.shootingYears = getShootingYears(images);
    await writeJson(path.join(pagesDir, `${item.id}.json`), { content: blocks, updatedAt: new Date().toISOString() });
    await writeJson(path.join(pageImagesDir, `${item.id}.json`), { images, updatedAt: new Date().toISOString() });
    console.log(`[sync-notion-static] Synced detail ${item.id}`);
  }
};

const buildPost = async (page) => ({
  id: page.id,
  slug: getPropValue(page.properties.Slug),
  title: getPropValue(page.properties.Title || page.properties.Name),
  excerpt: getPropValue(page.properties.Excerpt),
  date: page.properties.Date?.date?.start || '',
  lastEditedTime: page.last_edited_time || '',
  readTime: page.properties.ReadTime?.select?.name || '5 MIN',
  category: page.properties.Category?.select?.name || 'Blog',
  tags: page.properties.Tags?.multi_select?.map((t) => t.name) || [],
  relatedPostIds: getRelationIds(page.properties, ['Related Posts', 'RelatedPosts', 'Related', '相关文章', '相关档案', '相关内容']),
  imageUrl: await downloadAsset(getImageUrl(page, 'Cover', true), `blog-${page.id}-cover`),
  featured: page.properties.Featured?.checkbox || false
});

const shouldSyncDetail = (item, previousById) => {
  if (updateMode !== 'smart') return true;
  const previous = previousById.get(item.id);
  if (!previous) return true;
  return (previous.lastEditedTime || '') !== (item.lastEditedTime || '');
};

const main = async () => {
  await ensureDirs();
  console.log(`[sync-notion-static] Mode: ${updateMode}`);
  const previousPortfolio = await fetchPreviousJson('data/portfolio.json');
  if (articleSlug) {
    const published = previousPortfolio?.posts?.find((post) => post.slug === articleSlug);
    if (!published) throw new Error('Single-article sync requires an existing published article.');
    const page = await notion.pages.retrieve({ page_id: published.id });
    const blogDatabaseId = process.env.NOTION_BLOG_DB_ID.replace(/-/g, '');
    if (page.parent?.database_id?.replace(/-/g, '') !== blogDatabaseId || page.archived || page.in_trash) {
      throw new Error('The selected page is no longer an active article in the blog database.');
    }
    const post = { ...await buildPost(page), slug: published.slug };
    await syncDetails([post]);
    await writeJson(path.join(dataDir, 'portfolio.json'), {
      ...previousPortfolio,
      posts: previousPortfolio.posts.map((item) => item.id === post.id ? post : item),
      about: previousPortfolio.about?.id === post.id ? post : previousPortfolio.about,
      updatedAt: buildVersion
    });
    await writeJson(path.join(dataDir, 'build.json'), { version: buildVersion, updatedAt: buildVersion });
    return;
  }
  const previousItems = [
    ...(previousPortfolio?.gallery || []),
    ...(previousPortfolio?.posts || [])
  ];
  const previousById = new Map(previousItems.map((item) => [item.id, item]));

  const [profile, gallery, thoughts, posts] = await Promise.all([
    buildProfile(),
    queryDatabase(process.env.NOTION_GALLERY_DB_ID, async (page) => ({
      id: page.id,
      slug: getPropValue(page.properties.Slug),
      title: getPropValue(page.properties.Title || page.properties.Name),
      location: getPropValue(page.properties.Location),
      count: page.properties.Count?.number || 0,
      date: page.properties.Date?.date?.start || '',
      lastEditedTime: page.last_edited_time || '',
      ticketNumber: getPropValue(page.properties.TicketNumber),
      description: getPropValue(page.properties.Description),
      homeCaption: getPropValue(page.properties['首页短句']) || '',
      coverUrl: await downloadAsset(getImageUrl(page, 'Cover', false), `gallery-${page.id}-cover`),
      featured: page.properties.Featured?.checkbox || false
    })),
    queryDatabase(process.env.NOTION_THOUGHTS_DB_ID, async (page) => ({
      id: page.id,
      content: getPropValue(page.properties.Content || page.properties.Name),
      date: page.properties.Date?.date?.start || new Date(page.created_time).toISOString().split('T')[0],
      tags: page.properties.Tags?.multi_select?.map((t) => t.name) || [],
      featured: page.properties.Featured?.checkbox || false
    })),
    queryDatabase(process.env.NOTION_BLOG_DB_ID, buildPost)
  ]);

  const galleryWithSlugs = assignSlugs(gallery);
  const postsWithSlugs = assignSlugs(posts);

  const aboutCandidates = postsWithSlugs.filter((p) =>
    p.category.toLowerCase().includes('about') ||
    p.title.includes('关于') ||
    p.title.toLowerCase().includes('about') ||
    p.title.includes('说明书')
  );
  const about = aboutCandidates.sort((a, b) => {
    if (a.featured !== b.featured) return a.featured ? -1 : 1;
    return (b.lastEditedTime || '').localeCompare(a.lastEditedTime || '');
  })[0];

  const detailItems = [...galleryWithSlugs, ...postsWithSlugs];
  const itemsToSync = detailItems.filter((item) => shouldSyncDetail(item, previousById));
  const reusedCount = detailItems.length - itemsToSync.length;
  if (updateMode === 'smart') {
    console.log(`[sync-notion-static] Smart detail sync: ${itemsToSync.length} changed/new, ${reusedCount} unchanged`);
  }

  await syncDetails(itemsToSync);
  for (const group of galleryWithSlugs) {
    if (group.shootingYears) continue;
    const cachedYears = previousById.get(group.id)?.shootingYears;
    if (cachedYears) {
      group.shootingYears = cachedYears;
    } else {
      const cached = await fetchPreviousJson(`data/page-images/${group.id}.json`);
      if (cached?.images) group.shootingYears = getShootingYears(cached.images);
    }
  }

  await writeJson(path.join(dataDir, 'portfolio.json'), {
    profile,
    gallery: galleryWithSlugs,
    thoughts,
    posts: postsWithSlugs,
    about,
    updatedAt: new Date().toISOString()
  });
  await writeJson(path.join(dataDir, 'build.json'), {
    version: buildVersion,
    updatedAt: buildVersion
  });

  console.log(`[sync-notion-static] Complete. Assets: ${assetCache.size}`);
};

main().catch((error) => {
  console.error('[sync-notion-static] Failed:', error);
  process.exit(1);
});
