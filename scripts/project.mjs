import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';

export const root = fileURLToPath(new URL('../', import.meta.url));
export const read = (path) => readFileSync(resolve(root, path), 'utf8');
export const manifest = JSON.parse(read('scripts/source-manifest.json'));

// Yerel geliştirmedeki sıralı script etiketlerini tek dosyada toplar.
// Grup sınırları eski HTML'deki iki script bloğunu korur.
export function singleFileHTML() {
  let html = read('index.html');
  html = html.replace(
    `<link rel="stylesheet" href="${manifest.stylesheet}" />`,
    () => `<style>${read(manifest.stylesheet)}</style>`,
  );
  for (const group of manifest.scriptGroups) {
    const tags = group.map((path) => `<script src="${path}"></script>`).join('\n');
    if (!html.includes(tags)) throw new Error('Script sırası kaynak manifestiyle uyuşmuyor.');
    html = html.replace(tags, () => `<script>${group.map(read).join('')}</script>`);
  }
  return html;
}
