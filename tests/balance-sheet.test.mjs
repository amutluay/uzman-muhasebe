import test from 'node:test';
import assert from 'node:assert/strict';
import {runtime} from './support.mjs';

function viewNodes(app){
  for (const mode of ['summary','accounts','groups']) app.nodes.set('balance-show-'+mode,{checked:false});
  app.nodes.set('balanceSheetMessage',{textContent:''});
  app.nodes.set('balanceSheetContent',{innerHTML:''});
  app.nodes.set('balanceSheetPrint',{disabled:false});
}

for (const variant of ['split','single']){
  test(`${variant}: bilanço mevcut hesapları toplar, dönem sonucunu görünümde ekler ve kayıtları korur`, () => {
    const app=runtime(variant);
    const before=app.json('DB.vouchers');
    const originalReport=app.evaluate('makeBalanceSheetReportHTML()');
    assert.deepEqual(app.json('(()=>{const r=getBalanceSheetData();return [r.assetTotal,r.liabilityTotal,r.periodResult,r.difference]})()'),[735000,760000,300000,-25000]);
    assert.equal(app.evaluate('makeBalanceSheetReportHTML()'),originalReport);
    assert.deepEqual(app.json('DB.vouchers'),before);
    assert.equal(app.storage.size,0);
  });

  test(`${variant}: çok seviyeli alt hesaplar ana hesapta bir kez toplanır`, () => {
    const app=runtime(variant);
    app.evaluate("DB.vouchers.push({date:'2026-02-01',no:'7',lines:[{account:'153.02.01',debit:8},{account:'320',credit:8}]})");
    assert.deepEqual(app.json("getBalanceSheetData().assets.filter(r=>r.code.startsWith('153'))"),[{code:'153',name:'TİCARİ MALLAR',value:300800}]);
    assert.equal(app.evaluate("balanceSheetClasses(getBalanceSheetData())[0].groups.find(g=>g.code==='15').total"),300800);
  });

  test(`${variant}: üç görünümde sınıf, grup ve hesap toplamları aynı kalır`, () => {
    const app=runtime(variant);
    assert.deepEqual(app.json('balanceSheetClasses(getBalanceSheetData()).map(c=>[c.code,c.total])'),[['1',735000],['2',0],['3',360000],['4',0],['5',400000]]);
    const html={};
    for(const mode of ['default','summary','accounts','groups']){
      html[mode]=app.evaluate(`balanceSheetContentHTML(getBalanceSheetData(),'${mode}')`);
      assert.match(html[mode],/AKTİF TOPLAMI<\/th><td class="balance-sheet-number">7\.350,00/);
      assert.match(html[mode],/PASİF TOPLAMI<\/th><td class="balance-sheet-number">7\.600,00/);
    }
    assert.doesNotMatch(html.default,/class="balance-sheet-class"/);
    assert.doesNotMatch(html.summary,/data-balance-account|class="balance-sheet-group"/);
    assert.equal((html.summary.match(/class="balance-sheet-class"/g)||[]).length,5);
    assert.match(html.accounts,/data-balance-account="153"/);
    assert.doesNotMatch(html.accounts,/class="balance-sheet-group"/);
    assert.match(html.groups,/15 STOKLAR/);
    assert.match(html.groups,/data-balance-account="153"/);
    assert.equal((html.groups.match(/class="balance-sheet-class"/g)||[]).length,3);
  });

  test(`${variant}: görünüm kutuları birbirini dışlar ve kaldırıldığında düz hesaba döner`, () => {
    const app=runtime(variant);viewNodes(app);
    assert.equal(app.evaluate('balanceSheetView()'),'default');
    app.evaluate("setBalanceSheetView('summary')");
    assert.equal(app.nodes.get('balance-show-summary').checked,true);
    app.evaluate("setBalanceSheetView('accounts')");
    assert.equal(app.nodes.get('balance-show-summary').checked,false);
    assert.equal(app.nodes.get('balance-show-accounts').checked,true);
    app.evaluate("setBalanceSheetView('groups')");
    assert.equal(app.nodes.get('balance-show-accounts').checked,false);
    assert.equal(app.nodes.get('balance-show-groups').checked,true);
    app.evaluate('setBalanceSheetView()');
    assert.equal(app.evaluate('balanceSheetView()'),'default');
    assert.match(app.nodes.get('balanceSheetContent').innerHTML,/Aktif <span>Varlıklar/);
  });

  test(`${variant}: boş bilanço ve pozitif/negatif dönem sonucu doğru gösterilir`, () => {
    const app=runtime(variant,false);
    assert.match(app.evaluate('balanceSheetContentHTML(getBalanceSheetData())'),/Henüz kayıt yok/);
    for(const profit of [true,false]){
      app.evaluate(`DB.vouchers=[{date:'2026-01-01',no:'1',lines:${profit ? "[{account:'100',debit:100},{account:'600',credit:100}]" : "[{account:'632',debit:100},{account:'100',credit:100}]"}}]`);
      assert.deepEqual(app.json('(()=>{const r=getBalanceSheetData();return [r.periodResult,r.difference]})()'),[profit?10000:-10000,0]);
      const html=app.evaluate("balanceSheetContentHTML(getBalanceSheetData(),'accounts')");
      assert.match(html,/Hesaplanan dönem kârı \/ zararı/);
      assert.doesNotMatch(html,/data-balance-account="59"|Bilanço dengelenmiyor/);
      if(!profit) assert.match(html,/-100,00/);
    }
  });

  test(`${variant}: bilanço tarih filtresini değiştirmez ve aktarılmamış bakiyeyi uyarır`, () => {
    const app=runtime(variant);
    app.nodes.get('mzFrom').value='2026-12-01';
    app.nodes.get('mzTo').value='2026-12-31';
    assert.match(app.evaluate("balanceSheetContentHTML(getBalanceSheetData(),'groups')"),/Fark: 250,00 TL/);
    assert.equal(app.nodes.get('mzFrom').value,'2026-12-01');
    assert.equal(app.nodes.get('mzTo').value,'2026-12-31');
  });

  test(`${variant}: bilançodan ekstre alt hesapları ve tüm tarihleri kapsar`, () => {
    const app=runtime(variant);
    app.nodes.get('mzFrom').value='2026-12-01';
    assert.doesNotMatch(app.evaluate("makeLedgerReportHTML('153')"),/Örnek işlem/);
    const html=app.evaluate("makeLedgerReportHTML('153',{includeChildren:true})");
    assert.match(html,/1\.000,00/);assert.match(html,/2\.000,00/);
    app.evaluate("let opened='';openReportInNewTab=(title,html)=>{opened=title+html};openBalanceSheetAccount('153')");
    assert.match(app.evaluate('opened'),/Hesap Ekstresi/);
    assert.match(app.evaluate('opened'),/3\.000,00/);
    app.evaluate("opened='';openBalanceSheetAccount('59')");
    assert.equal(app.evaluate('opened'),'');
    assert.equal(app.nodes.get('mzFrom').value,'2026-12-01');
  });

  test(`${variant}: bilanço HTML güvenliği ve seçilen görünümün baskıya taşınması`, () => {
    const app=runtime(variant);
    app.evaluate("const report=getBalanceSheetData();report.assets[0].name='<img src=x onerror=alert(1)>'");
    for(const mode of ['summary','accounts','groups','default']){
      const html=app.evaluate(`buildBalanceSheetPrintHTML(report,'${mode}')`);
      assert.doesNotMatch(html,/<img|data-balance-account|tabindex|<button/);
      if(mode!=='summary') assert.match(html,/&lt;img/);
    }
    assert.match(app.evaluate("buildBalanceSheetPrintHTML(report,'groups')"),/Sınıflar, Gruplar ve Hesaplar/);
    assert.match(app.evaluate("buildBalanceSheetPrintHTML(report,'accounts')"),/Sınıflar ve Hesaplar/);
  });

  test(`${variant}: bilanço baskı kapanışı, hata, engellenme ve boş veri`, async () => {
    const app=runtime(variant);viewNodes(app);
    app.nodes.get('balance-show-summary').checked=true;
    app.evaluate(`const children=new Set(),classes=new Set(),listeners=new Map(),timers=new Map();let id=0,prints=0,printError=false;
      document.createElement=()=>({remove(){children.delete(this)}});
      document.body={appendChild:el=>children.add(el),classList:classes};classes.remove=name=>classes.delete(name);
      document.head={appendChild:el=>children.add(el)};requestAnimationFrame=fn=>fn();
      window.addEventListener=(name,fn)=>listeners.set(name,fn);window.removeEventListener=name=>listeners.delete(name);
      setTimeout=fn=>{timers.set(++id,fn);return id};clearTimeout=id=>timers.delete(id);
      window.print=()=>{prints++;if(printError)throw new Error('Baskı hatası')};`);
    await app.evaluate('printBalanceSheet()');
    assert.equal(app.nodes.get('balanceSheetPrint').disabled,true);
    assert.match(app.evaluate("[...children].find(el=>el.id==='balanceSheetPrintRoot').innerHTML"),/Hesap Sınıfları/);
    app.evaluate("listeners.get('beforeprint')();[...timers.values()].forEach(fn=>fn())");
    assert.equal(app.evaluate("classes.has('balance-sheet-printing')"),true);
    app.evaluate("listeners.get('afterprint')()");
    assert.equal(app.evaluate('children.size'),0);assert.equal(app.evaluate('JOURNAL_PRINTING'),false);
    await app.evaluate('printBalanceSheet()');
    app.evaluate('[...timers.values()].forEach(fn=>fn())');
    assert.match(app.nodes.get('balanceSheetMessage').textContent,/penceresi açılmadı/);
    app.evaluate('printError=true');await app.evaluate('printBalanceSheet()');
    assert.equal(app.nodes.get('balanceSheetMessage').textContent,'Baskı hatası');
    assert.equal(app.evaluate('children.size'),0);
    app.evaluate('DB.vouchers=[]');await app.evaluate('printBalanceSheet()');
    assert.match(app.nodes.get('balanceSheetMessage').textContent,/kaydı yok/);
    assert.equal(app.evaluate('prints'),3);assert.equal(app.storage.size,0);
  });
}
