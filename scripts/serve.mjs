import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
import { root, manifest } from './project.mjs';

const compare = process.argv.includes('--compare');
const port = Number(process.env.PORT || 4173);
const allowed = new Map([
  ['/', 'index.html'],
  ['/index.html', 'index.html'],
  ['/single-file/index.html', 'dist/index.html'],
  ...[manifest.stylesheet, ...manifest.scriptGroups.flat()].map((path) => [`/${path}`, path]),
]);
const baseline = compare
  ? execFileSync('git', ['show', `${manifest.baselineCommit}:index.html`], { cwd: root })
  : null;

const server = createServer(async (request, response) => {
  const pathname = new URL(request.url, 'http://127.0.0.1').pathname;
  if (!['GET', 'HEAD'].includes(request.method)) {
    response.writeHead(405, { Allow: 'GET, HEAD' }).end();
    return;
  }
  try {
    const path = allowed.get(pathname);
    const original = compare && pathname === '/reference/index.html';
    if (!path && !original) {
      response.writeHead(404).end('Bulunamadı');
      return;
    }
    const data = original ? baseline : await readFile(resolve(root, path));
    const type = path?.endsWith('.css') ? 'text/css'
      : path?.endsWith('.js') ? 'text/javascript' : 'text/html';
    response.writeHead(200, {
      'Content-Type': `${type}; charset=utf-8`,
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    });
    response.end(request.method === 'HEAD' ? undefined : data);
  } catch {
    response.writeHead(404).end('Dosya bulunamadı. Tek dosyalı önizleme için npm run build çalıştırın.');
  }
});
server.on('error', (error) => {
  console.error(error.message);
  process.exitCode = 1;
});
server.listen(port, '127.0.0.1', () => {
  console.log(`Program: http://127.0.0.1:${port}/`);
  if (compare) console.log(`Orijinal: http://127.0.0.1:${port}/reference/index.html`);
});
