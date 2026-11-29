import test from 'node:test';
import assert from 'node:assert/strict';
import {runtime} from './support.mjs';

for(const variant of ['split','single']){
  test(`${variant}: gelir tablosu alt hesapları tek kez toplar ve mevcut raporu/kayıtları korur`,()=>{
    const app=runtime(variant);
    const vouchers=app.json('DB.vouchers');
    const legacy=app.evaluate('makeIncomeReportHTML()');
    assert.deepEqual(app.json('getIncomeStatementData().rows.map(r=>[r.code,r.debit,r.credit,r.effect])'),[['600',0,300000,300000]]);
    assert.deepEqual(app.json('getIncomeStatementData().stages.map(s=>s.total)'),[300000,300000,300000,300000,300000]);
    assert.equal(app.evaluate('makeIncomeReportHTML()'),legacy);
    assert.deepEqual(app.json('DB.vouchers'),vouchers);assert.equal(app.storage.size,0);
  });

  test(`${variant}: beş kademe satış iadesi, maliyet, gider, diğer gelir ve vergi ile hesaplanır`,()=>{
    const app=runtime(variant,false);
    app.evaluate(`DB.vouchers=[{date:'2026-01-01',no:'1',lines:[
      {account:'600.01',credit:1000},{account:'600.02.01',credit:100},{account:'610',debit:100},
      {account:'621',debit:400},{account:'632',debit:150},{account:'642',credit:20},
      {account:'660',debit:30},{account:'679',credit:5},{account:'689',debit:10},{account:'691',debit:50},
      {account:'770',debit:500},{account:'900',credit:500}]}]`);
    assert.deepEqual(app.json('getIncomeStatementData().stages.map(s=>s.total)'),[100000,60000,45000,43500,38500]);
    assert.equal(app.evaluate('getIncomeStatementData().showNetSales'),true);
    const html=app.evaluate('incomeStatementContentHTML(getIncomeStatementData())');
    assert.match(html,/NET SATIŞLAR/);assert.match(html,/-100,00/);assert.match(html,/385,00/);
    assert.doesNotMatch(html,/data-income-account="770"|data-income-account="900"|600\.01/);
    assert.equal(app.evaluate('getIncomeStatementData().rows.length'),9);
  });

  test(`${variant}: referanstaki 6xx önekleri, sıfır netli hareketler ve negatif sonuç`,()=>{
    const app=runtime(variant,false);
    app.evaluate(`DB.vouchers=[{lines:[{account:'601',debit:0.1,credit:0.1},{account:'648',credit:0.2},{account:'668',debit:0.3},{account:'690',debit:0.1},{account:'692',credit:0.05},{account:'6wrong',credit:500}]}]`);
    assert.equal(app.evaluate('getIncomeStatementData().result'),-15);
    assert.deepEqual(app.json('getIncomeStatementData().rows.map(r=>r.code)'),['601','648','668','690','692']);
    assert.match(app.evaluate('incomeStatementContentHTML(getIncomeStatementData())'),/-0,15/);
    assert.doesNotMatch(app.evaluate('incomeStatementContentHTML(getIncomeStatementData())'),/NET SATIŞLAR/);
  });

  test(`${variant}: net satış ara toplamı referans koşuluyla gösterilir; boş ve yalnız 7xx kayıt`,()=>{
    const app=runtime(variant,false);
    assert.match(app.evaluate('incomeStatementContentHTML(getIncomeStatementData())'),/Gelir tablosuna ait hareket yok/);
    app.evaluate("DB.vouchers=[{lines:[{account:'770',debit:100}]}]");
    assert.equal(app.evaluate('getIncomeStatementData().rows.length'),0);
    app.evaluate("DB.vouchers=[{lines:[{account:'600',credit:100}]}]");
    assert.equal(app.evaluate('getIncomeStatementData().showNetSales'),false);
    app.evaluate("DB.vouchers[0].lines.push({account:'601',credit:10})");
    assert.equal(app.evaluate('getIncomeStatementData().showNetSales'),true);
  });

  test(`${variant}: tüm tarihler kullanılır ve ekstre ana/alt hesapları kapsar`,()=>{
    const app=runtime(variant);
    app.nodes.get('mzFrom').value='2026-12-01';app.nodes.get('mzTo').value='2026-12-31';
    assert.equal(app.evaluate('getIncomeStatementData().result'),300000);
    assert.equal(app.evaluate("getAccountStatement('600').creditTotal"),300000);
    app.evaluate("let opened='';openAccountStatement=code=>{opened=code};openIncomeStatementAccount('600')");
    assert.equal(app.evaluate('opened'),'600');
    app.evaluate("opened='';openIncomeStatementAccount('770')");assert.equal(app.evaluate('opened'),'');
    assert.equal(app.nodes.get('mzFrom').value,'2026-12-01');assert.equal(app.nodes.get('mzTo').value,'2026-12-31');
  });

  test(`${variant}: hesap adları güvenli yazılır ve baskı aynı tutarları içerir`,()=>{
    const app=runtime(variant);
    app.evaluate(`const report=getIncomeStatementData();report.stages[0].rows[0].name='<img src=x onerror=alert(1)>'`);
    for (const showDetails of [false,true]){
      const html=app.evaluate(`buildIncomeStatementPrintHTML(report,{showDetails:${showDetails}})`);
      assert.match(html,/&lt;img/);assert.match(html,/3\.000,00/);
      assert.doesNotMatch(html,/<img|data-income-account|tabindex|<button/);
      assert.equal((html.match(/scope="col"/g)||[]).length,showDetails?4:2);
      assert.match(html,new RegExp(`colspan="${showDetails?3:1}"`));
    }
    app.nodes.set('incomeStatementMessage',{textContent:''});
    app.nodes.set('incomeStatementContent',{innerHTML:''});
    app.nodes.set('incomeStatementShowDetails',{checked:false});
    for (const checked of [false,true,false]){
      app.nodes.get('incomeStatementShowDetails').checked=checked;
      app.evaluate('renderIncomeStatementPanel()');
      const html=app.nodes.get('incomeStatementContent').innerHTML;
      assert.equal((html.match(/scope="col"/g)||[]).length,checked?4:2);
      assert.match(html,/3\.000,00/);
    }
    assert.match(app.evaluate('incomeStatementContentHTML(report)'),/data-income-account="600" tabindex="0"/);
  });

  test(`${variant}: baskı kilidi, kapanış, engellenme, hata ve boş veri temizlenir`,async()=>{
    const app=runtime(variant);
    app.nodes.set('incomeStatementMessage',{textContent:''});app.nodes.set('incomeStatementPrint',{disabled:false});
    app.nodes.set('incomeStatementShowDetails',{checked:true});
    app.evaluate(`const children=new Set(),classes=new Set(),listeners=new Map(),timers=new Map();let id=0,prints=0,printError=false;
      document.createElement=()=>({remove(){children.delete(this)}});
      document.body={appendChild:el=>children.add(el),classList:classes};classes.remove=name=>classes.delete(name);
      document.head={appendChild:el=>children.add(el)};requestAnimationFrame=fn=>fn();
      window.addEventListener=(name,fn)=>listeners.set(name,fn);window.removeEventListener=name=>listeners.delete(name);
      setTimeout=fn=>{timers.set(++id,fn);return id};clearTimeout=id=>timers.delete(id);
      window.print=()=>{prints++;if(printError)throw new Error('Baskı hatası')};`);
    await app.evaluate('printIncomeStatement()');
    assert.equal(app.nodes.get('incomeStatementPrint').disabled,true);
    assert.match(app.evaluate("[...children].find(el=>el.id==='incomeStatementPrintRoot').innerHTML"),/3\.000,00/);
    assert.match(app.evaluate("[...children].find(el=>el.id==='incomeStatementPrintRoot').innerHTML"),/>Borç<\/th>/);
    await app.evaluate('printIncomeStatement()');assert.equal(app.evaluate('prints'),1);
    app.evaluate("listeners.get('beforeprint')();[...timers.values()].forEach(fn=>fn())");
    assert.equal(app.evaluate("classes.has('income-statement-printing')"),true);
    app.evaluate("listeners.get('afterprint')()");
    assert.equal(app.evaluate('children.size'),0);assert.equal(app.evaluate('JOURNAL_PRINTING'),false);
    app.nodes.get('incomeStatementShowDetails').checked=false;
    await app.evaluate('printIncomeStatement()');
    assert.doesNotMatch(app.evaluate("[...children].find(el=>el.id==='incomeStatementPrintRoot').innerHTML"),/>Borç<\/th>/);
    app.evaluate('[...timers.values()].forEach(fn=>fn())');
    assert.match(app.nodes.get('incomeStatementMessage').textContent,/penceresi açılmadı/);
    app.evaluate('printError=true');await app.evaluate('printIncomeStatement()');
    assert.equal(app.nodes.get('incomeStatementMessage').textContent,'Baskı hatası');assert.equal(app.evaluate('children.size'),0);
    app.evaluate('DB.vouchers=[]');await app.evaluate('printIncomeStatement()');
    assert.match(app.nodes.get('incomeStatementMessage').textContent,/hareketi yok/);
    assert.equal(app.evaluate('prints'),3);assert.equal(app.storage.size,0);
  });
}
