import test from 'node:test';
import assert from 'node:assert/strict';
import { runtime, variants, fixture } from './support.mjs';

for (const variant of Object.keys(variants)) {
  test(`${variant}: Türkçe para girişleri, kuruş ve tarih dönüşümleri`, () => {
    const app = runtime(variant);
    assert.deepEqual(app.json(`[toNum('1.234,56'), toNum('1,234.56'), toNum('1234,56'),
      toNum('0,01'), toNum(''), fmt(1234.56), isoFromDMY('13.11.2026'), dmyFromISO('2026-11-13')]`),
    [1234.56, 1234.56, 1234.56, 0.01, 0, '1.234,56', '2026-11-13', '13.11.2026']);
  });

  test(`${variant}: alt hesap toplamları ve ana/alt hesap hareket kısıtları`, () => {
    const app = runtime(variant);
    assert.deepEqual(app.json(`[getAccountBalance('100'), getAccountBalance('153'),
      getAccountBalance('320'), sumAccountFamilyTotals('153'), getAccMeta('153.01').side,
      canPostToAccount('153').ok, canPostToAccount('153.01').ok, canCreateSubUnder('100').ok]`),
    [750, 3000, -3000, { debit: 3000, credit: 0 }, 'B', false, true, false]);
    app.evaluate(`DB.vouchers = [{lines:[{account:'153',debit:100,credit:0}]}]`);
    assert.equal(app.evaluate(`canPostToAccount('153.01').ok`), false);
  });

  test(`${variant}: FIFO, LIFO ve ağırlıklı ortalama maliyet`, () => {
    const app = runtime(variant);
    for (const [method, amount] of [['FIFO', 2000], ['LIFO', 2500], ['AOM', 2250]]) {
      assert.deepEqual(app.json(`calculateSMMFromAllVouchers({purchaseCode:'153.01',salesCode:'600.01',method:'${method}'})`),
        { amount, soldQty: 15 });
    }
  });

  test(`${variant}: yansıtma satırları ve tekrar yansıtmayı önleme`, () => {
    const app = runtime(variant);
    assert.deepEqual(app.json(`buildYansitmaTemplate().lines.map(l=>[l.account,l.debit,l.credit])`),
      [['632', 250, 0], ['771', 0, 250]]);
    app.evaluate(`DB.vouchers.push({lines:buildYansitmaTemplate().lines})`);
    assert.equal(app.evaluate('buildYansitmaTemplate()'), null);
  });

  test(`${variant}: dengesiz veya çift taraflı fişler kaydedilmez`, () => {
    const app = runtime(variant, false);
    assert.throws(() => app.evaluate(`upsertVoucher({date:'2026-01-01',no:'1',lines:[
      {account:'100',debit:100,credit:0},{account:'500',debit:0,credit:90}]})`), /dengede değil/);
    assert.throws(() => app.evaluate(`upsertVoucher({date:'2026-01-01',no:'1',lines:[
      {account:'100',debit:100,credit:10},{account:'500',debit:0,credit:90}]})`), /tek taraflı/);
    assert.equal(app.evaluate('DB.vouchers.length'), 0);
    assert.equal(app.storage.size, 0);
  });

  test(`${variant}: fiş tarihini değiştirerek güncelleme mükerrer kayıt üretmez`, () => {
    const app = runtime(variant, false);
    app.evaluate(`upsertVoucher(${JSON.stringify(fixture[0])})`);
    app.evaluate(`const updated = {...DB.vouchers[0], date:'2026-02-01', desc:'Güncellendi'};
      upsertVoucher(updated,'2026-01-01|1')`);
    assert.equal(app.evaluate('DB.vouchers.length'), 1);
    assert.equal(app.evaluate('DB.vouchers[0].date'), '2026-02-01');
    assert.equal(app.evaluate('DB.vouchers[0].createdAt'), fixture[0].createdAt);
    assert.equal(JSON.parse(app.storage.get('bmuhasebe_v2_vouchers_only')).vouchers.length, 1);
  });

  test(`${variant}: mevcut kayıtlar ve alt hesaplar aynı anahtarlardan yüklenir`, () => {
    const app = runtime(variant, false);
    app.storage.set('bmuhasebe_v2_vouchers_only', JSON.stringify({ vouchers: fixture }));
    app.storage.set('bmuhasebe_v2_subaccounts', JSON.stringify([{ code: '100.01', name: 'TL kasası' }]));
    app.evaluate('loadDB(); loadSubaccounts()');
    assert.deepEqual(app.json('DB.vouchers'), fixture);
    assert.equal(app.evaluate(`getAccMeta('100.01').name`), 'TL kasası');
  });

  test(`${variant}: eski fişlerin oluşturulma zamanı kararlı biçimde tamamlanır`, () => {
    const app = runtime(variant, false);
    app.evaluate(`DB.vouchers = [{date:'2026-01-01',no:'2',lines:[]},{date:'2026-01-01',no:'1',lines:[]}];
      ensureVoucherCreatedAt()`);
    assert.deepEqual(app.json('DB.vouchers.map(v=>v.createdAt)'),
      ['2026-01-01T00:00:00.001Z', '2026-01-01T00:00:00.000Z']);
    assert.equal(app.evaluate('ensureVoucherCreatedAt()'), false);
  });

  test(`${variant}: TSV fiş dışa/içe aktarımında tutar ve alt hesaplar korunur`, () => {
    const app = runtime(variant);
    // Bu test aktarım/veri katmanını çalıştırır; ekran yenilemeleri ayrı tarayıcı kontrolündedir.
    app.evaluate(`const exported = buildVouchersTSVContent(); DB.vouchers = [];
      refreshVoucherList = ()=>{}; renderMizan = ()=>{};
      importVouchersTSV({text:exported})`);
    const restored = app.json('DB.vouchers');
    assert.equal(restored.length, fixture.length);
    const withoutTime = (items) => items.map(({ createdAt, ...rest }) => rest);
    assert.deepEqual(withoutTime(restored), withoutTime(fixture));
    assert.match(app.alerts.at(-1), /Başarılı fiş: 6/);
  });
}

