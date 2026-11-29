import test from 'node:test';
import assert from 'node:assert/strict';
import { runtime, fixture } from './support.mjs';

for (const variant of ['split', 'single']) {
  test(`${variant}: yevmiye tarih/fiş sırası ve alt hesap adları, kayıtlar korunur`, () => {
    const app = runtime(variant);
    app.evaluate(`DB.vouchers = [
      {date:'2026-02-01',no:'1',desc:'Şubat',lines:[]},
      {date:'2026-01-01',no:'10',lines:[{account:'500',credit:123.45},{account:'153.01',debit:123.45,desc:'Alış'}]},
      {date:'2026-01-01',no:'2',lines:[]}
    ]`);
    const before = app.json('DB.vouchers');
    const entries = app.json('getJournalEntries()');
    assert.deepEqual(entries.map(entry => [entry.key, entry.no]), [
      ['2026-01-01|2', '2'], ['2026-01-01|10', '10'], ['2026-02-01|1', '1'],
    ]);
    assert.deepEqual(entries[1].lines.map(line => [line.code, line.name, line.debit, line.credit, line.desc]), [
      ['153.01', 'Örnek ticari mal', 12345, 0, 'Alış'], ['500', 'SERMAYE', 0, 12345, ''],
    ]);
    assert.deepEqual(app.json('DB.vouchers'), before);
    assert.equal(app.storage.size, 0);
  });

  test(`${variant}: yevmiye kartında açıklama seçeneği ve HTML güvenliği`, () => {
    const app = runtime(variant);
    app.evaluate(`const entry = getJournalEntries()[0];
      entry.desc = '<img src=x onerror=alert(1)>';
      entry.lines[0].desc = 'Satır <script>alert(1)</script>';
      entry.lines[0].name = 'Kasa & banka';`);
    const hidden = app.evaluate('journalCardHTML(entry)');
    assert.match(hidden, /journal-line-description" hidden/);
    assert.match(hidden, /Kasa &amp; banka/);
    assert.match(hidden, /&lt;img src=x onerror=alert\(1\)&gt;/);
    assert.doesNotMatch(hidden, /<script>|<img/);
    assert.match(hidden, /Fiş No: 0001/);
    assert.match(hidden, /01\.01\.2026/);
    assert.match(hidden, /data-journal-key="2026-01-01\|1"/);
    const shown = app.evaluate('journalCardHTML(entry, {descriptions:true})');
    assert.doesNotMatch(shown, /journal-line-description" hidden/);
    assert.match(shown, /Satır &lt;script&gt;/);
    const print = app.evaluate('journalCardHTML(entry, {print:true,wide:true})');
    assert.match(print, /journal-print-wide/);
    assert.doesNotMatch(print, /data-journal-key|tabindex/);
  });

  test(`${variant}: ana hesap toplamları ve miktarlar iki kez sayılmadan gösterilir`, () => {
    const app = runtime(variant);
    app.evaluate(`const [entry] = getJournalEntries([{date:'2026-02-01',no:'7',desc:'Örnek fiş',lines:[
      {account:'153.01',debit:65,quantity:3.5,desc:'Alış'},
      {account:'320',credit:85},
      {account:'153.02.01',debit:30,quantity:2},
      {account:'153.01',credit:10,quantity:1}
    ]}]);`);
    assert.deepEqual(app.json('journalDisplayLines(entry.lines, true).map(l=>[l.code,l.debit,l.credit,!!l.isSummary])'), [
      ['153',6500 + 3000,0,true], ['153.01',6500,0,false], ['153.02.01',3000,0,false],
      ['320',0,8500,false], ['153',0,1000,true], ['153.01',0,1000,false]
    ]);
    const main = app.evaluate('journalCardHTML(entry, {mainAccounts:true})');
    assert.match(main, /class="journal-main-account"/);
    assert.doesNotMatch(main, /<th>Miktar<\/th>/);
    const quantity = app.evaluate('journalCardHTML(entry, {quantities:true})');
    assert.match(quantity, /<th>Miktar<\/th>[\s\S]*>3,50<\/td>/);
    assert.doesNotMatch(quantity, /class="journal-main-account"/);
    const printed = app.evaluate(`journalPrintPagesHTML(
      paginateJournal([entry], ()=>10, {height:20,gap:1}), {mainAccounts:true,quantities:true,descriptions:true})`);
    assert.match(printed, /Madde Toplamı<\/th>\s*<td[^>]*>95,00<\/td>\s*<td[^>]*>95,00<\/td><td><\/td>/);
    assert.match(printed, /DEVREDEN DAHİL TOPLAM<\/strong><strong[^>]*>95,00<\/strong><strong[^>]*>95,00<\/strong>/);
    assert.match(printed, /<th>Miktar<\/th>/);
    assert.match(printed, /\(Alış\)/);
    assert.equal(app.evaluate('entry.lines.length'), 4);
  });

  for (const twoColumns of [false, true]) {
    test(`${variant}: ${twoColumns ? 'çift' : 'tek'} sütun sayfalama, sıra ve devreden toplamlar`, () => {
      const app = runtime(variant, false);
      app.evaluate(`const entries = Array.from({length:6}, (_,index)=>({no:String(index+1),lines:[{debit:123,credit:123}]}));
        const pages = paginateJournal(entries, ()=>6, {twoColumns:${twoColumns},height:13,gap:1});`);
      const pages = app.json('pages');
      assert.deepEqual(pages.map(page => page.columns.map(column => column.map(entry => entry.no))), twoColumns
        ? [[['1', '2'], ['3', '4']], [['5', '6'], []]]
        : [[['1', '2']], [['3', '4']], [['5', '6']]]);
      assert.deepEqual(pages.map(page => [page.debitTotal, page.creditTotal]), twoColumns
        ? [[492, 492], [738, 738]] : [[246, 246], [492, 492], [738, 738]]);
      assert.deepEqual(pages.flatMap(page => page.columns.flat().map(entry => entry.no)), ['1', '2', '3', '4', '5', '6']);
      assert.equal(app.evaluate('entries.length'), 6);
      assert.equal(app.storage.size, 0);
    });
  }

  test(`${variant}: dar sütuna sığmayan fiş tek geniş sayfaya alınır, sıra korunur`, () => {
    const app = runtime(variant, false);
    app.evaluate(`const entries = [1,2,3].map(no=>({no:String(no),lines:[{debit:100,credit:100}]}));
      const pages = paginateJournal(entries, (entry,wide)=>entry.no==='2' ? (wide?8:20) : 4, {twoColumns:true,height:10,gap:1});`);
    assert.deepEqual(app.json('pages.map(page=>({numbers:page.columns.flat().map(entry=>entry.no),wide:page.wide,total:page.debitTotal}))'), [
      {numbers:['1'],wide:false,total:100}, {numbers:['2'],wide:true,total:200}, {numbers:['3'],wide:false,total:300},
    ]);
  });

  test(`${variant}: boş kayıt, tam sınır ve geçersiz baskı ölçüleri`, () => {
    const app = runtime(variant, false);
    assert.deepEqual(app.json('getJournalEntries()'), []);
    assert.deepEqual(app.json('paginateJournal([], ()=>1, {height:10,gap:1})'), []);
    app.evaluate(`const entries = [1,2,3,4].map(no=>({no:String(no),lines:[]}));`);
    assert.equal(app.evaluate('paginateJournal(entries, ()=>5, {twoColumns:true,height:10,gap:0}).length'), 1);
    for (const measure of ['()=>0', '()=>NaN', '()=>Infinity', '()=>-1']) {
      assert.throws(() => app.evaluate(`paginateJournal(entries, ${measure}, {height:10,gap:1})`), /ölçüsü/);
    }
    for (const twoColumns of [false, true]) {
      assert.throws(() => app.evaluate(`paginateJournal(entries, ()=>11, {twoColumns:${twoColumns},height:10,gap:1})`), /1 numaralı fiş.*sığmıyor/);
    }
    assert.throws(() => app.evaluate('paginateJournal(entries, ()=>1, {height:0,gap:1})'), /geçersiz/);
    assert.throws(() => app.evaluate('paginateJournal(entries, ()=>1, {height:10,gap:-1})'), /geçersiz/);
  });

  test(`${variant}: baskı HTML'i bütün fişleri, satır açıklaması seçimini ve toplamları içerir`, () => {
    const app = runtime(variant);
    app.evaluate('const pages = paginateJournal(getJournalEntries(), ()=>10, {twoColumns:true,height:20,gap:1});');
    const html = app.evaluate('journalPrintPagesHTML(pages, {descriptions:true})');
    assert.equal((html.match(/class="journal-print-page/g) || []).length, 3);
    assert.equal((html.match(/<article/g) || []).length, fixture.length);
    assert.equal((html.match(/DEVREDEN DAHİL TOPLAM/g) || []).length, 3);
    assert.match(html, /9\.050,00/);
    assert.doesNotMatch(html, /journal-line-description" hidden/);
    assert.match(app.evaluate('journalPrintPagesHTML(pages, {})'), /journal-line-description" hidden/);
  });

  test(`${variant}: yevmiyeden fişi açma, taslak iptali ve bulunamayan kayıt`, () => {
    const app = runtime(variant);
    app.nodes.set('v_msg', {textContent:'', classList:{remove(){}}});
    app.evaluate(`let loadedKey = ''; let selectedTab = '';
      loadVoucherByKey = key => { loadedKey = key; READONLY_MODE = true; return true; };
      activateWorkspaceTab = id => { selectedTab = id; };
      FORM_DIRTY = true;
      confirm = () => false;`);
    assert.equal(app.evaluate("openReferencedVoucher('2026-01-01|1')"), false);
    assert.equal(app.evaluate('loadedKey'), '');
    assert.equal(app.evaluate('FORM_DIRTY'), true);
    app.evaluate('confirm = () => true');
    assert.equal(app.evaluate("openReferencedVoucher('2026-01-01|1')"), true);
    assert.equal(app.evaluate('loadedKey'), '2026-01-01|1');
    assert.equal(app.evaluate('selectedTab'), 'tab-voucher');
    assert.equal(app.evaluate('READONLY_MODE'), true);
    assert.equal(app.evaluate("openReferencedVoucher('2026-01-01|999')"), false);
    assert.equal(app.storage.size, 0);
  });
}

test('Baskı kapanışta veya önizleme açılmadığında temizlenir', async () => {
  const app = runtime('split');
  for (const id of ['journalMessage', 'journalPrintOne', 'journalPrintTwo', 'journalLineDescriptions']) {
    app.nodes.set(id, {textContent:'', disabled:false, checked:true});
  }
  app.evaluate(`
    const children = new Set();
    const classes = new Set();
    const listeners = new Map();
    const timers = new Map();
    let timerId = 0;
    setTimeout = callback=>{ timers.set(++timerId, callback); return timerId; };
    clearTimeout = id=>timers.delete(id);
    document.createElement = () => ({style:{}, setAttribute(){}, appendChild(){},
      getBoundingClientRect(){return {height:this.style.height==='3mm' ? 10 : 100}},
      firstElementChild:{getBoundingClientRect(){return {height:40}}},
      remove(){children.delete(this)}});
    document.body = {appendChild:element=>children.add(element), classList:classes};
    classes.remove = token=>classes.delete(token);
    document.head = {appendChild:element=>children.add(element)};
    requestAnimationFrame = callback=>callback();
    window.addEventListener = (name,callback)=>listeners.set(name,callback);
    window.removeEventListener = name=>listeners.delete(name);
    let printCalls = 0;
    window.print = ()=>{ printCalls++; };
  `);
  await app.evaluate('printJournalLayout(true)');
  assert.equal(app.evaluate('printCalls'), 1);
  assert.equal(app.evaluate('classes.has("journal-printing")'), true);
  const output = app.evaluate('[...children].find(node=>node.id==="journalPrintRoot").innerHTML');
  assert.match(output, /DEVREDEN DAHİL TOPLAM/);
  assert.match(output, /9\.050,00/);
  assert.equal(app.nodes.get('journalPrintTwo').disabled, true);
  app.evaluate('listeners.get("beforeprint")(); [...timers.values()].forEach(fn=>fn())');
  assert.equal(app.evaluate('classes.has("journal-printing")'), true);
  app.evaluate('listeners.get("afterprint")()');
  assert.equal(app.evaluate('children.size'), 0);
  assert.equal(app.evaluate('classes.has("journal-printing")'), false);
  assert.equal(app.nodes.get('journalPrintTwo').disabled, false);
  await app.evaluate('printJournalLayout(false)');
  app.evaluate('[...timers.values()].forEach(fn=>fn())');
  assert.equal(app.evaluate('children.size'), 0);
  assert.equal(app.nodes.get('journalPrintOne').disabled, false);
  assert.match(app.nodes.get('journalMessage').textContent, /penceresi açılmadı/);
});

test('Kaydetme sonrası zamanlayıcı açılan kayıtlı fişi veya yeni taslağı sıfırlamaz', () => {
  for (const state of ['READONLY_MODE = true', 'FORM_DIRTY = true', 'CURRENT_VOUCHER_ORIGINAL_KEY = null', '']) {
    const app = runtime('split', false);
    app.nodes.set('v_msg', {textContent:''});
    app.evaluate(`const timers = [];
      setTimeout = fn=>timers.push(fn);
      collectVoucher = ()=>({date:'2026-01-01',no:'1',lines:[{account:'100',debit:1,credit:0},{account:'500',debit:0,credit:1}]});
      refreshVoucherList = ()=>{};
      renderMizan = ()=>{};
      let reset = false;
      newVoucher = ()=>{reset = true};
      saveVoucher(); ${state}; timers.at(-1)();`);
    assert.equal(app.evaluate('reset'), !state);
    assert.equal(app.evaluate('DB.vouchers.length'), 1);
  }
});
