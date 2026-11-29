import { execFileSync } from 'node:child_process';
import { createContext, runInContext } from 'node:vm';
import { root, read, manifest, singleFileHTML } from '../scripts/project.mjs';

export const originalHTML = execFileSync('git', ['show', `${manifest.baselineCommit}:index.html`], {
  cwd: root, encoding: 'utf8', maxBuffer: 2_000_000,
});
const inlineScripts = (html) => [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
export const variants = {
  original: inlineScripts(originalHTML),
  split: manifest.scriptGroups.flat().map(read),
  single: inlineScripts(singleFileHTML()),
};

const line = (account, debit = 0, credit = 0, quantity = 0) => ({
  account, debit, credit, quantity, desc: 'Örnek işlem',
});
const voucher = (no, lines) => ({
  date: `2026-01-${String(no).padStart(2, '0')}`, no: String(no), desc: `Örnek fiş ${no}`,
  createdAt: `2026-01-${String(no).padStart(2, '0')}T09:00:00.000Z`, lines,
});
export const fixture = [
  voucher(1, [line('100', 1000), line('500', 0, 1000)]),
  voucher(2, [line('153.01', 1000, 0, 10), line('191', 200), line('320', 0, 1200)]),
  voucher(3, [line('153.01', 2000, 0, 10), line('191', 400), line('320', 0, 2400)]),
  voucher(4, [line('120', 3600), line('600.01', 0, 3000, 15), line('391', 0, 600)]),
  voucher(5, [line('320', 600), line('102', 0, 600)]),
  voucher(6, [line('770', 250), line('100', 0, 250)]),
];
export const subaccounts = [
  { code: '153.01', name: 'Örnek ticari mal' },
  { code: '600.01', name: 'Örnek satışlar' },
];

// Hesaplama/aktarım testleri için bellek içi tarayıcı sınırları.
// Ekran başlatma olayları çalıştırılmaz; gerçek DOM ayrıca tarayıcıda kontrol edilir.
export function runtime(variant, seeded = true) {
  const storage = new Map();
  const alerts = [];
  const fieldIds = variant === 'original' ? ['rpFrom', 'rpTo', 'rpAccount'] : ['mzFrom', 'mzTo'];
  const nodes = new Map(fieldIds.map((id) => [id, { value: '' }]));
  const document = {
    getElementById: (id) => nodes.get(id) || null,
    querySelector: () => null,
    querySelectorAll: () => [],
    addEventListener() {},
  };
  const FixedDate = class extends Date {
    constructor(...args) { super(...(args.length ? args : ['2026-11-13T09:00:00.000Z'])); }
    static now() { return Date.parse('2026-11-13T09:00:00.000Z'); }
  };
  const context = createContext({
    document, Date: FixedDate, console,
    localStorage: {
      getItem: (key) => storage.get(key) ?? null,
      setItem: (key, value) => storage.set(key, String(value)),
      removeItem: (key) => storage.delete(key),
    },
    alert: (message) => alerts.push(message), confirm: () => true,
    addEventListener() {}, setTimeout() {}, setInterval() {},
    FileReader: class {
      readAsText(file) { this.result = file.text; this.onload(); }
    },
  });
  context.window = context;
  for (const code of variants[variant]) runInContext(code, context, { timeout: 2000 });
  const evaluate = (code) => runInContext(code, context, { timeout: 2000 });
  const json = (code) => JSON.parse(evaluate(`JSON.stringify(${code})`));
  if (seeded) evaluate(`DB.vouchers = ${JSON.stringify(fixture)}; SUBACCOUNTS = ${JSON.stringify(subaccounts)};`);
  return { evaluate, json, storage, alerts, nodes };
}
