import test from 'node:test';
import assert from 'node:assert/strict';
import {runtime} from './support.mjs';

const config={name:'Mal 01',inputAccounts:['153.01'],outputAccounts:['600.01'],inputSide:'debit',outputSide:'credit',inventory:'perpetual',valuation:'FIFO',openingMode:'history',from:'2026-01-01',to:'2026-01-31'};
const voucher=(no,account,q,amount,side)=>({no:String(no),date:`2026-01-${String(no).padStart(2,'0')}`,createdAt:`2026-01-${String(no).padStart(2,'0')}T09:00:00Z`,lines:[{account,quantity:q,[side]:amount,desc:'Örnek mal hareketi'}]});
const movements=[voucher(1,'153.01',10,100,'debit'),voucher(2,'600.01',5,500,'credit'),voucher(3,'153.01',10,200,'debit'),voucher(4,'600.01',7,700,'credit')];
function setup(variant,data=movements){
  const app=runtime(variant);app.evaluate(`DB.vouchers=${JSON.stringify(data)};const smmConfig=${JSON.stringify(config)}`);return app;
}
const result=(app,extra={})=>app.json(`calculateSMM({...smmConfig,...${JSON.stringify(extra)}})`);
for(const variant of ['split','single']){
  for(const [inventory,valuation,cost,remaining] of [
    ['perpetual','FIFO',14000,16000],['perpetual','LIFO',19000,11000],['perpetual','AOM',16667,13333],
    ['periodic','FIFO',14000,16000],['periodic','LIFO',22000,8000],['periodic','AOM',18000,12000],
  ]) test(`${variant}: SMM ${inventory} ${valuation} bağımsız beklenen maliyet ve stok`,()=>{
    const app=setup(variant),before=app.json('DB.vouchers');const r=result(app,{inventory,valuation});
    assert.equal(r.totalOutCost,cost);assert.equal(r.saleCost,cost);assert.equal(r.value,remaining);assert.equal(r.q,8000000);
    assert.equal(r.reliable,true);assert.equal(r.inputValue,r.value+r.totalOutCost);
    if(inventory==='periodic'){assert.ok(r.rows.every(row=>row.cost===null && row.balanceValue===null));assert.ok(r.issues.some(i=>/tahmin/.test(i.message)));}
    else {assert.equal(r.rows[1].cost,5000);assert.equal(r.rows[3].cost,cost-5000);}
    assert.deepEqual(app.json('DB.vouchers'),before);assert.equal(app.storage.size,0);
  });
  test(`${variant}: SMM seçili satır tutarı maliyettir; KDV, fiş toplamı ve satış fiyatı değildir`,()=>{
    const data=structuredClone(movements);data[0].lines.push({account:'191',debit:20},{account:'320',credit:120});data[1].lines[0].credit=999999;
    const app=setup(variant,data),r=result(app);assert.equal(r.totalOutCost,14000);assert.equal(r.inputValue,30000);assert.equal(r.rows[1].amount,99999900);
    assert.equal(r.rows[1].cost,5000);
  });
  test(`${variant}: SMM kayıt yönleri ters seçilebilir ve birden fazla aynı mal hesabı kullanılabilir`,()=>{
    const data=structuredClone(movements);for(const v of data)for(const l of v.lines){if(l.debit){l.credit=l.debit;delete l.debit;}else {l.debit=l.credit;delete l.credit;}}
    data[2].lines[0].account='157.01';
    const app=setup(variant,data);app.evaluate("SUBACCOUNTS.push({code:'157.01',name:'Aynı mal'})");
    const r=result(app,{inputSide:'credit',outputSide:'debit',inputAccounts:['153.01','157.01']});assert.equal(r.totalOutCost,14000);assert.equal(r.reliable,true);
  });
  test(`${variant}: SMM farklı yardımcı malları birleştirmez; açık mal eşleştirmesi kullanılabilir`,()=>{
    const app=setup(variant);app.evaluate("SUBACCOUNTS.push({code:'600.02',name:'Başka mal'})");
    assert.throws(()=>result(app,{outputAccounts:['600.02']}),/Farklı yardımcı/);
    const r=result(app,{productMap:{'153.01':'Ürün A','600.01':'Ürün A'}});assert.equal(r.product,'Ürün A');assert.equal(r.value,16000);
    assert.throws(()=>result(app,{outputAccounts:['153.01']}),/Aynı hesap/);
    assert.throws(()=>result(app,{inputAccounts:['999.99']}),/hesap planında/);
  });
  test(`${variant}: SMM geçmiş hareketlerden açılış katmanları ve dönem sınırları`,()=>{
    const app=setup(variant);const r=result(app,{from:'2026-01-03'});
    assert.equal(r.openingQ,5000000);assert.equal(r.openingValue,5000);assert.equal(r.rows.length,2);
    assert.equal(r.totalOutCost,9000);assert.equal(r.value,16000);assert.equal(r.inputQ,10000000);
    assert.equal(r.opening[0].sourceId,r.rows[1].usedLayers[0].sourceId);
    const full=result(app);assert.equal(full.openingQ,0);assert.equal(full.inputQ,20000000);
  });
  test(`${variant}: SMM elle açılış katmanları, kaynak fişini tekrar saymama ve onay`,()=>{
    const app=setup(variant),manual={openingMode:'manual',openingLayers:[{quantity:10,amount:100}],openingVoucherKeys:['2026-01-01|1']};
    assert.throws(()=>result(app,{...manual,openingVoucherKeys:[]}),/doğrulayın/);
    const r=result(app,manual);assert.equal(r.openingValue,10000);assert.equal(r.inputValue,20000);assert.equal(r.value,16000);assert.equal(r.totalOutCost,14000);
    const outside=setup(variant,[]),layers=[{quantity:2,amount:10},{quantity:3,amount:30}];
    const o=result(outside,{openingMode:'manual',openingConfirmed:true,openingLayers:layers});assert.equal(o.opening.length,2);assert.equal(o.value,4000);
    assert.throws(()=>result(app,{...manual,from:''}),/başlangıç tarihi/);
  });
  test(`${variant}: SMM önceki kart katmanlarını korur, dönem boşluğu ve mal değişimini reddeder`,()=>{
    const app=setup(variant),first=result(app,{to:'2026-01-03'});
    const previous={layers:first.layers,product:first.product,to:'2026-01-03',signature:app.evaluate('smmAccountSignature(smmConfig)')};
    const r=result(app,{from:'2026-01-04',openingMode:'previous',previous});assert.equal(r.openingQ,15000000);assert.equal(r.totalOutCost,9000);assert.equal(r.value,16000);
    assert.throws(()=>result(app,{from:'2026-01-05',openingMode:'previous',previous}),/aradaki hareketler/);
    assert.throws(()=>result(app,{from:'2026-01-04',openingMode:'previous',previous:{...previous,product:'Başka mal'}}),/malı\/hesapları/);
  });
  test(`${variant}: SMM fiili stok ve sayım farkını SMM olarak adlandırmaz`,()=>{
    const app=setup(variant),r=result(app,{inventory:'periodic',physicalQuantity:'6'});
    assert.equal(r.q,6000000);assert.equal(r.bookQ,8000000);assert.equal(r.difference,-2000000);assert.equal(r.value,12000);assert.equal(r.totalOutCost,18000);assert.equal(r.saleCost,null);
    assert.equal(result(app,{inventory:'periodic',physicalQuantity:'8'}).saleCost,14000);
    assert.throws(()=>result(app,{inventory:'periodic',physicalQuantity:'21'}),/toplam stok/);
  });
  test(`${variant}: SMM satış dışı ve belirsiz çıkışlar için ayrı maliyet ve açık sınıflandırma`,()=>{
    const app=setup(variant),r=result(app,{outputNature:'other'});assert.equal(r.totalOutCost,14000);assert.equal(r.saleCost,0);
    const periodic=result(app,{inventory:'periodic',outputNature:'other'});assert.equal(periodic.saleCost,null);
    app.evaluate("DB.vouchers.forEach(v=>v.lines.forEach(l=>{if(l.account==='600.01')l.account='153.02'}));SUBACCOUNTS.push({code:'153.02',name:'Stok çıkışı'})");
    const extra={outputAccounts:['153.02'],productMap:{'153.01':'A','153.02':'A'}};
    const unknown=result(app,extra);assert.equal(unknown.saleCost,null);assert.ok(unknown.issues.some(i=>/belirlenemedi/.test(i.message)));
    const overrides=Object.fromEntries(unknown.controls.filter(r=>r.kind==='out').map(r=>[r.id,'sale']));
    assert.equal(result(app,{...extra,overrides}).saleCost,14000);
  });
  test(`${variant}: SMM eksik/geçersiz/sıfır miktar, iade, ters yön ve düzeltme sonucu kesinleştirilmez`,()=>{
    for(const change of [{quantity:0},{quantity:'yanlış'},{quantity:-2},{debit:100,credit:100},{desc:'Alış iadesi'},{debit:'12yanlış'}]){
      const data=structuredClone(movements);Object.assign(data[0].lines[0],change);
      const r=result(setup(variant,data));assert.equal(r.reliable,false);assert.equal(r.value,null);assert.equal(r.saleCost,null);assert.ok(r.issues.some(i=>i.key==='2026-01-01|1'));
    }
  });
  test(`${variant}: SMM negatif stokta gelecekteki alışları çıkış maliyeti yapmaz`,()=>{
    const data=[voucher(1,'600.01',5,500,'credit'),voucher(2,'153.01',10,100,'debit')];
    for(const inventory of ['perpetual','periodic']){
      const r=result(setup(variant,data),{inventory});assert.equal(r.reliable,false);assert.equal(r.rows[0].cost,null);assert.equal(r.totalOutCost,null);
    }
  });
  test(`${variant}: SMM iptal fişleri, fiziksel kimlik ve olası mükerrer hesap seçimi`,()=>{
    const data=structuredClone(movements);data.push({...voucher(5,'153.01',10,999,'debit'),cancelled:true});
    const app=setup(variant,data);assert.equal(result(app).inputValue,30000);
    app.evaluate("SUBACCOUNTS.push({code:'157.01',name:'Aynı stok'});DB.vouchers[0].lines.push({account:'157.01',quantity:10,debit:100})");
    const extra={inputAccounts:['153.01','157.01']};const duplicate=result(app,extra);assert.equal(duplicate.reliable,false);
    const extraLine=duplicate.controls.find(r=>r.code==='157.01');assert.equal(result(app,{...extra,overrides:{[extraLine.id]:'ignore'}}).totalOutCost,14000);
    app.evaluate("DB.vouchers[0].lines.forEach(l=>l.stockMovementId='physical-1')");const unique=result(app,extra);assert.equal(unique.inputValue,30000);assert.equal(unique.reliable,true);
  });
  test(`${variant}: SMM aynı gün tarih, oluşturulma zamanı, fiş ve satır sırasını korur`,()=>{
    const data=structuredClone(movements);for(const v of data){v.date='2026-01-01';v.createdAt='2026-01-01T09:00:00Z';}
    data[0].lines.push({account:'153.01',debit:10,quantity:1});
    const r=result(setup(variant,data.reverse()));assert.deepEqual(r.rows.map(r=>[r.no,r.lineIndex]),[['1',0],['1',1],['2',0],['3',0],['4',0]]);
  });
  test(`${variant}: SMM kuruş koruması, altı basamaklı miktar ve maliyet katmanları`,()=>{
    const data=[voucher(1,'153.01',3,0.01,'debit'),voucher(2,'600.01',1,1,'credit'),voucher(3,'600.01',1,1,'credit'),voucher(4,'600.01',1,1,'credit')];
    const r=result(setup(variant,data));assert.equal(r.totalOutCost,1);assert.equal(r.value,0);assert.equal(r.rows.filter(r=>r.kind==='out').reduce((s,r)=>s+r.cost,0),1);
    const layers=result(setup(variant));assert.equal(layers.rows[3].usedLayers.length,2);assert.equal(layers.layers[0].q,8000000);
    assert.equal(setup(variant).evaluate('smmUnit(100,3000000)'),'0,33');
    assert.equal(setup(variant).evaluate("smmScaled('0,123456',SMM_SCALE)"),123456);
  });
  test(`${variant}: SMM güvenli HTML, fiş bağlantıları ve dönemsel sütunlar`,()=>{
    const app=setup(variant);app.evaluate("const r=calculateSMM({...smmConfig,name:'<img src=x>'});const periodic=calculateSMM({...smmConfig,inventory:'periodic'})");
    const html=app.evaluate('smmReportHTML(r)');assert.match(html,/&lt;img/);assert.doesNotMatch(html,/<img/);assert.match(html,/data-smm-voucher="2026-01-01\|1"/);assert.match(html,/GİREN/);assert.match(html,/140,00 TL/);assert.match(html,/160,00 TL/);
    assert.match(app.evaluate('smmReportHTML(periodic)'),/Kaydi miktar \(tahmini\)/);
    assert.equal((html.match(/scope="col"/g)||[]).length>=12,true);
  });
  test(`${variant}: SMM kaynak kayıt değiştiğinde eski satır onayları geçersizleşir`,()=>{
    const app=setup(variant);
    app.evaluate("let refreshes=0;refreshSMMPanel=()=>refreshes++;clearTimeout=()=>{};setTimeout=fn=>{fn();return 1};SMM_STATE.ready=true;SMM_STATE.overrides={old:'ignore'};saveDB()");
    assert.equal(app.evaluate('refreshes'),1);assert.deepEqual(app.json('SMM_STATE.overrides'),{});
    app.evaluate("saveSubaccounts()");assert.equal(app.evaluate('refreshes'),2);
  });

  test(`${variant}: SMM açılış fişinden katman çıkarır ve aynı açılışı ikinci kez saymaz`,()=>{
    const app=setup(variant);
    const r=result(app,{openingMode:'voucher',openingVoucherKeys:['2026-01-01|1']});
    assert.equal(r.openingQ,10000000);assert.equal(r.openingValue,10000);assert.equal(r.inputValue,20000);assert.equal(r.totalOutCost,14000);assert.equal(r.rows.length,3);
    assert.match(r.opening[0].source,/Açılış fişi 1/);
    assert.throws(()=>result(app,{openingMode:'voucher',openingVoucherKeys:['2026-01-03|3']}),/başlangıç tarihinde/);
    assert.throws(()=>result(app,{openingMode:'voucher',openingVoucherKeys:[]}),/fişleri seçin/);
  });

  test(`${variant}: SMM aralıklı FIFO kapanışının çok katmanlı sırası sonraki dönemde korunur`,()=>{
    const app=setup(variant),first=result(app,{inventory:'periodic',to:'2026-01-03'});
    assert.deepEqual(first.layers.map(l=>[l.q,l.value]),[[5000000,5000],[10000000,20000]]);
    const previous={layers:first.layers,product:first.product,to:'2026-01-03',signature:app.evaluate('smmAccountSignature(smmConfig)')};
    const second=result(app,{openingMode:'previous',previous,from:'2026-01-04'});
    assert.equal(second.totalOutCost,9000);assert.equal(second.value,16000);
  });

  test(`${variant}: SMM hesap listesi yalnız miktarlı kayıtları gösterir, ana hesapta tekrar toplamaz`,()=>{
    const data=structuredClone(movements);
    data[0].lines.push({account:'153.01',debit:20,quantity:0},{account:'191',debit:20,quantity:0});
    data.push({...voucher(5,'153.01',99,999,'debit'),cancelled:true});
    const app=setup(variant,data),before=app.json('DB.vouchers');
    assert.deepEqual(app.json("getSMMAccountChoices({side:'debit'}).map(a=>[a.code,a.q,a.value])"),[['153.01',20000000,32000]]);
    assert.deepEqual(app.json("getSMMAccountChoices({side:'credit'}).map(a=>[a.code,a.q,a.value])"),[['600.01',12000000,120000]]);
    assert.deepEqual(app.json('DB.vouchers'),before);assert.equal(app.storage.size,0);
  });
  test(`${variant}: SMM liste toplamları tarihe ve yöne uyar, geçmiş stok hesabı seçilebilir kalır`,()=>{
    const app=setup(variant);
    assert.deepEqual(app.json("getSMMAccountChoices({side:'debit',from:'2026-01-03',to:'2026-01-03'}).map(a=>[a.code,a.q,a.value])"),[['153.01',10000000,20000]]);
    assert.deepEqual(app.json("getSMMAccountChoices({side:'debit',from:'2026-02-01'}).map(a=>[a.code,a.q,a.value])"),[['153.01',0,0]]);
    assert.deepEqual(app.json("getSMMAccountChoices({side:'credit',from:'2026-01-03',to:'2026-01-04'}).map(a=>[a.code,a.q,a.value])"),[['600.01',7000000,70000]]);
  });
  test(`${variant}: SMM sıfır net miktarlı hesap kaybolmaz, geçersiz ve miktarsız hesaplar listeye girmez`,()=>{
    const app=setup(variant,[voucher(1,'153.01',5,50,'debit'),voucher(2,'153.01',-5,50,'debit'),voucher(3,'100','geçersiz',100,'debit'),voucher(4,'191',0,10,'debit')]);
    assert.deepEqual(app.json("getSMMAccountChoices({side:'debit'}).map(a=>[a.code,a.q,a.value])"),[['153.01',0,10000]]);
  });
  test(`${variant}: SMM kart adı ilk giriş hesabından dolar, özel ad ve çoklu seçim korunur`,()=>{
    const app=setup(variant);app.nodes.set('smmName',{value:''});
    app.evaluate("SUBACCOUNTS.push({code:'157.01',name:'Diğer giriş hesabı'});SMM_STATE.input.add('153.01');smmUpdateAutomaticName()");
    assert.equal(app.nodes.get('smmName').value,'Örnek ticari mal');
    app.evaluate("SMM_STATE.input.add('157.01');smmUpdateAutomaticName()");assert.equal(app.nodes.get('smmName').value,'Örnek ticari mal');
    app.nodes.get('smmName').value='Bisiklet Stok Kartım';app.evaluate("SMM_STATE.nameEdited=true;SMM_STATE.input.delete('153.01');smmUpdateAutomaticName()");
    assert.equal(app.nodes.get('smmName').value,'Bisiklet Stok Kartım');
    app.nodes.get('smmName').value='';app.evaluate('smmUpdateAutomaticName()');assert.equal(app.nodes.get('smmName').value,'Diğer giriş hesabı');
    app.evaluate('SMM_STATE.input.clear();smmUpdateAutomaticName()');assert.equal(app.nodes.get('smmName').value,'');
  });

  test(`${variant}: SMM muhasebe fişi altı yöntemde sonucu ve miktarı ikinci kez değiştirmez`,()=>{
    for(const inventory of ['perpetual','periodic']) for(const valuation of ['FIFO','LIFO','AOM']){
      const app=setup(variant),extra={inventory,valuation},before=result(app,extra);
      app.evaluate(`DB.vouchers.push({date:'2026-01-05',no:'5',desc:'Satılan mal maliyeti',lines:[{account:'621',debit:${before.totalOutCost/100},quantity:0},{account:'153.01',credit:${before.totalOutCost/100},quantity:12}]})`);
      const vouchers=app.json('DB.vouchers');
      assert.deepEqual(result(app,extra),before);
      assert.deepEqual(app.json("getSMMAccountChoices({side:'debit'}).filter(r=>r.code==='153.01').map(r=>[r.q,r.value])"),[[20000000,30000]]);
      assert.deepEqual(app.json('DB.vouchers'),vouchers);assert.equal(app.storage.size,0);
    }
  });
  test(`${variant}: SMM ters yöndeki maliyet fişi otomatik dönem başı stokunu engellemez`,()=>{
    for(const valuation of ['FIFO','LIFO','AOM']){
      const app=setup(variant),extra={from:'2026-01-06',valuation},before=result(app,extra);
      app.evaluate("DB.vouchers.push({date:'2026-01-05',no:'5',lines:[{account:'621',debit:140},{account:'153.01',credit:140,quantity:12}]})");
      assert.deepEqual(result(app,extra),before);assert.equal(before.openingQ,8000000);
    }
  });
  test(`${variant}: SMM hem giriş hem çıkış için seçilmeyen yönü miktar denetiminden önce dışlar`,()=>{
    for(const reverse of [false,true]){
      const data=structuredClone(movements);
      if(reverse) for(const v of data)for(const l of v.lines){if(l.debit){l.credit=l.debit;delete l.debit;}else{l.debit=l.credit;delete l.credit;}}
      const app=setup(variant,data),extra=reverse?{inputSide:'credit',outputSide:'debit'}:{},before=result(app,extra);
      const side=reverse?'debit':'credit',other=reverse?'credit':'debit';
      app.evaluate(`DB.vouchers.push({date:'2026-01-05',no:'5',lines:[{account:'153.01',${side}:140,quantity:'geçersiz'},{account:'600.01',${other}:10,quantity:0},{account:'153',credit:100,quantity:99}]})`);
      assert.deepEqual(result(app,extra),before);
    }
  });
  test(`${variant}: SMM seçili yöndeki çift taraflı ve geçersiz kayıtları reddetmeye devam eder`,()=>{
    for(const change of [{debit:10,credit:10},{debit:'geçersiz',credit:10}]){
      const data=structuredClone(movements);Object.assign(data[0].lines[0],change);
      const r=result(setup(variant,data));assert.equal(r.reliable,false);assert.equal(r.saleCost,null);
      assert.ok(r.issues.some(issue=>issue.key==='2026-01-01|1' && issue.severity==='error'));
    }
  });

}
