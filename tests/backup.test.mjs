import test from 'node:test';
import assert from 'node:assert/strict';
import {runtime} from './support.mjs';

for (const variant of ['split','single']){
  test(`${variant}: yedek hatırlatıcısı giriş olmadan açılışta başlar ve tek zamanlayıcı kullanır`, () => {
    const app=runtime(variant);
    const previous=app.json('DB.vouchers');
    app.storage.set('bmuhasebe_user_info','eski ve artık kullanılmayan bilgi');
    app.storage.set('last_backup_at','2026-01-02T03:04:05.000Z');
    app.nodes.set('backupDataStatus',{textContent:''});
    app.evaluate(`const intervals=[];const classes=new Set();
      const promptNode={textContent:'',addEventListener(){},classList:{toggle(name,on){on?classes.add(name):classes.delete(name)}}};
      const originalGet=document.getElementById;
      document.getElementById=id=>id==='backupPrompt'?promptNode:originalGet(id);
      setInterval=(fn,delay)=>{intervals.push({fn,delay});return intervals.length};
      initBackupUI();initBackupUI();`);
    assert.equal(app.evaluate('intervals.length'),1);
    assert.equal(app.evaluate('intervals[0].delay'),30*60*1000);
    assert.equal(app.evaluate('BACKUP_STATE.lastBackupAt'),'2026-01-02T03:04:05.000Z');
    assert.equal(app.evaluate('buildBackupPromptState().visible'),false);
    app.evaluate('intervals[0].fn()');
    assert.equal(app.evaluate('classes.has("active")&&classes.has("blink")'),true);
    assert.match(app.evaluate('promptNode.textContent'),/yedek almayı unutmayınız/);
    assert.deepEqual(app.json('DB.vouchers'),previous);
    assert.equal(app.storage.get('bmuhasebe_user_info'),'eski ve artık kullanılmayan bilgi');
  });

  test(`${variant}: yedek dosya adı kullanıcı koduna veya adına bağlı değildir`, () => {
    const app=runtime(variant,false);
    app.storage.set('bmuhasebe_user_info',JSON.stringify({code:'muh99',name:'Eski Ad'}));
    assert.equal(app.evaluate('buildBackupFileName(new Date(2026,0,2,3,4,5))'),'Yedek_20260102_030405.tsv');
    assert.equal(app.evaluate('buildBackupFileName(new Date(2026,10,13,23,59,59))'),'Yedek_20261113_235959.tsv');
  });

  test(`${variant}: giriş olmadan yedek indirme verileri korur ve yedek zamanını yeniler`, () => {
    const app=runtime(variant);
    const original=app.json('DB.vouchers');
    app.evaluate(`let downloaded=null;
      downloadTSV=(content,name)=>{downloaded={content,name}};
      BACKUP_STATE.manualReminderActive=true;`);
    assert.equal(app.evaluate('manualBackupDownload()'),true);
    assert.equal(app.evaluate('downloaded.content'),app.evaluate('buildVouchersTSVContent()'));
    assert.match(app.evaluate('downloaded.name'),/^Yedek_\d{8}_\d{6}\.tsv$/);
    assert.equal(app.evaluate('BACKUP_STATE.manualReminderActive'),false);
    assert.equal(app.storage.get('last_backup_at'),'2026-11-13T09:00:00.000Z');
    assert.deepEqual(app.json('DB.vouchers'),original);
    assert.equal(app.storage.has('bmuhasebe_user_info'),false);
  });

  test(`${variant}: yedek hatırlatma bağlantısı giriş koşulu olmadan çalışır`, async () => {
    const app=runtime(variant);
    app.evaluate('let downloadCount=0;downloadTSV=()=>downloadCount++');
    await app.evaluate('handleBackupPromptClick()');
    assert.equal(app.evaluate('downloadCount'),1);
    assert.match(app.alerts.at(-1),/Manuel yedek indirildi/);
    assert.equal(app.storage.has('last_backup_at'),true);
  });
}