for (const expression of [
  "makeLedgerReportHTML('153.01')", 'makeIncomeReportHTML()',
  'makeVoucherDetailedHTML(DB.vouchers[1])', 'makeVoucherMainHTML(DB.vouchers[1])',
]) {
  test(`Rapor eşdeğerliği: ${expression}`, () => {
    const original = runtime('original').evaluate(expression);
    assert.ok(original.length > 100, 'Rapor boş olmamalı.');
    assert.equal(runtime('split').evaluate(expression), original);
    assert.equal(runtime('single').evaluate(expression), original);
  });
}

test('Rapor tarih filtresi örnek satışları kapsar veya dışarıda bırakır', () => {
  for (const variant of Object.keys(variants)) {
    const app = runtime(variant);
    assert.match(app.evaluate('makeIncomeReportHTML()'), /3\.000,00/);
    if (variant === 'original'){
      app.nodes.get('rpFrom').value = '2026-02-01';
      app.nodes.get('rpTo').value = '2026-02-28';
      assert.doesNotMatch(app.evaluate('makeIncomeReportHTML()'), /3\.000,00/);
    } else {
      assert.doesNotMatch(app.evaluate("makeIncomeReportHTML({from:parseDateInput('2026-02-01'),to:parseDateInput('2026-02-28')})"), /3\.000,00/);
    }
  }
});

// Eski ayrı pencere kaldırıldı; bilanço sekmesi ve toplu baskı aynı kaynak tutarları kullanır.
test('Ortak bilanço verileri orijinal hesap toplamlarıyla eşdeğerdir', () => {
  const originalHTML=runtime('original').evaluate('makeBalanceSheetReportHTML()');
  const original=JSON.parse(originalHTML.match(/const DATA = (\{[^\n]+\});/)[1]);
  for (const variant of ['split','single']){
    const data=runtime(variant).json('makeBalanceSheetReportHTML({dataOnly:true})');
    for (const key of Object.keys(data)) assert.deepEqual(data[key],original[key]);
  }
});
