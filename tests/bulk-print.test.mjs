import test from 'node:test';
import assert from 'node:assert/strict';
import { runtime } from './support.mjs';

function mockPrintDOM(app){
  app.nodes.set('bulkPrintMessage', {textContent:''});
  app.nodes.set('bulkPrintButton', {disabled:false});
  app.evaluate(`
    let selected = ['journal','ledger','trial','income','balance'];
    let pairHeight = 100, printCalls = 0, printError = false;
    const children = new Set(), classes = new Set(), listeners = new Map(), timers = new Map();
    let timerId = 0;
    function element(){ return { style:{},setAttribute(){},innerHTML:'',
      firstElementChild:{getBoundingClientRect:()=>({height:pairHeight})},
      appendChild(){},remove(){children.delete(this)},
      getBoundingClientRect(){return {height:parseFloat(this.style.height || '0') * 10}} }; }
    document.createElement = element;
    document.body = {appendChild:node=>children.add(node),classList:classes};
    classes.remove = value=>classes.delete(value);
    document.head = {appendChild:node=>children.add(node)};
    document.querySelectorAll = ()=>selected.map(value=>({value}));
    window.addEventListener = (name,fn)=>listeners.set(name,fn);
    window.removeEventListener = name=>listeners.delete(name);
    requestAnimationFrame = fn=>fn();
    setTimeout = fn=>{timers.set(++timerId,fn);return timerId};
    clearTimeout = id=>timers.delete(id);
    window.print = ()=>{printCalls++;if(printError) throw new Error('Baskı hatası')};
  `);
}

