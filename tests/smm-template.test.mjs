import test from 'node:test';
import assert from 'node:assert/strict';
import {runtime} from './support.mjs';
const selection={stockCode:'153.01',salesCode:'600.01',costAccount:'621',inventory:'periodic',method:'AOM'};
const movements=[['153.01',10,100,'debit'],['600.01',5,500,'credit'],['153.01',10,200,'debit'],['600.01',7,700,'credit']].map(([account,quantity,amount,side],i)=>({date:`2026-01-0${i+1}`,no:String(i+1),lines:[{account,quantity,[side]:amount}]}));
function setup(variant){const app=runtime(variant);app.evaluate(`DB.vouchers=${JSON.stringify(movements)};const selection=${JSON.stringify(selection)}`);return app;}
function setupMain(variant){
  const app=setup(variant);
  app.evaluate("SUBACCOUNTS=[];DB.vouchers.forEach(v=>v.lines.forEach(l=>l.account=l.account.split('.')[0]));selection.stockCode='153';selection.salesCode='600'");
  return app;
}
function mockForm(app){
  app.nodes.set('tplSelect',{value:'smm'});app.nodes.set('v_desc',{value:'Korunacak taslak'});
  app.evaluate(`READONLY_MODE=false;const tbody={innerHTML:'Mevcut satırlar'};const applied=[];let formState='ilk',dirty=0,recalcs=0;
    document.querySelector=selector=>selector==='#voucherTable tbody'?tbody:null;
    smmTemplateVoucherState=()=>formState;addVoucherRow=line=>applied.push(line);mirrorVoucherDescToLineDescriptions=()=>{};
    markDirty=()=>dirty++;recalcVoucherTotals=()=>recalcs++;`);
}
for(const variant of ['split','single']){
  test(`${variant}: ana hesaplı SMM şablonu 62 ana hesaplarını seçer ve borcu seçilen hesaba hazırlar`,()=>{
    const app=setupMain(variant),before=app.json('DB.vouchers');
    assert.deepEqual(app.json('collectSmmStockAccounts()'),['153']);
    assert.deepEqual(app.json("smmTemplateSalesAccounts('153').map(a=>a.code)"),['600']);
    assert.deepEqual(app.json("smmTemplateExpenseAccounts('153').map(a=>a.code)"),['620','621','622','623']);
    assert.equal(app.evaluate("smmTemplateDefaultExpense('153')"),'621');
    for(const code of ['620','621','622','623']){
      const draft=app.json(`buildSmmTemplateDraft({...selection,costAccount:'${code}'})`);
      assert.deepEqual(draft.lines.map(l=>[l.account,l.debit||0,l.credit||0,l.quantity||0]),[[code,180,0,0],['153',0,180,12]]);
      assert.equal(app.evaluate(`canPostToAccount('${code}').ok`),true);
    }
    assert.deepEqual(app.json('DB.vouchers'),before);assert.equal(app.storage.size,0);
  });
  test(`${variant}: ana hesaplı SMM tanımlı ama kullanılmamış alt hesaplardan etkilenmez`,()=>{
    const app=setupMain(variant);
    app.evaluate("SUBACCOUNTS.push({code:'153.01',name:'Kullanılmayan stok'},{code:'621.01',name:'Kullanılmayan maliyet'})");
    assert.ok(app.json("smmTemplateExpenseAccounts('153').map(a=>a.code)").includes('621'));
    assert.equal(app.evaluate('buildSmmTemplateDraft(selection).amount'),180);
    app.evaluate("DB.vouchers.push({date:'2026-01-05',no:'5',lines:[{account:'621.01',debit:1}]})");
    assert.ok(!app.json("smmTemplateExpenseAccounts('153').map(a=>a.code)").includes('621'));
    assert.throws(()=>app.evaluate('buildSmmTemplateDraft(selection)'),/alt hesaplarda kayıt var/);
  });
  test(`${variant}: ana hesaplı SMM uygun maliyet hesabı kalmayınca aktarımı engeller`,()=>{
    const app=setupMain(variant);
    app.evaluate("SUBACCOUNTS.push({code:'621.01',name:'Maliyet'});DB.vouchers.push({date:'2026-01-05',no:'5',lines:[{account:'621.01',debit:1}]})");
    assert.equal(app.evaluate("smmTemplateDefaultExpense('153')"),'620');
    app.evaluate("for(const code of ['620','622','623']){SUBACCOUNTS.push({code:code+'.01',name:'Maliyet'});DB.vouchers.push({date:'2026-01-06',no:code,lines:[{account:code+'.01',debit:1}]})}");
    assert.deepEqual(app.json("smmTemplateExpenseAccounts('153')"),[]);
    assert.equal(app.evaluate("smmTemplateDefaultExpense('153')"),'');
    assert.throws(()=>app.evaluate("buildSmmTemplateDraft({...selection,costAccount:''})"),/ana maliyet hesabı/);
  });
  test(`${variant}: SMM ana/alt hesap seçenekleri ayrılır, geçersiz maliyetler reddedilir`,()=>{
    const app=setupMain(variant);
    app.evaluate("SUBACCOUNTS.push({code:'621.01',name:'Maliyet'})");
    for(const code of ['62','629','621.01','600','100'])assert.throws(()=>app.evaluate(`buildSmmTemplateDraft({...selection,costAccount:'${code}'})`),/maliyet hesabı/);
    const sub=setup(variant);
    assert.deepEqual(sub.json("smmTemplateExpenseAccounts('153.01').map(a=>a.code)"),['621']);
    assert.throws(()=>sub.evaluate("buildSmmTemplateDraft({...selection,costAccount:'620'})"),/621 maliyet hesabı/);
  });
  test(`${variant}: ana hesaplı SMM seçilen 623 hesabını fiş formuna aktarır, kaydetmez`,async()=>{
    const app=setupMain(variant);mockForm(app);const before=app.json('DB.vouchers');
    app.evaluate("showSmmSelectionDialog=async()=>({...selection,costAccount:'623'})");
    await app.evaluate("applyTemplateByKey('smm')");
    assert.deepEqual(app.json('applied.map(l=>[l.account,l.debit||0,l.credit||0,l.quantity||0])'),[['623',180,0,0],['153',0,180,12]]);
    assert.equal(app.evaluate('recalcs'),1);assert.deepEqual(app.alerts,[]);
    assert.deepEqual(app.json('DB.vouchers'),before);assert.equal(app.storage.size,0);
  });
  test(`${variant}: SMM şablonu altı yöntemde stok kartıyla aynı maliyeti fişe hazırlar`,()=>{
    const app=setup(variant),before=app.json('DB.vouchers');
    for(const [inventory,method,cost] of [['perpetual','FIFO',140],['perpetual','LIFO',190],['perpetual','AOM',166.67],['periodic','FIFO',140],['periodic','LIFO',220],['periodic','AOM',180]]){
      const draft=app.json(`buildSmmTemplateDraft({...selection,inventory:'${inventory}',method:'${method}'})`);
      assert.equal(draft.amount,cost);assert.equal(draft.soldQty,12);
      assert.deepEqual(draft.lines.map(l=>[l.account,l.debit||0,l.credit||0,l.quantity||0]),[['621',cost,0,0],['153.01',0,cost,12]]);
      assert.equal(draft.report.saleCost,cost*100);
    }
    assert.deepEqual(app.json('DB.vouchers'),before);assert.equal(app.storage.size,0);
  });
  test(`${variant}: SMM şablonu varsayılanları ve SMM sayfasındaki seçimleri kullanır`,()=>{
    const app=setup(variant);assert.deepEqual(app.json('smmTemplateDefaults()'),{inventory:'periodic',method:'AOM',from:'',to:''});
    for(const [id,value] of [['smmInventory','perpetual'],['smmValuation','LIFO'],['smmFrom','2026-01-03'],['smmTo','2026-01-31']])app.nodes.set(id,{value});
    assert.deepEqual(app.json('smmTemplateDefaults()'),{inventory:'perpetual',method:'LIFO',from:'2026-01-03',to:'2026-01-31'});
    assert.equal(app.evaluate("buildSmmTemplateDraft({...selection,from:'2026-01-03',to:'2026-01-31'}).amount"),116.67);
  });
  test(`${variant}: SMM şablonunda yalnız miktarlı stok ve eşleşen satış hesapları gösterilir`,()=>{
    const app=setup(variant);app.evaluate("SUBACCOUNTS.push({code:'153.02',name:'Hareketsiz mal'},{code:'600.02',name:'Diğer satış'})");
    assert.deepEqual(app.json('collectSmmStockAccounts()'),['153.01']);
    assert.deepEqual(app.json("smmTemplateSalesAccounts('153.01').map(a=>[a.code,a.q,a.value])"),[['600.01',12000000,120000]]);
    assert.deepEqual(app.json("smmTemplateSalesAccounts('153.02')"),[]);
  });
  test(`${variant}: SMM şablonunda çok seviyeli yardımcı kod ve geçerli maliyet hesabı korunur`,()=>{
    const app=setup(variant);app.evaluate("SUBACCOUNTS.push({code:'153.01.02',name:'Mal'},{code:'600.01.02',name:'Satış'},{code:'621.01.02',name:'Maliyet'});DB.vouchers.forEach(v=>v.lines.forEach(l=>l.account+='.02'))");
    assert.equal(app.evaluate("smmTemplateDefaultExpense('153.01.02')"),'621.01.02');
    assert.deepEqual(app.json("smmTemplateSalesAccounts('153.01.02').map(a=>a.code)"),['600.01.02']);
    const draft=app.json("buildSmmTemplateDraft({...selection,stockCode:'153.01.02',salesCode:'600.01.02',costAccount:'621.01.02'})");
    assert.equal(draft.amount,180);assert.equal(draft.lines[1].account,'153.01.02');
  });
  test(`${variant}: SMM şablonu geçersiz/eksik maliyet hesabını ve güvenilmez kaydı fişe aktarmaz`,()=>{
    const app=setup(variant);
    assert.throws(()=>app.evaluate("buildSmmTemplateDraft({...selection,costAccount:'621.99'})"),/maliyet hesabı/);
    assert.throws(()=>app.evaluate("buildSmmTemplateDraft({...selection,costAccount:'100'})"),/maliyet hesabı/);
    app.evaluate('DB.vouchers[0].lines[0].quantity=0');assert.throws(()=>app.evaluate('buildSmmTemplateDraft(selection)'),/miktar|negatif/);
    assert.equal(app.storage.size,0);
  });
  test(`${variant}: SMM şablonu iptal edildiğinde satırları ve açıklamayı korur`,async()=>{
    const app=setup(variant);mockForm(app);app.evaluate('showSmmSelectionDialog=async()=>null');
    await app.evaluate("applyTemplateByKey('smm')");
    assert.equal(app.evaluate('tbody.innerHTML'),'Mevcut satırlar');assert.equal(app.nodes.get('v_desc').value,'Korunacak taslak');
    assert.equal(app.evaluate('applied.length'),0);assert.equal(app.evaluate('dirty'),0);assert.equal(app.nodes.get('tplSelect').value,'');assert.equal(app.storage.size,0);
  });
  test(`${variant}: SMM şablonu onaylandığında iki satır aktarır, kaydetmez`,async()=>{
    const app=setup(variant);mockForm(app);const before=app.json('DB.vouchers');
    app.evaluate('showSmmSelectionDialog=async()=>selection');await app.evaluate("applyTemplateByKey('smm')");
    assert.equal(app.evaluate('tbody.innerHTML'),'');assert.equal(app.evaluate('applied.length'),2);assert.equal(app.evaluate('applied[0].debit'),180);assert.equal(app.evaluate('applied[1].quantity'),12);
    assert.match(app.nodes.get('v_desc').value,/Aralıklı AOM/);assert.equal(app.evaluate('dirty'),1);assert.equal(app.evaluate('recalcs'),1);
    assert.deepEqual(app.json('DB.vouchers'),before);assert.equal(app.storage.size,0);
  });
  test(`${variant}: SMM şablonu pencere açıkken değişen fiş/kaynak veya kilitli ön izlemeyi ezmez`,async()=>{
    for(const action of ["formState='değişti'","DB.vouchers[0].lines[0].debit+=1",'READONLY_MODE=true']){
      const app=setup(variant);mockForm(app);app.evaluate(`showSmmSelectionDialog=async()=>{${action};return selection}`);
      await app.evaluate("applyTemplateByKey('smm')");assert.equal(app.evaluate('tbody.innerHTML'),'Mevcut satırlar');assert.equal(app.evaluate('applied.length'),0);assert.match(app.alerts[0],/değişti/);
    }
    const app=setup(variant);mockForm(app);app.evaluate("READONLY_MODE=true;showSmmSelectionDialog=async()=>{throw new Error('Açılmamalı')}");
    await app.evaluate("applyTemplateByKey('smm')");assert.match(app.alerts[0],/pasif/);assert.equal(app.evaluate('tbody.innerHTML'),'Mevcut satırlar');
  });
}
