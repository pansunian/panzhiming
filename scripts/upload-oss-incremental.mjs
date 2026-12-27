import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const rootDir = process.cwd();
const singleArticle = Boolean(process.env.ARTICLE_SLUG);
const codeOnlyDeploy = process.env.CODE_ONLY_DEPLOY === '1';
const distDir = singleArticle ? process.env.ARTICLE_OUTPUT_DIR : path.join(rootDir, 'dist');
if (!distDir) throw new Error('ARTICLE_OUTPUT_DIR is required for single-article upload.');
const ossutilPath = path.join(rootDir, 'ossutil64');
const bucket = process.env.ALIYUN_OSS_BUCKET;
const manifestKey = '.deploy-manifest.json';
const previousManifestPath = path.join(rootDir, '.deploy-manifest.previous.json');
const currentManifestPath = path.join(rootDir, '.deploy-manifest.current.json');

if (!bucket) {
  throw new Error('ALIYUN_OSS_BUCKET is required.');
}

if (!fs.existsSync(distDir)) {
  throw new Error(`Build output not found: ${distDir}`);
}

if (!fs.existsSync(ossutilPath)) {
  throw new Error(`ossutil not found: ${ossutilPath}`);
}

const remoteUrl = (key) => `oss://${bucket}/${key}`;

const discoveryFiles = new Map([
  ['sitemap.xml', 'application/xml'],
  ['robots.txt', 'text/plain'],
  ['llms.txt', 'text/plain; charset=utf-8'],
]);

const cacheControlForKey = (key, kind) => {
  if (discoveryFiles.has(key) || kind === 'route' || key.endsWith('.html')) {
    return 'public, max-age=0, must-revalidate';
  }
  if (key === 'data/build.json' || key === 'data/static-routes.json') {
    return 'public, max-age=0, must-revalidate';
  }
  if (key.startsWith('data/')) {
    return 'public, max-age=60, must-revalidate';
  }
  if (
    key.startsWith('assets/') ||
    key.startsWith('fonts/') ||
    key.startsWith('notion-assets/')
  ) {
    return 'public, max-age=31536000, immutable';
  }
  return 'public, max-age=2592000';
};

const runOssutil = (args, { allowFailure = false, capture = false } = {}) => {
  const result = spawnSync(ossutilPath, args, {
    cwd: rootDir,
    encoding: 'utf8',
    stdio: capture ? 'pipe' : 'inherit',
  });

  if (result.error) throw result.error;
  if (result.status !== 0 && !allowFailure) {
    const detail = capture ? `\n${result.stderr || result.stdout || ''}` : '';
    throw new Error(`ossutil ${args[0]} failed with exit code ${result.status}.${detail}`);
  }

  return result;
};

const walkFiles = (directory) => {
  const files = [];
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const absolutePath = path.join(directory, entry.name);
    if (entry.isDirectory()) files.push(...walkFiles(absolutePath));
    else if (entry.isFile()) files.push(absolutePath);
  }
  return files;
};

const fingerprint = (absolutePath) => {
  const content = fs.readFileSync(absolutePath);
  return {
    md5: crypto.createHash('md5').update(content).digest('hex'),
    size: content.length,
  };
};

const parseRemoteStat = (text) => {
  const value = String(text || '');
  const etag = value.match(/(?:^|\n)ETag\s*:\s*"?([a-f\d-]+)"?/i)?.[1]?.toLowerCase();
  const size = value.match(/(?:^|\n)Content-Length\s*:\s*(\d+)/i)?.[1];
  const contentType = value.match(/(?:^|\n)Content-Type\s*:\s*([^\r\n]+)/i)?.[1]?.trim().toLowerCase();
  const cacheControl = value.match(/(?:^|\n)Cache-Control\s*:\s*([^\r\n]+)/i)?.[1]?.trim();
  return {
    etag: etag || null,
    size: size ? Number(size) : null,
    contentType: contentType || null,
    cacheControl: cacheControl || null,
  };
};

const statRemote = (key) => {
  const result = runOssutil(['stat', remoteUrl(key)], { allowFailure: true, capture: true });
  if (result.status !== 0) return null;
  return parseRemoteStat(`${result.stdout || ''}\n${result.stderr || ''}`);
};

const loadPreviousManifest = () => {
  const result = runOssutil(
    ['cp', '-f', remoteUrl(manifestKey), previousManifestPath],
    { allowFailure: true, capture: true },
  );

  if (result.status !== 0 || !fs.existsSync(previousManifestPath)) return null;

  try {
    const parsed = JSON.parse(fs.readFileSync(previousManifestPath, 'utf8'));
    return parsed?.version === 1 && parsed?.entries ? parsed : null;
  } catch (error) {
    console.warn(`[deploy] Ignoring unreadable previous manifest: ${error.message}`);
    return null;
  }
};

const entries = {};
const sources = {};

for (const absolutePath of walkFiles(distDir).sort()) {
  const relativePath = path.relative(distDir, absolutePath).split(path.sep).join('/');
  const file = {
    ...fingerprint(absolutePath),
    kind: 'file',
    contentType: discoveryFiles.get(relativePath),
    cacheControl: cacheControlForKey(relativePath, 'file'),
  };
  entries[relativePath] = file;
  sources[relativePath] = absolutePath;

  // OSS uses the directory index for /route/ and a separate object for /route.
  if (/^(?:blog|gallery)\/[^/]+\/index\.html$|^(?:works|uses|blog|thoughts|gallery|aboutme)\/index\.html$/.test(relativePath)) {
    const route = path.posix.dirname(relativePath);
    file.contentType = 'text/html';
    entries[route] = {
      ...file,
      kind: 'route',
      cacheControl: cacheControlForKey(route, 'route'),
    };
    sources[route] = absolutePath;
  }
}

