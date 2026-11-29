import assert from 'node:assert/strict';
import { Script } from 'node:vm';
import { read, manifest } from './project.mjs';

const html = read('index.html');
const expected = manifest.scriptGroups.flat();
const actual = [...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map((m) => m[1]);
assert.deepEqual(actual, expected, 'Script dosyaları ve yükleme sırası uyuşmalı.');
assert.ok(html.includes(`<link rel="stylesheet" href="${manifest.stylesheet}" />`));
assert.ok(read(manifest.stylesheet).length > 0);
assert.ok(!/<script\s[^>]*(?:type="module"|\basync\b|\bdefer\b)/.test(html),
  'Bu geçiş aşamasında ortak kapsam ve yükleme sırası korunmalı.');
for (const path of expected) new Script(read(path), { filename: path });
console.log(`${expected.length} JavaScript dosyası: sözdizimi ve yükleme sırası doğrulandı.`);
