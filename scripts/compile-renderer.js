const fs = require('node:fs');
const path = require('node:path');
const { buildSync } = require('esbuild');

module.exports = function compileRenderer() {
  const outfile = path.join(__dirname, '../node_modules/.cache', 'render-' + process.pid + '.cjs');
  buildSync({
    entryPoints: [path.join(__dirname, 'render-page.tsx')], outfile,
    bundle: true, packages: 'external', platform: 'node', target: 'node20',
    loader: { '.css': 'empty' }, logLevel: 'error'
  });
  try { return require(outfile); }
  finally { fs.unlinkSync(outfile); }
};