for (const variant of ['split','single']){
  test(`${variant}: toplu baskının tüm seçim birleşimleri sabit sırada ve tekrarsızdır`, () => {
    const app = runtime(variant);
    const ids = ['journal','ledger','trial','income','balance'];
    for (let mask = 0; mask < 32; mask++){
      const selected = ids.filter((_,i)=>mask & (1<<i));
      app.evaluate(`const selected${mask} = ${JSON.stringify([...selected].reverse().concat(selected,'unknown'))}`);
      const groups = app.json(`planBulkPrint(selected${mask},true)`);
      assert.deepEqual(groups.flat(), selected);
      assert.equal(groups.some(group=>group.length===2), selected.includes('income') && selected.includes('balance'));
    }
    assert.deepEqual(app.json("planBulkPrint(['balance','income'],false)"), [['income'],['balance']]);
  });

  test(`${variant}: toplu mizanda alt hesap tutarları bir kez toplanır`, () => {
    const app = runtime(variant);
    const html = app.evaluate('bulkTrialHTML(getGeneralLedgerAccounts())');
    assert.equal((html.match(/153\.01/g)||[]).length, 1);
    assert.doesNotMatch(html, />153<\/td>/);
    assert.match(html, /GENEL TOPLAM<\/th><td class="right">9\.050,00<\/td><td class="right">9\.050,00/);
    assert.match(html, /3\.000,00/);
    app.evaluate("SUBACCOUNTS[0].name = '<img src=x>'");
    assert.match(app.evaluate('bulkTrialHTML(getGeneralLedgerAccounts())'), /&lt;img src=x&gt;/);
    assert.equal(app.storage.size, 0);
  });

  test(`${variant}: toplu gelir tablosu mizan filtresinden bağımsız tüm verileri kullanır`, () => {
    const app = runtime(variant);
    const before = app.evaluate('makeIncomeReportHTML()');
    app.nodes.get('mzFrom').value = '2026-02-01';
    assert.match(app.evaluate('makeIncomeReportHTML()'), /3\.000,00/);
    assert.equal(app.evaluate('makeIncomeReportHTML()'), before);
    assert.equal(app.nodes.get('mzFrom').value, '2026-02-01');
  });

  test(`${variant}: statik bilanço aynı kaynak toplamlarını kullanır ve otomatik kâr eklemez`, () => {
    const app = runtime(variant);
    const before = app.json('DB.vouchers');
    const source = app.evaluate('makeBalanceSheetReportHTML()');
    const html = app.evaluate('makeBalanceSheetReportHTML()');
    assert.equal(app.evaluate('makeBalanceSheetReportHTML({dataOnly:true}).netProfit'),3000);
    assert.equal(html,source);
    assert.match(html, /VARLIK \(AKTİF\) TOPLAMI<\/th><td class="right">7\.350,00/);
    assert.match(html, /KAYNAKLAR \(PASİF\) TOPLAMI<\/th><td class="right">4\.600,00/);
    assert.match(html, /Fark: 2\.750,00 TL/);
    assert.doesNotMatch(html, /<script|<style|<button|<select|590\./);
    assert.deepEqual(app.json('DB.vouchers'), before);
    assert.equal(app.evaluate('makeBalanceSheetReportHTML()'), source);
  });

  test(`${variant}: toplu baskı sadece seçili raporları hazırlar ve finansal çifti ölçer`, async () => {
    const app = runtime(variant);
    mockPrintDOM(app);
    let html = await app.evaluate("buildBulkPrintHTML(['balance','income','trial'],element())");
    assert.match(html, /bulk-financial-pair/);
    assert.deepEqual([...html.matchAll(/data-bulk-report="([^"]+)"/g)].map(m=>m[1]), ['trial','income','balance']);
    assert.doesNotMatch(html, /<style|<script|data-ledger-voucher/);
    app.evaluate('pairHeight=3000');
    html = await app.evaluate("buildBulkPrintHTML(['income','balance'],element())");
    assert.doesNotMatch(html, /bulk-financial-pair/);
    assert.equal((html.match(/class="bulk-print-report"/g)||[]).length, 2);
  });

  test(`${variant}: toplu yevmiye Yazdır2 düzeni ve görünüm seçeneklerini korur`, async () => {
    const app = runtime(variant);
    mockPrintDOM(app);
    for (const id of ['journalLineDescriptions','journalMainAccounts','journalQuantities']) app.nodes.set(id,{checked:true});
    const html = await app.evaluate("buildBulkPrintHTML(['journal'],element())");
    assert.equal((html.match(/journal-print-column"/g)||[]).length, 2);
    assert.match(html, /journal-main-account/);
    assert.match(html, /<th>Miktar<\/th>/);
    assert.match(html, /DEVREDEN DAHİL TOPLAM/);
    assert.match(html, /9\.050,00/);
    assert.doesNotMatch(html, /data-journal-key|<button/);
  });

  test(`${variant}: toplu baskı önizleme kapanana kadar kalır, iptal sonrası temizlenir`, async () => {
    const app = runtime(variant);
    mockPrintDOM(app);
    const original = app.json('DB.vouchers');
    await app.evaluate('printSelectedReports()');
    assert.equal(app.evaluate('printCalls'),1);
    assert.equal(app.nodes.get('bulkPrintButton').disabled,true);
    assert.equal(app.evaluate("classes.has('bulk-printing')"),true);
    assert.match(app.evaluate("[...children].find(n=>n.id==='bulkPrintRoot').innerHTML"), /data-bulk-report="balance"/);
    app.evaluate("listeners.get('beforeprint')(); [...timers.values()].forEach(fn=>fn())");
    assert.equal(app.nodes.get('bulkPrintButton').disabled,true);
    app.evaluate("listeners.get('afterprint')()");
    assert.equal(app.evaluate('children.size'),0);
    assert.equal(app.nodes.get('bulkPrintButton').disabled,false);
    assert.equal(app.evaluate('JOURNAL_PRINTING'),false);
    assert.deepEqual(app.json('DB.vouchers'),original);
    assert.equal(app.storage.size,0);
  });

  test(`${variant}: toplu baskı engellenince veya hata verince kilit açılır`, async () => {
    const app = runtime(variant);
    mockPrintDOM(app);
    await app.evaluate('printSelectedReports()');
    app.evaluate('[...timers.values()].forEach(fn=>fn())');
    assert.match(app.nodes.get('bulkPrintMessage').textContent,/penceresi açılmadı/);
    assert.equal(app.evaluate('children.size'),0);
    app.evaluate('printError=true');
    await app.evaluate('printSelectedReports()');
    assert.equal(app.nodes.get('bulkPrintMessage').textContent,'Baskı hatası');
    assert.equal(app.evaluate('children.size'),0);
    assert.equal(app.nodes.get('bulkPrintButton').disabled,false);
  });

  test(`${variant}: boş seçim, boş veri ve başka baskı varken pencere açılmaz`, async () => {
    const app = runtime(variant, false);
    mockPrintDOM(app);
    app.evaluate('selected=[]');
    await app.evaluate('printSelectedReports()');
    assert.match(app.nodes.get('bulkPrintMessage').textContent,/En az bir rapor/);
    app.evaluate("selected=['trial']");
    await app.evaluate('printSelectedReports()');
    assert.match(app.nodes.get('bulkPrintMessage').textContent,/kayıtlı fiş yok/);
    app.evaluate('GENERAL_LEDGER_PRINTING=true');
    await app.evaluate('printSelectedReports()');
    assert.equal(app.evaluate('printCalls'),0);
    assert.equal(app.evaluate('children.size'),0);
  });
}
