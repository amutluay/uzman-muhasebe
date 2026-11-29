import test from 'node:test';
import assert from 'node:assert/strict';
import {runtime} from './support.mjs';
import {statementNodes} from './statement-support.mjs';

for (const variant of ['split','single']){
  test(`${variant}: mizan bağlantısı ekstre sekmesinde mizan tarihlerini kullanır`,()=>{
    const app=runtime(variant),before=app.json('DB.vouchers');
    statementNodes(app);
    app.evaluate("let opened=[];activateWorkspaceTab=id=>{opened.push(id);renderAccountStatementPanel()};window.open=()=>{throw Error('Yeni pencere açılmamalı')}");
    app.nodes.get('mzFrom').value='2026-01-03';app.nodes.get('mzTo').value='2026-01-03';
    app.evaluate("openMizanAccount('153.01')");
    let report=app.nodes.get('accountStatementContent').innerHTML;
    assert.equal(app.evaluate('opened.at(-1)'),'tab-account-statement');assert.match(report,/2\.000,00/);assert.doesNotMatch(report,/1\.000,00/);
    assert.match(report,/data-statement-voucher="2026-01-03\|3"/);
    app.nodes.set('mzFromMonth',{value:'2'});app.nodes.set('mzToMonth',{value:'2'});
    app.evaluate("openMizanAccount('153.01')");assert.match(app.nodes.get('accountStatementContent').innerHTML,/hareket bulunamadı/);
    app.nodes.set('mzMonthlyRange',{value:'1'});
    app.evaluate("openMizanAccount('153.01')");report=app.nodes.get('accountStatementContent').innerHTML;
    assert.match(report,/1\.000,00/);assert.match(report,/2\.000,00/);assert.match(report,/3\.000,00/);
    app.evaluate("openMizanAccount('')");assert.equal(app.evaluate('opened.length'),3);
    assert.deepEqual(app.json('DB.vouchers'),before);assert.equal(app.storage.size,0);
  });
}