const indexPath = path.join(distDir, 'index.html');
const routeManifestPath = path.join(distDir, 'data', 'static-routes.json');

if (fs.existsSync(indexPath) && fs.existsSync(routeManifestPath)) {
  const indexFingerprint = fingerprint(indexPath);
  const routeManifest = JSON.parse(fs.readFileSync(routeManifestPath, 'utf8'));

  for (const rawRoute of Array.isArray(routeManifest.routes) ? routeManifest.routes : []) {
    const key = String(rawRoute || '').replace(/^\/+/, '').replace(/\/+$/, '');
    if (!key || entries[key]) continue;
    entries[key] = {
      ...indexFingerprint,
      kind: 'route',
      contentType: 'text/html',
      cacheControl: cacheControlForKey(key, 'route'),
    };
    sources[key] = indexPath;
    // Keep existing section/gallery URLs working when directory indexes are enabled.
    entries[key + '/index.html'] = {
      ...entries[key],
      kind: 'file',
      cacheControl: cacheControlForKey(key + '/index.html', 'file'),
    };
    sources[key + '/index.html'] = indexPath;
  }
}

const previousManifest = loadPreviousManifest();
if (singleArticle && !previousManifest) throw new Error('Single-article upload requires the existing deployment manifest.');
const previousEntries = previousManifest?.entries || {};
const bootstrapFromRemote = !previousManifest;

let uploaded = 0;
let metadataUpdated = 0;
let skipped = 0;

console.log(
  `[deploy] Comparing ${Object.keys(entries).length} objects (${bootstrapFromRemote ? 'remote bootstrap' : codeOnlyDeploy ? 'code-only manifest mode' : 'manifest mode'}).`,
);

// Publish the HTML only after all files it references are in the bucket.
const sortedKeys = Object.keys(entries).sort();
const pageKeys = sortedKeys.filter(key => entries[key].kind === 'route' || key.endsWith('.html'));
const pages = new Set(pageKeys);
const indexKeys = singleArticle ? ['data/portfolio.json', 'data/build.json'] : [];
const uploadOrder = [
  ...sortedKeys.filter(key => !pages.has(key) && !indexKeys.includes(key) && !discoveryFiles.has(key)),
  ...pageKeys, ...indexKeys, ...sortedKeys.filter(key => discoveryFiles.has(key)),
];
if (singleArticle) {
  uploadOrder.sort((a, b) => Number(!a.startsWith('notion-assets/')) - Number(!b.startsWith('notion-assets/')));
}

for (const key of uploadOrder) {
  const current = entries[key];
  const previous = previousEntries[key];
  const sameAsManifest = previous
    && previous.md5 === current.md5
    && previous.size === current.size
    && previous.kind === current.kind
    && (previous.contentType || null) === (current.contentType || null)
    && (previous.cacheControl || null) === (current.cacheControl || null);

  if (sameAsManifest) {
    skipped += 1;
    continue;
  }

  let remote = null;
  if (bootstrapFromRemote || !previous || (previous.md5 === current.md5 && previous.size === current.size)) {
    remote = statRemote(key);
  }

  const sameContentOnRemote = remote
    && remote.etag === current.md5
    && remote.size === current.size;
  const needsTypeMetadata = current.contentType && remote?.contentType !== current.contentType;
  const needsCacheMetadata = Boolean(current.cacheControl)
    && remote?.cacheControl !== current.cacheControl;

  if (sameContentOnRemote && !needsTypeMetadata && !needsCacheMetadata) {
    skipped += 1;
    continue;
  }

  const metaParts = [];
  if (current.contentType) metaParts.push('Content-Type:' + current.contentType);
  if (current.cacheControl) metaParts.push(`Cache-Control:${current.cacheControl}`);
  const metaHeader = metaParts.join('#');

  if (!sameContentOnRemote) {
    console.log(`[deploy] Uploading ${key}`);
    const cpArgs = ['cp', '-f', sources[key], remoteUrl(key)];
    if (metaHeader) cpArgs.push('--meta', metaHeader);
    runOssutil(cpArgs);
    uploaded += 1;
  } else if (metaHeader) {
    console.log(`[deploy] Updating metadata for ${key}`);
    runOssutil(['set-meta', remoteUrl(key), metaHeader, '--update']);
    metadataUpdated += 1;
  }
}

const mergedEntries = (singleArticle || codeOnlyDeploy)
  ? { ...previousEntries, ...entries }
  : entries;

const currentManifest = {
  version: 1,
  generatedAt: new Date().toISOString(),
  commit: process.env.GITHUB_SHA || null,
  entries: mergedEntries,
};

fs.writeFileSync(currentManifestPath, `${JSON.stringify(currentManifest, null, 2)}\n`);
runOssutil(['cp', '-f', currentManifestPath, remoteUrl(manifestKey)]);

const summary = { uploaded, skipped, metadataUpdated, total: Object.keys(entries).length };
console.log(`[deploy] Complete: ${JSON.stringify(summary)}`);

if (process.env.GITHUB_STEP_SUMMARY) {
  fs.appendFileSync(
    process.env.GITHUB_STEP_SUMMARY,
    [
      '',
      '### Incremental upload',
      '',
      `- Mode: ${codeOnlyDeploy ? 'code-only fast deploy' : singleArticle ? 'single-article' : 'full/smart sync'}`,
      `- Uploaded: ${uploaded}`,
      `- Skipped unchanged: ${skipped}`,
      `- Metadata updates: ${metadataUpdated}`,
      `- Total objects checked: ${summary.total}`,
      '',
    ].join('\n'),
  );
}
