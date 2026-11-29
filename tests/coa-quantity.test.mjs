import test from 'node:test';
import assert from 'node:assert/strict';
import {runtime} from './support.mjs';

for(const variant of ['split','single']){
  test(`${variant}: hesap planı miktarları alt hesapları tek kez kapsar ve para bakiyelerini korur`,()=>{
    const app=runtime(variant),before=app.json('[DB.vouchers,SUBACCOUNTS]');
    const balances=app.json('getCoaBalances()');
    assert.deepEqual(balances['153'],{debit:3000,credit:0,quantity:20,quantityBalance:20});
    assert.deepEqual(balances['153.01'],balances['153']);
    assert.deepEqual(balances['600'],{debit:0,credit:3000,quantity:15,quantityBalance:15});
    assert.deepEqual(balances['101'],{debit:0,credit:0,quantity:0,quantityBalance:0});
    for(const [code,balance] of Object.entries(balances)){
      const totals=app.json(`sumAccountFamilyTotals(${JSON.stringify(code)})`);
      assert.equal(balance.debit,totals.debit);assert.equal(balance.credit,totals.credit);
    }
    assert.deepEqual(app.json('[DB.vouchers,SUBACCOUNTS]'),before);assert.equal(app.storage.size,0);
  });

  test(`${variant}: miktar toplamı ve neti, borç/alacak yönü, iade ve çok seviyeli alt hesaplar`,()=>{
    const app=runtime(variant);
    app.evaluate(`SUBACCOUNTS.push({code:'153.01.01',name:'Alt stok'});
      DB.vouchers=[{lines:[
        {account:'153.01',debit:100,quantity:10},
        {account:'153.01.01',debit:50,quantity:5},
        {account:'153.01',credit:40,quantity:4},
        {account:'600.01',credit:100,quantity:8},
        {account:'600.01',debit:20,quantity:2},
        {account:'1530',debit:999,quantity:999},
        {account:'100',debit:1},
        {account:'320',debit:10,quantity:3}
      ]}]`);
    const before=app.json('DB.vouchers'),balances=app.json('getCoaBalances()');
    assert.deepEqual(balances['153'],{debit:150,credit:40,quantity:19,quantityBalance:11});
    assert.deepEqual(balances['153.01'],balances['153']);
    assert.deepEqual(balances['153.01.01'],{debit:50,credit:0,quantity:5,quantityBalance:5});
    assert.deepEqual(balances['600'],{debit:20,credit:100,quantity:10,quantityBalance:6});
    assert.equal(balances['320'].quantityBalance,-3);assert.equal(balances['100'].quantity,0);
    assert.deepEqual(app.json('DB.vouchers'),before);assert.equal(app.storage.size,0);
    app.evaluate('DB.vouchers=[]');assert.equal(app.evaluate("getCoaBalances()['153'].quantityBalance"),0);
  });
}
