import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { root, singleFileHTML } from './project.mjs';

const output = resolve(root, 'dist/index.html');
mkdirSync(resolve(root, 'dist'), { recursive: true });
writeFileSync(output, singleFileHTML());
console.log(`Tek dosyalı sürüm oluşturuldu: ${output}`);
