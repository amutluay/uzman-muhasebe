import test from 'node:test';
import assert from 'node:assert/strict';
import { runtime } from './support.mjs';

// Gerçek hesaplama, hata ve toplam akışı; yalnızca satır oluşturmanın DOM sınırı taklit edilir.
function vatRuntime(variant, debit, credit, desc = 'Kaynak açıklaması') {
  const app = runtime(variant, false);
  for (const id of ['v_msg', 'v_tdb', 'v_tcr', 'v_tqty']) app.nodes.set(id, { textContent: '' });
  app.evaluate(`
    function testRow(values) {
      const inputs = values.map((value, index) => ({value, dataset:index === 0 ? {code:value} : {}, focus(){}, select(){}}));
      return {children:inputs.map(input=>({querySelector:()=>input})), classList:{remove(){},add(){}}};
    }
    const source = testRow(['770', ${JSON.stringify(debit)}, ${JSON.stringify(credit)}, '7', ${JSON.stringify(desc)}]);
    const following = testRow(['500', '', '1000', '', 'Diğer satır']);
    const rows = [source, following];
    document.querySelectorAll = selector => selector === '#voucherTable tbody tr' ? rows : [];
    addVoucherRow = (line, after) => {
      const row = testRow([line.account, line.debit ? fmt(line.debit) : '', line.credit ? fmt(line.credit) : '', line.quantity, line.desc]);
      rows.splice(rows.indexOf(after)+1, 0, row);
      return row;
    };
    showAccSelectError = message => alert(message);
  `);
  return app;
}

