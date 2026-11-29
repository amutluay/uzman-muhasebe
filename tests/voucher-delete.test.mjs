import test from 'node:test';
import assert from 'node:assert/strict';
import {runtime} from './support.mjs';

function deletionRuntime(variant){
  const app = runtime(variant);
  for (const id of ['v_tarih','v_fisno','v_desc','v_select']) app.nodes.set(id,{value:''});
  for (const id of ['v_delete','v_balance','tplSelect','v_edit']) app.nodes.set(id,{disabled:false});
  app.nodes.set('v_msg',{textContent:''});
  app.nodes.set('voucherPanel',{hidden:false,getClientRects:()=>[{}],classList:{toggle(){}}});
  app.evaluate(`
    let confirmations = [], allowDelete = true;
    confirm = message=>{confirmations.push(message);return allowDelete};
    const rows = [];
    const tbody = {set innerHTML(value){rows.length=0}};
    document.querySelector = selector=>selector==='#voucherTable tbody' ? tbody : null;
    document.querySelectorAll = selector=>selector==='#voucherTable tbody tr' ? rows : [];
    addVoucherRow = (line={})=>{
      const values=[line.account||'',line.debit?fmt(line.debit):'',line.credit?fmt(line.credit):'',line.quantity?fmt(line.quantity):'',line.desc||''];
      const inputs=values.map((value,i)=>({value,dataset:i===0?{code:value}:{}}));
      rows.push({children:inputs.map(input=>({querySelector:()=>input}))});
    };
    recalcVoucherTotals = ()=>{};
    refreshVoucherList = ()=>{};
    renderMizan = ()=>{};
    function loadTestVoucher(key='2026-01-01|1'){
      document.getElementById('v_select').value=key;loadSelectedVoucher();
    }
  `);
  return app;
}

for (const variant of ['split','single']){
  test(`${variant}: yeni ve boş fişte liste son kaydı seçse de Sil pasiftir`, () => {
    const app=deletionRuntime(variant);
    const before=app.json('DB.vouchers');
    app.evaluate("document.getElementById('v_select').value='2026-01-06|6';newVoucher();deleteVoucher()");
    assert.equal(app.nodes.get('v_delete').disabled,true);
    assert.deepEqual(app.json('DB.vouchers'),before);
    assert.equal(app.evaluate('confirmations.length'),0);
    assert.equal(app.storage.size,0);
  });

  test(`${variant}: yüklenen ön izlemede Sil aktiftir, Yeni ve Güncelle ile pasifleşir`, () => {
    const app=deletionRuntime(variant);
    app.evaluate('loadTestVoucher()');
    assert.equal(app.nodes.get('v_delete').disabled,false);
    assert.equal(app.evaluate('READONLY_MODE'),true);
    app.evaluate('setVoucherEditable(true)');
    assert.equal(app.nodes.get('v_delete').disabled,true);
    app.evaluate('setVoucherEditable(false)');
    assert.equal(app.nodes.get('v_delete').disabled,true,'Yüklemeden pasif moda geçmek yeterli değildir.');
    app.evaluate('loadTestVoucher();newVoucher()');
    assert.equal(app.nodes.get('v_delete').disabled,true);
  });

  test(`${variant}: liste seçimi değişse de yalnızca ekranda yüklü fiş silinir`, () => {
    const app=deletionRuntime(variant);
    app.evaluate("loadTestVoucher();document.getElementById('v_select').value='2026-01-06|6';deleteVoucher()");
    assert.deepEqual(app.json('DB.vouchers.map(v=>v.no)'),['2','3','4','5','6']);
    assert.match(app.evaluate('confirmations[0]'),/01\.01\.2026 tarihli, 1 numaralı ekranda görünen fiş/);
    assert.equal(JSON.parse(app.storage.get('bmuhasebe_v2_vouchers_only')).vouchers.length,5);
    assert.equal(app.nodes.get('v_delete').disabled,true);
    app.evaluate('deleteVoucher()');
    assert.equal(app.evaluate('DB.vouchers.length'),5);
    assert.equal(app.evaluate('confirmations.length'),1);
  });

  test(`${variant}: silme onayı iptal edilince fiş ve ön izleme korunur`, () => {
    const app=deletionRuntime(variant);
    const before=app.json('DB.vouchers');
    app.evaluate('loadTestVoucher();allowDelete=false;deleteVoucher()');
    assert.deepEqual(app.json('DB.vouchers'),before);
    assert.equal(app.nodes.get('v_delete').disabled,false);
    assert.equal(app.nodes.get('v_fisno').value,'1');
    assert.equal(app.storage.size,0);
  });

  test(`${variant}: boşaltılan/değişen form ve gizli panel silinemez`, () => {
    for (const change of [
      "rows.length=0", "rows[0].children[1].querySelector().value='999,00'",
      "document.getElementById('v_tarih').value='2026-02-01'",
      "document.getElementById('v_fisno').value='6'",
      "document.getElementById('v_desc').value='Başka açıklama'",
      "document.getElementById('voucherPanel').hidden=true", 'FORM_DIRTY=true'
    ]){
      const app=deletionRuntime(variant);
      const before=app.json('DB.vouchers');
      app.evaluate(`loadTestVoucher();${change};deleteVoucher()`);
      assert.deepEqual(app.json('DB.vouchers'),before,change);
      assert.equal(app.evaluate('confirmations.length'),0,change);
      assert.equal(app.nodes.get('v_delete').disabled,true,change);
      assert.equal(app.storage.size,0,change);
    }
  });

  test(`${variant}: kaldırılmış veya değişmiş kayıt yerine başka fiş silinmez`, () => {
    for (const change of ["DB.vouchers.shift()","DB.vouchers[0].desc='Başka sekmede güncellendi'"]){
      const app=deletionRuntime(variant);
      app.evaluate(`loadTestVoucher();${change}`);
      const before=app.json('DB.vouchers');
      app.evaluate('deleteVoucher()');
      assert.deepEqual(app.json('DB.vouchers'),before);
      assert.equal(app.evaluate('confirmations.length'),0);
      assert.equal(app.storage.size,0);
    }
  });

  test(`${variant}: silme onayı sırasında hedef değişirse işlem yapılmaz`, () => {
    const app=deletionRuntime(variant);
    const before=app.json('DB.vouchers');
    app.evaluate("loadTestVoucher();confirm=()=>{loadTestVoucher('2026-01-02|2');return true};deleteVoucher()");
    assert.deepEqual(app.json('DB.vouchers'),before);
    assert.equal(app.nodes.get('v_fisno').value,'2');
    assert.match(app.alerts.at(-1),/ön izlemesi değişti/);
    assert.equal(app.storage.size,0);
  });

  test(`${variant}: aynı numaralı farklı tarihli fişler arasında doğru kayıt silinir`, () => {
    const app=deletionRuntime(variant);
    app.evaluate("DB.vouchers.push({...DB.vouchers[0],date:'2026-02-01'});loadTestVoucher('2026-02-01|1');deleteVoucher()");
    assert.equal(app.evaluate("DB.vouchers.some(v=>v.date==='2026-01-01'&&v.no==='1')"),true);
    assert.equal(app.evaluate("DB.vouchers.some(v=>v.date==='2026-02-01'&&v.no==='1')"),false);
  });
}
