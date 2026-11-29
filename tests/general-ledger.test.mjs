import test from 'node:test';
import assert from 'node:assert/strict';
import { runtime } from './support.mjs';

for (const variant of ['split', 'single']) {
  test(`${variant}: büyük defter hareketleri, toplamlar ve bakiye yönü`, () => {
    const app = runtime(variant);
    const original = app.json('DB.vouchers');
    assert.deepEqual(app.json(`getGeneralLedgerAccounts().filter(a=>['100','102','500'].includes(a.code))
      .map(a=>[a.code,a.debitTotal,a.creditTotal,a.debitBalance,a.creditBalance])`), [
      ['100',100000,25000,75000,0], ['102',0,60000,0,60000], ['500',0,100000,0,100000],
    ]);
    assert.deepEqual(app.json('DB.vouchers'), original);
    assert.equal(app.storage.size, 0);
  });

  test(`${variant}: büyük defter fişleri tarih ve sayısal fiş numarasına göre sıralar`, () => {
    const app = runtime(variant, false);
    app.evaluate(`DB.vouchers = [
      {date:'2026-02-01',no:'1',lines:[{account:'100',debit:1}]},
      {date:'2026-01-01',no:'10',lines:[{account:'100',debit:10}]},
      {date:'2026-01-01',no:'2',desc:'Fiş açıklaması',lines:[{account:'100',debit:2,desc:'Satır açıklaması'},{account:'100',debit:3}]}
    ]`);
    assert.deepEqual(app.json('getGeneralLedgerAccounts()[0].debitEntries.map(e=>[e.key,e.amount,e.desc])'), [
      ['2026-01-01|2',200,'Satır açıklaması'], ['2026-01-01|2',300,'Fiş açıklaması'],
      ['2026-01-01|10',1000,''], ['2026-02-01|1',100,''],
    ]);
  });

  test(`${variant}: büyük defter alt hesapları ayrı gösterir ve üst hesapta yinelemez`, () => {
    const app = runtime(variant);
    assert.deepEqual(app.json("getGeneralLedgerAccounts().filter(a=>a.code.startsWith('153')).map(a=>[a.code,a.name,a.debitTotal])"),
      [['153.01','Örnek ticari mal',300000]]);
    app.evaluate(`SUBACCOUNTS.push({code:'153.02.01',name:'Çok seviyeli alt hesap'});
      DB.vouchers.push({date:'2026-02-01',no:'7',lines:[{account:'153.02.01',debit:50},{account:'999',credit:50}]})`);
    assert.equal(app.evaluate("getGeneralLedgerAccounts().find(a=>a.code==='153.02.01').debitTotal"), 5000);
    assert.equal(app.evaluate("getGeneralLedgerAccounts().find(a=>a.code==='999').creditTotal"), 5000);
  });

  test(`${variant}: büyük defter kuruşları tam sayı toplar; sıfır bakiye borç tarafında görünür`, () => {
    const app = runtime(variant, false);
    app.evaluate(`DB.vouchers = [{date:'2026-01-01',no:'1',lines:[
      {account:'100',debit:0.10},{account:'100',debit:0.20},{account:'100',credit:0.30}
    ]}]`);
    assert.deepEqual(app.json('getGeneralLedgerAccounts().map(a=>[a.debitTotal,a.creditTotal,a.debitBalance,a.creditBalance])'), [[30,30,0,0]]);
    const html = app.evaluate('generalLedgerCardHTML(getGeneralLedgerAccounts()[0])');
    assert.match(html, /Bakiye 0,00/);
    assert.doesNotMatch(html, /-0,00/);
    assert.equal((html.match(/Top\. 0,30/g) || []).length, 2);
  });

  test(`${variant}: boş ve hareketsiz hesaplar için doğru boş durum`, () => {
    const app = runtime(variant, false);
    assert.deepEqual(app.json('getGeneralLedgerAccounts()'), []);
    app.evaluate(`DB.vouchers = [{date:'2026-01-01',no:'1',lines:[{account:'100',quantity:2},{account:'',debit:10}]}]`);
    assert.deepEqual(app.json('getGeneralLedgerAccounts()'), []);
    const html = app.evaluate('generalLedgerContentHTML([])');
    assert.match(html, /Henüz kayıt yok/);
    assert.match(html, /data-ledger-new-voucher/);
  });

  test(`${variant}: T kartı hareket, toplam, bakiye ve güvenli fiş bağlantısı içerir`, () => {
    const app = runtime(variant);
    app.evaluate(`const card = getGeneralLedgerAccounts().find(a=>a.code==='100');
      card.name = '<img src=x onerror=alert(1)>';
      card.debitEntries[0].desc = 'Açıklama " & <script>';`);
    const html = app.evaluate('generalLedgerCardHTML(card)');
    assert.match(html, /BORÇ/);
    assert.match(html, /ALACAK/);
    assert.match(html, /data-ledger-voucher="2026-01-01\|1"/);
    assert.match(html, /M1<\/span>/);
    assert.match(html, /Top\. 1\.000,00/);
    assert.match(html, /Top\. 250,00/);
    assert.match(html, /Bakiye 750,00/);
    assert.match(html, /&lt;img/);
    assert.match(html, /&quot; &amp; &lt;script&gt;/);
    assert.doesNotMatch(html, /<img|<script/);
    const print = app.evaluate('buildGeneralLedgerPrintHTML([card])');
    assert.match(print, /Büyük Defter \(T Hesapları\)/);
    assert.match(print, /Top\. 1\.000,00/);
    assert.doesNotMatch(print, /<a |data-ledger-voucher|<button/);
  });

  test(`${variant}: büyük defter baskı kapanışı, engellenen baskı ve boş baskı`, async () => {
    const app = runtime(variant);
    app.nodes.set('generalLedgerMessage', {textContent:''});
    app.nodes.set('generalLedgerPrint', {disabled:false});
    app.evaluate(`const children = new Set(); const classes = new Set(); const listeners = new Map();
      const timers = new Map(); let timerId = 0; let printCalls = 0;
      document.createElement = ()=>({remove(){children.delete(this)}});
      document.body = {appendChild:element=>children.add(element),classList:classes};
      classes.remove = token=>classes.delete(token);
      document.head = {appendChild:element=>children.add(element)};
      requestAnimationFrame = callback=>callback();
      setTimeout = callback=>{timers.set(++timerId,callback);return timerId};
      clearTimeout = id=>timers.delete(id);
      window.addEventListener = (name,callback)=>listeners.set(name,callback);
      window.removeEventListener = name=>listeners.delete(name);
      window.print = ()=>{printCalls++};`);
    await app.evaluate('printGeneralLedger()');
    assert.equal(app.evaluate('printCalls'), 1);
    assert.equal(app.evaluate('classes.has("general-ledger-printing")'), true);
    assert.match(app.evaluate('[...children].find(node=>node.id==="generalLedgerPrintRoot").innerHTML'), /Bakiye 750,00/);
    app.evaluate('listeners.get("beforeprint")();[...timers.values()].forEach(fn=>fn())');
    assert.equal(app.nodes.get('generalLedgerPrint').disabled, true);
    app.evaluate('listeners.get("afterprint")()');
    assert.equal(app.evaluate('children.size'), 0);
    assert.equal(app.nodes.get('generalLedgerPrint').disabled, false);
    await app.evaluate('printGeneralLedger()');
    app.evaluate('[...timers.values()].forEach(fn=>fn())');
    assert.match(app.nodes.get('generalLedgerMessage').textContent, /penceresi açılmadı/);
    assert.equal(app.evaluate('children.size'), 0);
    app.evaluate('DB.vouchers = []');
    await app.evaluate('printGeneralLedger()');
    assert.match(app.nodes.get('generalLedgerMessage').textContent, /kaydı yok/);
    assert.equal(app.evaluate('printCalls'), 2);
    assert.equal(app.storage.size, 0);
  });
}