for (const variant of ['split', 'single']) {
  for (const [side, account] of [['debit', '191'], ['credit', '391']]) {
    for (const [rate, expected] of [[1, 1.23], [10, 12.35], [20, 24.69]]) {
      test(`${variant}: ${side} %${rate} KDV, altına ekleme, açıklama ve toplamlar`, () => {
        const debit = side === 'debit' ? '123,45' : '';
        const credit = side === 'credit' ? '123,45' : '';
        const app = vatRuntime(variant, debit, credit);
        assert.equal(app.evaluate(`addVoucherVatRow(source, ${rate}) === rows[1]`), true);
        assert.deepEqual(app.json(`rows.map(row=>row.children.map(cell=>cell.querySelector().value))`), [
          ['770', debit, credit, '7', 'Kaynak açıklaması'],
          [account, side === 'debit' ? expected.toLocaleString('tr-TR', { minimumFractionDigits: 2 }) : '',
            side === 'credit' ? expected.toLocaleString('tr-TR', { minimumFractionDigits: 2 }) : '', '', 'Kaynak açıklaması'],
          ['500', '', '1000', '', 'Diğer satır'],
        ]);
        assert.equal(app.nodes.get('v_tdb').textContent, side === 'debit' ? (123.45 + expected).toLocaleString('tr-TR', { minimumFractionDigits: 2 }) : '0,00');
        assert.equal(app.nodes.get('v_tcr').textContent, side === 'credit' ? (1123.45 + expected).toLocaleString('tr-TR', { minimumFractionDigits: 2 }) : '1.000,00');
        assert.equal(app.nodes.get('v_tqty').textContent, '7,00');
        assert.equal(app.evaluate('FORM_DIRTY'), true);
        assert.equal(app.evaluate('DB.vouchers.length'), 0);
        assert.equal(app.storage.size, 0, 'KDV ekleme otomatik kaydetmemeli.');
      });
    }
  }

  test(`${variant}: kuruş yuvarlama ve Türkçe/ABD para biçimleri`, () => {
    const app = runtime(variant, false);
    for (const [text, rate, expected] of [
      ['123,45', 10, 12.35], ['0,15', 10, 0.02], ['1,49', 1, 0.01], ['1,50', 1, 0.02],
      ['1.234,56', 20, 246.91], ['1,234.56', 20, 246.91], ['1234.56', 20, 246.91],
      ['0,05', 20, 0.01], ['1,00', 1, 0.01],
    ]) {
      assert.equal(app.evaluate(`buildVoucherVatLine(${JSON.stringify(text)}, '', '', ${rate}).debit`), expected);
    }
    assert.equal(app.evaluate(`buildVoucherVatLine('10', '', '', 10).desc`), '');
  });

  test(`${variant}: hatalı, boş, çift taraflı ve kuruş altı tutarlarda satır eklenmez`, () => {
    for (const [debit, credit, rate] of [
      ['', '', 10], ['10', '20', 10], ['10', '0', 10], ['abc', '', 10], ['', 'NaN', 20],
      ['Infinity', '', 1], ['-100', '', 10], ['0', '', 20], ['12,345', '', 10],
      ['1.23,45', '', 20], ['1e3', '', 10], ['9007199254740992', '', 10],
      ['0,99', '', 1], ['', '0,09', 10], ['0,04', '', 20], ['10', '', 5],
    ]) {
      const app = vatRuntime(variant, debit, credit);
      assert.equal(app.evaluate(`addVoucherVatRow(source, ${rate})`), null);
      assert.equal(app.evaluate('rows.length'), 2);
      assert.equal(app.alerts.length, 1);
      assert.equal(app.evaluate('FORM_DIRTY'), false);
      assert.equal(app.storage.size, 0);
    }
  });

  for (const [debit, credit, account] of [['100', '', '191'], ['', '100', '391']]) {
    test(`${variant}: ${account} hesabı yoksa hata gösterilir ve satır eklenmez`, () => {
      const app = vatRuntime(variant, debit, credit);
      app.evaluate(`ACCOUNTS = ACCOUNTS.filter(account=>account.code !== '${account}');`);
      assert.equal(app.evaluate('addVoucherVatRow(source, 20)'), null);
      assert.match(app.alerts[0], new RegExp(account + '.*bulunamadı'));
      assert.equal(app.evaluate('rows.length'), 2);
    });
  }

  for (const [side, root] of [['debit', '191'], ['credit', '391']]) {
    for (const [rate, amount] of [[1, '1,23'], [10, '12,35'], [20, '24,69']]) {
      test(`${variant}: ${root} alt hesapları varsa %${rate} için oran alt hesabı seçilir`, () => {
        for (const hasMovement of [false, true]) {
          const app = vatRuntime(variant, side === 'debit' ? '123,45' : '', side === 'credit' ? '123,45' : '');
          app.evaluate(`SUBACCOUNTS = [1,10,20].map(rate=>({code:'${root}.'+String(rate).padStart(2,'0'),name:'KDV'}));
            DB.vouchers = ${hasMovement ? `[{lines:[{account:'${root}.01',debit:20,credit:0}]}]` : '[]'};`);
          assert.equal(app.evaluate(`addVoucherVatRow(source, ${rate}) === rows[1]`), true);
          assert.deepEqual(app.json('rows[1].children.map(cell=>cell.querySelector().value)'),
            [`${root}.${String(rate).padStart(2, '0')}`, side === 'debit' ? amount : '', side === 'credit' ? amount : '', '', 'Kaynak açıklaması']);
          assert.equal(app.alerts.length, 0);
          assert.equal(app.storage.size, 0);
        }
      });
    }

    test(`${variant}: ${root} altında başka alt hesap varken oran alt hesabı eksikse satır eklenmez`, () => {
      for (const rate of [10, 20]) {
        const app = vatRuntime(variant, side === 'debit' ? '100' : '', side === 'credit' ? '100' : '');
        app.evaluate(`SUBACCOUNTS = [{code:'${root}.01',name:'KDV %1'}]`);
        assert.equal(app.evaluate(`addVoucherVatRow(source, ${rate})`), null);
        assert.match(app.alerts[0], new RegExp(`${root}\\.${rate}.*bulunamadı`));
        assert.equal(app.evaluate('rows.length'), 2);
        assert.equal(app.evaluate('FORM_DIRTY'), false);
        assert.equal(app.storage.size, 0);
      }
    });

    test(`${variant}: diğer KDV ailesindeki alt hesaplar ${root} ana hesap seçimini etkilemez`, () => {
      const app = vatRuntime(variant, side === 'debit' ? '100' : '', side === 'credit' ? '100' : '');
      const otherRoot = root === '191' ? '391' : '191';
      app.evaluate(`SUBACCOUNTS = [{code:'${otherRoot}.20',name:'KDV %20'}]`);
      assert.equal(app.evaluate('addVoucherVatRow(source, 20) === rows[1]'), true);
      assert.equal(app.evaluate('rows[1].children[0].querySelector().value'), root);
    });
  }

  test(`${variant}: ana hesapta hareket varsa alt hesap kısıtı ve pasif fiş korunur`, () => {
    const app = vatRuntime(variant, '100', '');
    app.evaluate(`SUBACCOUNTS = [{code:'191.20',name:'KDV %20'}];
      DB.vouchers = [{lines:[{account:'191',debit:20,credit:0}]}]`);
    assert.equal(app.evaluate('addVoucherVatRow(source, 20)'), null);
    assert.match(app.alerts[0], /ana hesabında kayıt/);
    app.evaluate('READONLY_MODE = true');
    assert.equal(app.evaluate('addVoucherVatRow(source, 20)'), null);
    assert.equal(app.evaluate('rows.length'), 2);
    assert.equal(app.alerts.length, 1);
    assert.equal(app.storage.size, 0);
  });

  test(`${variant}: maske geçersiz girişleri KDV için geçerli hale getirmez`, () => {
    const app = runtime(variant, false);
    app.evaluate(`recalcVoucherTotals = ()=>{}; markDirty = ()=>{};
      const events = {};
      const input = {value:'', addEventListener(type, handler){events[type]=handler}};
      attachMoneyMask(input, null);`);
    for (const value of ['-100', 'abc123', '12,345', 'Infinity']) {
      app.evaluate(`input.value = ${JSON.stringify(value)}; events.input({target:input}); events.blur({target:input});`);
      assert.equal(app.evaluate('input.vatAmountInvalid'), true, value);
    }
    app.evaluate(`input.value = '123,45'; events.input({target:input}); events.blur({target:input});`);
    assert.equal(app.evaluate('input.vatAmountInvalid'), false);
    assert.equal(app.evaluate('input.value'), '123,45');
    const guarded = vatRuntime(variant, '123,45', '');
    guarded.evaluate('source.children[1].querySelector().vatAmountInvalid = true');
    assert.equal(guarded.evaluate('addVoucherVatRow(source, 10)'), null);
    assert.match(guarded.alerts[0], /Geçersiz tutar/);
    assert.equal(guarded.evaluate('rows.length'), 2);
  });
}
