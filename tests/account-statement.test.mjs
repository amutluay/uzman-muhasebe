import test from 'node:test';
import assert from 'node:assert/strict';
import {runtime} from './support.mjs';
import {statementNodes} from './statement-support.mjs';

for(const variant of ['split','single']){
  test(`${variant}: ekstre miktarı ve işleyen miktar bakiyesi tarih sırasında yönlere göre hesaplanır`,()=>{
    const app=runtime(variant);
    app.evaluate(`SUBACCOUNTS.push({code:'153.01.01',name:'İç stok'});
      DB.vouchers=[
        {date:'2026-01-03',no:'3',lines:[{account:'153.01',credit:40,quantity:4},{account:'600.01',debit:20,quantity:2}]},
        {date:'2026-01-01',no:'1',lines:[{account:'153.01',debit:100,quantity:10},{account:'600.01',credit:100,quantity:8}]},
        {date:'2026-01-02',no:'2',lines:[{account:'153.01.01',debit:50,quantity:5}]},
        {date:'2026-01-04',no:'4',lines:[{account:'153.01',credit:150,quantity:15}]},
        {date:'2026-01-05',no:'5',lines:[{account:'153.01',debit:5},{account:'1530',debit:999,quantity:999}]}
      ]`);
    const before=app.json('DB.vouchers'),report=app.json("getAccountStatement('153')");
    assert.deepEqual(report.entries.map(row=>[row.no,row.quantity,row.quantityBalance]),[
      ['1',10,10],['2',5,15],['3',4,11],['4',15,-4],['5',0,-4]
    ]);
    assert.equal(report.quantityTotal,34);assert.equal(report.quantityBalance,-4);
    assert.equal(app.evaluate("getAccountStatement('600').quantityTotal"),10);
    assert.equal(app.evaluate("getAccountStatement('600').quantityBalance"),6);
    assert.deepEqual(app.json("(()=>{const r=getAccountStatement('153',{from:'2026-01-02',to:'2026-01-03'});return [r.quantityTotal,r.quantityBalance]})()"),[9,1]);
    assert.equal(app.evaluate("getAccountStatement('153.01.01').quantityBalance"),5);
    assert.deepEqual(app.json('DB.vouchers'),before);assert.equal(app.storage.size,0);
  });

  test(`${variant}: ekstre miktar sütunları varsayılan gizli, baskı ve boş aralık sütunları uyumlu`,()=>{
    const app=runtime(variant);
    const hidden=app.evaluate("accountStatementHTML(getAccountStatement('153'))");
    assert.doesNotMatch(hidden,/Miktar|statement-with-quantity/);assert.match(hidden,/colspan="7"/);
    const shown=app.evaluate("accountStatementHTML(getAccountStatement('153'),{quantities:true})");
    assert.match(shown,/Miktar<\/th><th[^>]*>Miktar Bakiye<\/th>/);assert.match(shown,/colspan="9"/);
    assert.match(shown,/>10,00<\/td><td[^>]*>20,00<\/td>/);
    const print=app.evaluate("buildAccountStatementPrintHTML(getAccountStatement('153'),{quantities:true})");
    assert.match(print,/Miktar Bakiye/);assert.doesNotMatch(print,/data-statement-voucher|tabindex/);
    assert.doesNotMatch(app.evaluate("buildAccountStatementPrintHTML(getAccountStatement('153'))"),/Miktar/);
    const empty=app.evaluate("accountStatementHTML(getAccountStatement('153',{from:'2026-02-01'}),{quantities:true})");
    assert.match(empty,/colspan="9" class="muted"/);
    assert.match(empty,/>0,00<\/td><td[^>]*>0,00<\/td><\/tr><\/tfoot>/);
  });

  test(`${variant}: miktar kutucuğu hesap ve tarih değişiminde ve rapordan geçişte korunur`,()=>{
    const app=runtime(variant);statementNodes(app);const before=app.json('DB.vouchers');
    app.evaluate("activateWorkspaceTab=()=>renderAccountStatementPanel();openAccountStatement('153');initAccountStatementPanel()");
    assert.doesNotMatch(app.nodes.get('accountStatementContent').innerHTML,/Miktar Bakiye/);
    const checkbox=app.nodes.get('statementShowDetails');checkbox.checked=true;
    checkbox.listeners.get('change')();
    assert.match(app.nodes.get('accountStatementContent').innerHTML,/Miktar Bakiye/);
    app.nodes.get('statementAccount').listeners.get('change')({target:{value:'600'}});
    app.nodes.get('statementFrom').listeners.get('change')({target:{value:'2026-01-04'}});
    app.evaluate("openBalanceSheetAccount('153')");
    assert.equal(checkbox.checked,true);assert.match(app.nodes.get('accountStatementContent').innerHTML,/Miktar Bakiye/);
    checkbox.checked=false;checkbox.listeners.get('change')();
    assert.doesNotMatch(app.nodes.get('accountStatementContent').innerHTML,/Miktar Bakiye/);
    assert.deepEqual(app.json('DB.vouchers'),before);assert.equal(app.storage.size,0);
  });

  test(`${variant}: ekstre sırası, kuruş toplamı, işleyen bakiye ve açıklama`,()=>{
    const app=runtime(variant);
    app.evaluate(`DB.vouchers=[
      {date:'2026-02-01',no:'1',lines:[{account:'100',debit:1}]},
      {date:'2026-01-01',no:'10',desc:'Fiş açıklaması',lines:[{account:'100',credit:123.45,desc:'  '}]},
      {date:'2026-01-01',no:'2',desc:'Genel',lines:[{account:'100',debit:123.45,desc:'Satır açıklaması'},{account:'100',debit:0}]},
      {date:'2026-01-02',no:'3',lines:[{account:'100',credit:1.10}]}
    ]`);
    const before=app.json('DB.vouchers'),report=app.json("getAccountStatement('100')");
    assert.deepEqual(report.entries.map(r=>[r.no,r.debit,r.credit,r.balance,r.side,r.description]),[
      ['2',12345,0,12345,'B','Satır açıklaması'],['10',0,12345,0,'—','Fiş açıklaması'],
      ['3',0,110,-110,'A',''],['1',100,0,-10,'A','']
    ]);
    assert.equal(report.debitTotal,12445);assert.equal(report.creditTotal,12455);assert.equal(report.balance,-10);
    assert.deepEqual(app.json('DB.vouchers'),before);assert.equal(app.storage.size,0);
  });

  test(`${variant}: hareketli hesap seçimi, ana/ara hesap kapsamı ve kod sınırı`,()=>{
    const app=runtime(variant);
    app.evaluate(`SUBACCOUNTS.push({code:'153.02',name:'Hareketsiz'},{code:'153.01.01',name:'İç hesap'});
      DB.vouchers.push({date:'2026-01-07',no:'7',lines:[{account:'153.01.01',debit:2},{account:'1530',debit:999},{account:'153',credit:1}]})`);
    const codes=app.json('getStatementAccounts().map(a=>a.code)');
    for(const code of ['153','153.01','153.01.01','1530'])assert.ok(codes.includes(code));
    assert.ok(!codes.includes('153.02'));assert.ok(!codes.includes('101'));
    assert.equal(app.evaluate("getAccountStatement('153').debitTotal"),300200);
    assert.equal(app.evaluate("getAccountStatement('153').creditTotal"),100);
    assert.equal(app.evaluate("getAccountStatement('153.01').debitTotal"),300200);
    assert.equal(app.evaluate("getAccountStatement('153.01.01').debitTotal"),200);
    assert.equal(app.evaluate("getAccountStatement('1530').debitTotal"),99900);
  });

  test(`${variant}: ekstre tarih sınırları, geçersiz aralık ve boş kayıt`,()=>{
    const app=runtime(variant);
    assert.equal(app.evaluate("getAccountStatement('153',{from:'2026-01-03',to:'2026-01-03'}).debitTotal"),200000);
    assert.equal(app.evaluate("getAccountStatement('153',{to:'2026-01-02'}).debitTotal"),100000);
    assert.equal(app.evaluate("getAccountStatement('153',{from:'2026-02-01'}).entries.length"),0);
    for(const range of ["{from:'2026-02-01',to:'2026-01-01'}","{from:'2026-02-30'}","{to:'geçersiz'}"])
      assert.throws(()=>app.evaluate(`getAccountStatement('153',${range})`),/tarih/i);
    statementNodes(app);app.evaluate('DB.vouchers=[];renderAccountStatementPanel()');
    assert.equal(app.nodes.get('statementAccount').disabled,true);
    assert.equal(app.nodes.get('accountStatementPrint').disabled,true);
    assert.match(app.nodes.get('accountStatementContent').innerHTML,/Henüz kayıt yok/);
  });

  test(`${variant}: rapor bağlantıları ekstre sekmesine geçer, fiş taslağı ve kayıtlar korunur`,()=>{
    const app=runtime(variant);statementNodes(app);const before=app.json('DB.vouchers');
    app.evaluate(`let selectedTab='';activateWorkspaceTab=id=>{selectedTab=id;renderAccountStatementPanel()};
      window.open=()=>{throw Error('Yeni pencere açılmamalı')};FORM_DIRTY=true;READONLY_MODE=false;
      ACCOUNT_STATEMENT_STATE.from='2026-12-01';ACCOUNT_STATEMENT_STATE.to='2026-12-31'`);
    app.evaluate("openBalanceSheetAccount('153')");
    assert.equal(app.evaluate('selectedTab'),'tab-account-statement');
    assert.deepEqual(app.json('ACCOUNT_STATEMENT_STATE'),{code:'153',from:'',to:''});
    assert.match(app.nodes.get('accountStatementContent').innerHTML,/3\.000,00/);
    app.evaluate("openIncomeStatementAccount('600')");
    assert.equal(app.evaluate('ACCOUNT_STATEMENT_STATE.code'),'600');
    assert.match(app.nodes.get('accountStatementContent').innerHTML,/3\.000,00/);
    assert.equal(app.evaluate("openAccountStatement('999.99')"),false);
    assert.equal(app.evaluate('FORM_DIRTY'),true);assert.equal(app.evaluate('READONLY_MODE'),false);
    assert.deepEqual(app.json('DB.vouchers'),before);assert.equal(app.storage.size,0);
    assert.equal(app.evaluate('typeof makeLedgerReportHTML'),'undefined');
  });

  test(`${variant}: ekstre satırından çift tık/klavye, fişe geçiş ve taslak iptali`,()=>{
    const app=runtime(variant);statementNodes(app);
    app.nodes.set('v_msg',{textContent:'',classList:{remove(){}}});
    app.evaluate(`let loaded='',selectedTab='';loadVoucherByKey=key=>{loaded=key;READONLY_MODE=true;return true};
      activateWorkspaceTab=id=>{selectedTab=id};FORM_DIRTY=true;confirm=()=>false;initAccountStatementPanel();
      const row={dataset:{statementVoucher:'2026-01-02|2'}};
      const event={target:{closest:selector=>selector==='[data-statement-voucher]'?row:null},key:'Enter',preventDefault(){}};`);
    const events=app.nodes.get('accountStatementContent').listeners;
    events.get('dblclick')(app.evaluate('event'));
    assert.equal(app.evaluate('loaded'),'');assert.equal(app.evaluate('FORM_DIRTY'),true);
    app.evaluate('confirm=()=>true');events.get('keydown')(app.evaluate('event'));
    assert.equal(app.evaluate('loaded'),'2026-01-02|2');assert.equal(app.evaluate('selectedTab'),'tab-voucher');
    assert.equal(app.evaluate('READONLY_MODE'),true);
    app.evaluate("loaded='';row.dataset.statementVoucher='2026-01-02|999'");events.get('dblclick')(app.evaluate('event'));
    assert.equal(app.evaluate('loaded'),'');assert.equal(app.storage.size,0);
  });

  test(`${variant}: ekstre HTML güvenliği, baskı toplamları ve bağlantıların ayıklanması`,()=>{
    const app=runtime(variant);
    app.evaluate(`const report=getAccountStatement('100');report.name='<img src=x>';report.entries[0].description='<script>alert(1)</script>'`);
    const html=app.evaluate('accountStatementHTML(report)');
    assert.match(html,/&lt;img/);assert.match(html,/&lt;script/);assert.doesNotMatch(html,/<img|<script/);
    assert.match(html,/data-statement-voucher="2026-01-01\|1"/);
    const print=app.evaluate('buildAccountStatementPrintHTML(report)');
    assert.match(print,/750,00/);assert.match(print,/1\.000,00/);assert.match(print,/250,00/);
    assert.doesNotMatch(print,/data-statement-voucher|tabindex|<button/);
  });

  test(`${variant}: ekstre yazdırma kilidi, kapanışı, engellenme ve hata temizliği`,async()=>{
    const app=runtime(variant);statementNodes(app);
    app.nodes.get('statementShowDetails').checked=true;
    app.evaluate(`ACCOUNT_STATEMENT_STATE.code='100';
      const children=new Set(),classes=new Set(),listeners=new Map(),timers=new Map();let timerId=0,prints=0,printError=false;
      setTimeout=fn=>{timers.set(++timerId,fn);return timerId};clearTimeout=id=>timers.delete(id);
      document.createElement=()=>({remove(){children.delete(this)}});
      document.body={appendChild:el=>children.add(el),classList:classes};classes.remove=token=>classes.delete(token);
      document.head={appendChild:el=>children.add(el)};requestAnimationFrame=fn=>fn();
      window.addEventListener=(name,fn)=>listeners.set(name,fn);window.removeEventListener=name=>listeners.delete(name);
      window.print=()=>{prints++;if(printError)throw Error('Baskı hatası')};`);
    await app.evaluate('printAccountStatement()');
    assert.equal(app.evaluate('prints'),1);assert.equal(app.evaluate('JOURNAL_PRINTING'),true);
    assert.match(app.evaluate("[...children].find(el=>el.id==='accountStatementPrintRoot').innerHTML"),/750,00/);
    assert.match(app.evaluate("[...children].find(el=>el.id==='accountStatementPrintRoot').innerHTML"),/Miktar Bakiye/);
    await app.evaluate('printAccountStatement()');assert.equal(app.evaluate('prints'),1);
    app.evaluate("listeners.get('beforeprint')();[...timers.values()].forEach(fn=>fn())");
    assert.equal(app.evaluate('children.size'),2);
    app.evaluate("listeners.get('afterprint')()");
    assert.equal(app.evaluate('children.size'),0);assert.equal(app.evaluate('JOURNAL_PRINTING'),false);
    await app.evaluate('printAccountStatement()');app.evaluate('[...timers.values()].forEach(fn=>fn())');
    assert.match(app.nodes.get('accountStatementMessage').textContent,/penceresi açılmadı/);
    app.evaluate('printError=true');await app.evaluate('printAccountStatement()');
    assert.equal(app.nodes.get('accountStatementMessage').textContent,'Baskı hatası');
    assert.equal(app.evaluate('children.size'),0);assert.equal(app.evaluate('classes.size'),0);
    app.evaluate('DB.vouchers=[]');await app.evaluate('printAccountStatement()');
    assert.match(app.nodes.get('accountStatementMessage').textContent,/hareketi yok/);
    assert.equal(app.evaluate('prints'),3);assert.equal(app.storage.size,0);
  });
}
