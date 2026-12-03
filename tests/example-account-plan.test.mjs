import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {runtime} from './support.mjs';

function setup(variant,seeded=false){
  const app=runtime(variant,seeded);
  app.evaluate(`let messages=[],refreshes=[];
    setCoaMsg=(text,type)=>messages.push({text,type});
    populateCoaUpdateSelect=()=>refreshes.push('update');populateCoaParentSelect=()=>refreshes.push('parent');
    renderCoaList=()=>refreshes.push('list');renderMizan=()=>refreshes.push('mizan');
    scheduleSMMRefresh=()=>refreshes.push('smm');`);
  return app;
}

for(const variant of ['split','single']){
  test(`${variant}: sabit örnek plan CSV'deki 286 hesabı Türkçe adlarıyla aynen içerir`,()=>{
    const app=setup(variant),sample=app.json('EXAMPLE_ACCOUNT_PLAN');
    assert.equal(sample.length,286);assert.equal(new Set(sample.map(a=>a.code)).size,286);
    assert.equal(createHash('sha256').update(JSON.stringify(sample)).digest('hex'),'306af3862f5b13c35e45486f7d5122af1cb503f8a235769d7e6c75081d451367');
    assert.ok(sample.every(a=>/^\d{3}\.\d{2}$/.test(a.code) && a.name));
    assert.ok(app.evaluate('Object.isFrozen(EXAMPLE_ACCOUNT_PLAN) && EXAMPLE_ACCOUNT_PLAN.every(Object.isFrozen)'));
    assert.equal(app.evaluate('SUBACCOUNTS.length'),0);assert.equal(app.storage.size,0);
  });

  test(`${variant}: düğme boş plana yükler, kalıcıdır ve yeniden yüklemede yinelenmez`,()=>{
    const app=setup(variant),mains=app.json('ACCOUNTS');
    assert.equal(app.evaluate('loadExampleAccountPlan()'),true);
    assert.deepEqual(app.json('SUBACCOUNTS'),app.json('EXAMPLE_ACCOUNT_PLAN'));
    assert.deepEqual(app.json('ACCOUNTS'),mains);assert.deepEqual(app.json('DB.vouchers'),[]);
    assert.equal(app.storage.size,1);assert.match(app.evaluate('messages.at(-1).text'),/286 örnek/);
    const reopened=runtime(variant,false);for(const [key,value] of app.storage)reopened.storage.set(key,value);
    reopened.evaluate('loadSubaccounts()');assert.deepEqual(reopened.json('SUBACCOUNTS'),app.json('EXAMPLE_ACCOUNT_PLAN'));
    const stored=[...app.storage];app.evaluate('refreshes=[]');
    assert.equal(app.evaluate('loadExampleAccountPlan()'),true);
    assert.equal(app.evaluate('SUBACCOUNTS.length'),286);assert.deepEqual([...app.storage],stored);
    assert.equal(app.evaluate('refreshes.length'),0);assert.match(app.evaluate('messages.at(-1).text'),/zaten tanımlı/);
  });

  test(`${variant}: mevcut adlar, özel alt hesaplar, fiş ve taslak korunur; sabit plan değişmez`,()=>{
    const app=setup(variant);
    app.evaluate(`SUBACCOUNTS=[{code:'153.01',name:'Kullanıcının malı'},{code:'153.99',name:'Özel mal'},{code:'320.01',name:'Özel satıcı'}];
      DB.vouchers=[{date:'2026-01-01',no:'1',lines:[{account:'153.01',debit:100,quantity:10},{account:'320.01',credit:100}]}];
      ACCOUNTS.find(a=>a.code==='153').name='Özel stok';FORM_DIRTY=true;
      CURRENT_VOUCHER_ORIGINAL_KEY='koru';CURRENT_COA_SELECTED_CODE='153.99';BUSINESS_TITLE='Örnek işletme';
      const input={value:'tamamlanmamış arama',dataset:{}};
      document.querySelectorAll=selector=>selector.includes('account-input')?[input]:[];`);
    const before=app.json('[ACCOUNTS,DB.vouchers,FORM_DIRTY,CURRENT_VOUCHER_ORIGINAL_KEY,CURRENT_COA_SELECTED_CODE,BUSINESS_TITLE]');
    assert.equal(app.evaluate('loadExampleAccountPlan()'),true);
    assert.deepEqual(app.json('[ACCOUNTS,DB.vouchers,FORM_DIRTY,CURRENT_VOUCHER_ORIGINAL_KEY,CURRENT_COA_SELECTED_CODE,BUSINESS_TITLE]'),before);
    assert.equal(app.evaluate("SUBACCOUNTS.find(a=>a.code==='153.01').name"),"Kullanıcının malı");
    assert.equal(app.evaluate("SUBACCOUNTS.find(a=>a.code==='153.99').name"),'Özel mal');
    assert.equal(app.evaluate('SUBACCOUNTS.length'),287);
    assert.equal(app.evaluate('input.value'),'tamamlanmamış arama');
    app.evaluate("SUBACCOUNTS.find(a=>a.code==='100.01').name='Değişti'");
    assert.equal(app.evaluate("EXAMPLE_ACCOUNT_PLAN.find(a=>a.code==='100.01').name"),'TL Kasası');
    app.evaluate("SUBACCOUNTS=SUBACCOUNTS.filter(a=>a.code!=='100.01')");
    assert.equal(app.evaluate('loadExampleAccountPlan()'),true);
    assert.equal(app.evaluate("SUBACCOUNTS.find(a=>a.code==='100.01').name"),'TL Kasası');
  });

  test(`${variant}: ana hesapta doğrudan hareket varsa kısmi yükleme yapılmaz`,()=>{
    const app=setup(variant,true),before=app.json('[ACCOUNTS,SUBACCOUNTS,DB.vouchers]');
    app.evaluate('saveSubaccounts();refreshes=[]');const stored=[...app.storage];
    assert.equal(app.evaluate('loadExampleAccountPlan()'),false);
    assert.deepEqual(app.json('[ACCOUNTS,SUBACCOUNTS,DB.vouchers]'),before);assert.deepEqual([...app.storage],stored);
    assert.match(app.evaluate('messages.at(-1).text'),/doğrudan fiş kaydı var: 100/);
    assert.equal(app.evaluate('refreshes.length'),0);
  });

  test(`${variant}: eksik ana hesap veya fiş taslağında ana hesap seçimi yüklemeyi durdurur`,()=>{
    const app=setup(variant);
    app.evaluate("ACCOUNTS.splice(ACCOUNTS.findIndex(a=>a.code==='100'),1)");
    assert.equal(app.evaluate('loadExampleAccountPlan()'),false);
    assert.match(app.evaluate('messages.at(-1).text'),/ana hesaplar bulunamadı: 100/);
    assert.equal(app.evaluate('SUBACCOUNTS.length'),0);assert.equal(app.storage.size,0);
    const draft=setup(variant);
    draft.evaluate(`refreshAccountOptionsCache();FORM_DIRTY=true;
      const input={value:'100. KASA'};document.querySelectorAll=selector=>selector.includes('account-input')?[input]:[]`);
    assert.equal(draft.evaluate('loadExampleAccountPlan()'),false);
    assert.match(draft.evaluate('messages.at(-1).text'),/Fiş girişinde.*100/);
    assert.equal(draft.evaluate('input.value'),'100. KASA');assert.equal(draft.evaluate('FORM_DIRTY'),true);
    assert.equal(draft.storage.size,0);assert.equal(draft.evaluate('SUBACCOUNTS.length'),0);
  });

  test(`${variant}: saklama hatasında plan, fiş ve taslak değişmez; yeniden deneme çalışır`,()=>{
    const app=setup(variant),before=app.json('[ACCOUNTS,SUBACCOUNTS,DB.vouchers]');
    app.evaluate(`const originalSet=localStorage.setItem;localStorage.setItem=()=>{throw Error('Depolama dolu')};FORM_DIRTY=true`);
    assert.equal(app.evaluate('loadExampleAccountPlan()'),false);
    assert.deepEqual(app.json('[ACCOUNTS,SUBACCOUNTS,DB.vouchers]'),before);assert.equal(app.storage.size,0);
    assert.equal(app.evaluate('FORM_DIRTY'),true);assert.equal(app.evaluate('refreshes.length'),0);
    assert.match(app.evaluate('messages.at(-1).text'),/Depolama dolu/);
    app.evaluate('localStorage.setItem=originalSet');assert.equal(app.evaluate('loadExampleAccountPlan()'),true);
    assert.equal(app.evaluate('SUBACCOUNTS.length'),286);
  });
}
