import test from 'node:test';
import assert from 'node:assert/strict';
import {runtime} from './support.mjs';

for (const variant of ['split','single']){
  test(`${variant}: mizan ekstresi kaldırılan Raporlar alanı olmadan kendi tarihlerini kullanır`,()=>{
    const app=runtime(variant),before=app.json('DB.vouchers');
    app.evaluate("let opened=[];openReportInNewTab=(title,html)=>opened.push({title,html})");
    app.nodes.get('mzFrom').value='2026-01-03';app.nodes.get('mzTo').value='2026-01-03';
    app.evaluate("openMizanAccount('153.01')");
    let report=app.json('opened.at(-1)');
    assert.equal(report.title,'Hesap Ekstresi');assert.match(report.html,/2\.000,00/);assert.doesNotMatch(report.html,/1\.000,00/);
    assert.match(report.html,/data-voucher-key="2026-01-03\|3"/);
    app.nodes.set('mzFromMonth',{value:'2'});app.nodes.set('mzToMonth',{value:'2'});
    app.evaluate("openMizanAccount('153.01')");assert.match(app.evaluate('opened.at(-1).html'),/Hareket bulunamadı/);
    app.nodes.set('mzMonthlyRange',{value:'1'});
    app.evaluate("openMizanAccount('153.01')");report=app.json('opened.at(-1)');
    assert.match(report.html,/1\.000,00/);assert.match(report.html,/2\.000,00/);assert.match(report.html,/3\.000,00/);
    app.evaluate("openMizanAccount('')");assert.equal(app.evaluate('opened.length'),3);
    assert.deepEqual(app.json('DB.vouchers'),before);assert.equal(app.storage.size,0);
  });

  test(`${variant}: fiş yazdırma Raporlar düğmelerinden bağımsız iki biçimde çalışır`,()=>{
    const app=runtime(variant),before=app.json('DB.vouchers');let onChange;
    const selector={value:'',addEventListener:(event,handler)=>{assert.equal(event,'change');onChange=handler;}};
    app.nodes.set('voucherPrintSelect',selector);app.nodes.set('v_select',{value:'2026-01-02|2'});
    app.evaluate("let opened=[];openReportInNewTab=(title,html)=>opened.push({title,html});bindVoucherPrintSelect()");
    for (const mode of ['detailed','main']){
      selector.value=mode;onChange({target:selector});assert.equal(selector.value,'');
      const report=app.json('opened.at(-1)');
      assert.match(report.title,mode==='detailed'?/Detaylı Fiş Yazdır \(2\)/:/Ana Hesap Fiş Yazdır \(2\)/);
      assert.match(report.html,/1\.200,00/);assert.match(report.html,mode==='detailed'?/153\.01/:/153\./);
    }
    app.nodes.get('v_select').value='';selector.value='main';onChange({target:selector});
    assert.equal(app.evaluate('opened.length'),2);assert.match(app.alerts.at(-1),/fiş seçip/);
    assert.deepEqual(app.json('DB.vouchers'),before);assert.equal(app.storage.size,0);
  });
}
