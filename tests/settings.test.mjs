import test from 'node:test';
import assert from 'node:assert/strict';
import {runtime} from './support.mjs';

function setup(variant){
  const app=runtime(variant);
  app.nodes.set('settingsMessage',{textContent:'',classList:{toggle(){}}});
  app.nodes.set('businessTitle',{value:''});app.nodes.set('businessTitleDisplay',{textContent:''});
  app.evaluate("let refreshed=[];refreshAfterSettingsChange=key=>refreshed.push(key || '');BUSINESS_TITLE='Örnek İşletme';SUBACCOUNTS.push({code:'153.99',name:'Hareketsiz stok'});const backup=buildFullBackup()");
  return app;
}
function snapshot(app){return app.json('[DB.vouchers,ACCOUNTS,SUBACCOUNTS,BUSINESS_TITLE]');}
function seedStorage(app){app.evaluate('saveDB();saveSubaccounts();saveMainAccounts();localStorage.setItem(BUSINESS_TITLE_KEY,BUSINESS_TITLE)');}

for(const variant of ['split','single']){
  test(`${variant}: işletme ünvanı kaydedilir, yeniden okunur, boşaltılır ve kayıt hatasında korunur`,()=>{
    const app=setup(variant),vouchers=app.json('DB.vouchers');
    app.nodes.get('businessTitle').value='  Örnek   Ticaret\n Ltd.  ';
    assert.equal(app.evaluate('saveBusinessTitle()'),true);
    assert.equal(app.storage.get('bmuhasebe_v2_business_title'),'Örnek Ticaret Ltd.');
    assert.equal(app.nodes.get('businessTitleDisplay').textContent,'Örnek Ticaret Ltd.');
    app.evaluate("BUSINESS_TITLE='';loadBusinessTitle()");assert.equal(app.evaluate('BUSINESS_TITLE'),'Örnek Ticaret Ltd.');
    app.nodes.get('businessTitle').value='x'.repeat(101);assert.equal(app.evaluate('saveBusinessTitle()'),false);
    assert.equal(app.evaluate('BUSINESS_TITLE'),'Örnek Ticaret Ltd.');
    app.nodes.get('businessTitle').value='';assert.equal(app.evaluate('saveBusinessTitle()'),true);assert.equal(app.evaluate('displayBusinessTitle()'),'muhasebe.info');
    app.evaluate("localStorage.setItem=()=>{throw new Error('Dolu')}");app.nodes.get('businessTitle').value='Kaydedilemeyen';
    assert.equal(app.evaluate('saveBusinessTitle()'),false);assert.equal(app.evaluate('BUSINESS_TITLE'),'');
    assert.deepEqual(app.json('DB.vouchers'),vouchers);
  });

  test(`${variant}: işletme ünvanı HTML ve baskı CSS içine kod olarak giremez`,()=>{
    const app=setup(variant);app.nodes.get('businessTitle').value='"</style><script>alert(1)</script>\\';
    assert.equal(app.evaluate('saveBusinessTitle()'),true);
    const css=app.evaluate('businessPrintCSS()');
    assert.doesNotMatch(css,/<style|<script|<\/style>/);assert.match(css,/\\3c /);assert.match(css,/@top-right/);
    assert.equal(app.nodes.get('businessTitleDisplay').textContent,'"</style><script>alert(1)</script>\\');
  });

  test(`${variant}: tam yedek fiş, bütün hesaplar ve ünvanı kayıpsız içerir ve indirir`,()=>{
    const app=setup(variant),before=snapshot(app);
    app.evaluate(`let downloaded,clicks=0;
      Blob=class {constructor(parts,options){downloaded={text:parts.join(''),type:options.type}}};
      URL={createObjectURL:()=> 'blob:test',revokeObjectURL(){}};
      document.createElement=()=>({click(){clicks++}});BACKUP_STATE.manualReminderActive=true;`);
    assert.equal(app.evaluate('downloadFullBackup()'),true);assert.equal(app.evaluate('clicks'),1);
    const file=JSON.parse(app.evaluate('downloaded.text'));
    assert.deepEqual(file.vouchers,before[0]);assert.deepEqual(file.accounts,before[1]);assert.deepEqual(file.subaccounts,before[2]);assert.equal(file.businessTitle,before[3]);
    assert.equal(app.evaluate('BACKUP_STATE.manualReminderActive'),false);assert.equal(app.storage.get('last_backup_at'),'2026-11-13T09:00:00.000Z');
    assert.deepEqual(snapshot(app),before);
  });

  test(`${variant}: tam yedek geri yüklemesi planı, çok seviyeli/hareketsiz alt hesapları ve fişleri yeniden açılışta korur`,async()=>{
    const app=setup(variant);
    app.evaluate("backup.accounts.find(a=>a.code==='153').name='Özel Stok';backup.subaccounts.push({code:'153.99.01',name:'Çok seviyeli stok'});backup.vouchers[0].customTag='koru';DB.vouchers=[];BUSINESS_TITLE='Başka';FORM_DIRTY=true;let prompts=[];confirm=text=>{prompts.push(text);return true}");
    assert.equal(await app.evaluate('restoreFullBackup({text:async()=>JSON.stringify(backup)})'),true);
    assert.match(app.evaluate('prompts[0]'),/Kaydedilmemiş fiş/);
    assert.deepEqual(app.json('DB.vouchers'),app.json('backup.vouchers'));assert.equal(app.evaluate('BUSINESS_TITLE'),'Örnek İşletme');
    assert.equal(app.evaluate('refreshed.length'),1);
    const reopened=runtime(variant,false);for(const [key,value] of app.storage)reopened.storage.set(key,value);
    reopened.evaluate('loadMainAccounts();loadSubaccounts();loadDB();loadBusinessTitle()');
    assert.deepEqual(snapshot(reopened),snapshot(app));
  });

  test(`${variant}: hatalı tam yedekler hiçbir veriyi değiştirmez`,async()=>{
    const app=setup(variant);seedStorage(app);const before=snapshot(app),stored=[...app.storage];
    const corruptions=[
      "bad.format='başka'","bad.version=2","bad.accounts=[]","bad.accounts.push(bad.accounts[0])","bad.accounts[0].side='X'",
      "bad.subaccounts.push({code:'999.01',name:'Tanımsız kök'})","bad.subaccounts.push(bad.subaccounts[0])",
      "bad.vouchers[0].date='2026-02-30'","bad.vouchers.push(bad.vouchers[0])","bad.vouchers[0].lines[0].account='999'",
      "bad.vouchers[0].lines[0].debit=-10","bad.vouchers[0].lines[0].debit='bozuk'","bad.vouchers[0].lines[0].credit=1",
      "bad.vouchers[0].lines[0].quantity='bozuk'","bad.vouchers[0].lines[0].debit+=1","bad.vouchers[0].createdAt='geçersiz'","bad.businessTitle='x'.repeat(101)"
    ];
    for(const code of corruptions){
      app.evaluate(`{const bad=JSON.parse(JSON.stringify(backup));${code};testFile=JSON.stringify(bad)}`);
      assert.equal(await app.evaluate('restoreFullBackup({text:async()=>testFile})'),false,code);
      assert.deepEqual(snapshot(app),before);assert.deepEqual([...app.storage],stored);
    }
    for(const text of ['bozuk JSON','{}'])assert.equal(await app.evaluate(`restoreFullBackup({text:async()=>${JSON.stringify(text)}})`),false);
    assert.equal(app.evaluate('refreshed.length'),0);
  });

  test(`${variant}: geri yükleme onayı iptal edilirse kayıtlar, taslak ve plan değişmez`,async()=>{
    const app=setup(variant);seedStorage(app);const before=snapshot(app),stored=[...app.storage];
    app.evaluate("FORM_DIRTY=true;confirm=()=>false;backup.vouchers=[]");
    assert.equal(await app.evaluate('restoreFullBackup({text:async()=>JSON.stringify(backup)})'),false);
    assert.equal(app.evaluate('FORM_DIRTY'),true);assert.deepEqual(snapshot(app),before);assert.deepEqual([...app.storage],stored);assert.equal(app.evaluate('refreshed.length'),0);
  });

  test(`${variant}: geri yüklemede kısmi saklama hatası önceki anahtarları ve belleği korur`,async()=>{
    const app=setup(variant);seedStorage(app);const before=snapshot(app),stored=[...app.storage];
    app.evaluate("const setItem=localStorage.setItem;let failed=false;localStorage.setItem=(key,value)=>{if(key===MAIN_ACCOUNTS_KEY&&!failed){failed=true;throw new Error('Kota')};setItem(key,value)};backup.vouchers=[];backup.subaccounts=[];backup.businessTitle='Yeni'");
    assert.equal(await app.evaluate('restoreFullBackup({text:async()=>JSON.stringify(backup)})'),false);
    assert.deepEqual(snapshot(app),before);assert.deepEqual([...app.storage],stored);assert.match(app.nodes.get('settingsMessage').textContent,/Önceki veriler korundu/);
  });

  test(`${variant}: dosya okunurken değişen kayıtlar eski yedekle ezilmez`,async()=>{
    const app=setup(variant);const text=JSON.stringify(app.json('backup'));
    assert.equal(await app.evaluate(`restoreFullBackup({text:async()=>{DB.vouchers[0].desc='Yeni değişiklik';return ${JSON.stringify(text)}}})`),false);
    assert.equal(app.evaluate('DB.vouchers[0].desc'),'Yeni değişiklik');assert.equal(app.evaluate('refreshed.length'),0);assert.equal(app.storage.size,0);
  });

  test(`${variant}: fiş sıralama tarih ve eski numarayı kullanır, tutar ve oluşturma zamanlarını korur`,()=>{
    const app=setup(variant);
    app.evaluate("DB.vouchers=[{...DB.vouchers[2],no:'9',date:'2026-02-01',createdAt:'2026-01-01T00:00:00Z'},{...DB.vouchers[1],no:'2',date:'2026-01-01',createdAt:'2026-01-04T00:00:00Z'},{...DB.vouchers[0],no:'10',date:'2026-01-01',createdAt:'2026-01-01T00:00:00Z'}];const original=JSON.parse(JSON.stringify(DB.vouchers));FORM_DIRTY=true");
    const original=app.json('original');assert.equal(app.evaluate('sortSettingsVouchers()'),true);
    const ordered=app.json('DB.vouchers');assert.deepEqual(ordered.map(v=>v.no),['1','2','3']);
    for(const [index,source] of [original[1],original[2],original[0]].entries())assert.deepEqual({...ordered[index],no:source.no},source);
    assert.equal(app.evaluate('refreshed[0]'),'');assert.deepEqual(JSON.parse(app.storage.get('bmuhasebe_v2_vouchers_only')).vouchers,ordered);
  });

  test(`${variant}: sıralama aynı oluşturma zamanlı fişlerden ekranda yüklü olanı izler`,()=>{
    const app=setup(variant);
    app.evaluate("DB.vouchers[0].createdAt=DB.vouchers[1].createdAt;DB.vouchers[0].no='20';CURRENT_VOUCHER_ORIGINAL_KEY='2026-01-01|20';FORM_DIRTY=false;let lists=0;showVoucherListModal=()=>lists++");
    assert.equal(app.evaluate('sortVouchersChronologicallyAndRenumber()'),true);
    assert.equal(app.evaluate('refreshed[0]'),'2026-01-01|1');assert.equal(app.evaluate('lists'),1);
  });

  test(`${variant}: sıralama iptal veya saklama hatasında numaraları ve taslağı değiştirmez`,()=>{
    const app=setup(variant),before=snapshot(app);
    app.evaluate('FORM_DIRTY=true;confirm=()=>false');assert.equal(app.evaluate('sortSettingsVouchers()'),false);
    app.evaluate("confirm=()=>true;localStorage.setItem=()=>{throw new Error('Kota')}");assert.equal(app.evaluate('sortSettingsVouchers()'),false);
    assert.deepEqual(snapshot(app),before);assert.equal(app.evaluate('FORM_DIRTY'),true);assert.equal(app.evaluate('refreshed.length'),0);
  });

  test(`${variant}: tüm fişleri silme planı ve ünvanı korur, yeni numara 1 olur`,()=>{
    const app=setup(variant);seedStorage(app);const before=snapshot(app);
    assert.equal(app.evaluate('clearAll()'),true);assert.deepEqual(app.json('DB.vouchers'),[]);
    assert.deepEqual(snapshot(app).slice(1),before.slice(1));assert.equal(app.evaluate('nextVoucherNo()'),'1');
    assert.equal(app.storage.get('bmuhasebe_v2_subaccounts'),JSON.stringify(before[2]));assert.equal(app.storage.get('bmuhasebe_v2_business_title'),before[3]);assert.equal(app.evaluate('refreshed.length'),1);
  });

  test(`${variant}: tüm fişleri silme iptal, saklama hatası ve boş kayıtta etkisizdir`,()=>{
    const app=setup(variant),before=snapshot(app);
    app.evaluate('confirm=()=>false;FORM_DIRTY=true');assert.equal(app.evaluate('clearAll()'),false);
    app.evaluate("confirm=()=>true;localStorage.setItem=()=>{throw new Error('Kota')}");assert.equal(app.evaluate('clearAll()'),false);
    assert.deepEqual(snapshot(app),before);assert.equal(app.evaluate('FORM_DIRTY'),true);assert.equal(app.evaluate('refreshed.length'),0);
    app.evaluate('DB.vouchers=[]');assert.equal(app.evaluate('clearAll()'),false);assert.equal(app.evaluate('sortSettingsVouchers()'),false);
  });
}
