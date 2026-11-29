  // ---------- "Kalanı Dengele" (odak satır öncelikli + akıllı hedef) ----------
function pickPreferredAccount(rows){
  if (LAST_USED_ACCOUNT && ACCOUNTS.some(a=>a.code===LAST_USED_ACCOUNT)) return LAST_USED_ACCOUNT;
  for(let i=rows.length-1;i>=0;i--){
    const input = rows[i].children[0].querySelector('input.account-input');
    const acc = input?.dataset.code || getAccountCodeFromInput(input) || '';
    if (acc) return acc;
  }
  const order = ['191','100','320','600','120','153','500'];
  for(const code of order){
    if (ACCOUNTS.some(a=>a.code===code)) return code;
  }
  return ACCOUNTS[0]?.code || '';
  }

  function balanceRemaining(){
    const rows = [...document.querySelectorAll('#voucherTable tbody tr')];
    if(rows.length<1) return;

    const totals = rows.reduce((a,r)=>{
      a.d += toNum(r.children[1].querySelector('input').value);
      a.c += toNum(r.children[2].querySelector('input').value);
      return a;
    },{d:0,c:0});

    const diff = +(totals.d - totals.c).toFixed(2); // + ise alacak yaz, - ise borç yaz
    if(Math.abs(diff) < 0.01){ recalcVoucherTotals(); return; }

    const needCredit = diff > 0; // Borç > Alacak → Alacak tarafına yaz
    const amountStr = fmt(Math.abs(diff));

    const preferredAcc = pickPreferredAccount(rows);

    // 1) Odak satır boşsa önce onu doldur
  const fr = CURRENT_VOUCHER_ROW && CURRENT_VOUCHER_ROW.isConnected ? CURRENT_VOUCHER_ROW : null;
  if (fr && fr.closest('#voucherTable tbody')){
    const accSel = fr.children[0].querySelector('input.account-input');
    const drEl   = fr.children[1].querySelector('input');
    const crEl   = fr.children[2].querySelector('input');

    const drV = toNum(drEl.value);
    const crV = toNum(crEl.value);

    if (drV===0 && crV===0){
      if (!accSel.value) {
        const chk = canPostToAccount(preferredAcc);
        if (chk.ok) setAccountInputCode(accSel, preferredAcc);
        else showAccSelectError(chk.reason);
      }
      if(needCredit){ crEl.value = amountStr; drEl.value = ''; }
      else         { drEl.value = amountStr; crEl.value = ''; }
      if (accSel.value) LAST_USED_ACCOUNT = accSel.dataset.code || getAccountCodeFromInput(accSel) || accSel.value;
      markDirty();
      recalcVoucherTotals();
      return;
    }
  }

    // 2) Tercihli hesapla boş satır bul
    let targetRow = null;
  for(let i=rows.length-1; i>=0; i--){
    const r = rows[i];
    const accInput = r.children[0].querySelector('input.account-input');
    const acc = accInput?.dataset.code || getAccountCodeFromInput(accInput) || '';
    const dr = toNum(r.children[1].querySelector('input').value);
    const cr = toNum(r.children[2].querySelector('input').value);
    if(acc === preferredAcc && dr===0 && cr===0){ targetRow = r; break; }
  }

    // 3) Yoksa yeni satır ekle (tercihli hesapla)
    if(!targetRow){
      addVoucherRow({account: preferredAcc});
      const all = document.querySelectorAll('#voucherTable tbody tr');
      targetRow = all[all.length-1];
    }

    const drEl = targetRow.children[1].querySelector('input');
    const crEl = targetRow.children[2].querySelector('input');

    if(needCredit){ crEl.value = amountStr; drEl.value = ''; }
    else         { drEl.value = amountStr; crEl.value = ''; }

    markDirty();
    recalcVoucherTotals();
  }
  
// ---------- ŞABLONLAR (Dropdown) ----------
function normalizeSmmMethod(raw){
  const v = (raw || '').toString().trim().toUpperCase();
  if (v === '1' || v.includes('FIFO')) return 'FIFO';
  if (v === '2' || v.includes('LIFO')) return 'LIFO';
  if (v === '3' || v.includes('AOM') || v.includes('AĞIRLIKLI') || v.includes('AGIRLIKLI')) return 'AOM';
  return '';
}

function collectSmmStockAccounts(){
  return getSMMAccountChoices({side:'debit'}).filter(account=>/^153(?:\.|$)/.test(account.code)).map(account=>account.code);
}
function smmTemplateExpenseAccounts(stockCode){
  const mainOnly=stockCode==='153';
  return getAllAccountsFlat().filter(account=>(mainOnly?/^62\d$/:/^621(?:\.|$)/).test(account.code) && (mainOnly || !accountHasChildren(account.code)) && canPostToAccount(account.code).ok);
}
function smmTemplateDefaultExpense(stockCode){
  const codes=smmTemplateExpenseAccounts(stockCode).map(account=>account.code);
  const matching='621'+String(stockCode || '').slice(3);
  return codes.includes(matching)?matching:codes.includes('621')?'621':stockCode==='153'?(codes[0] || ''):'';
}
function smmTemplateSalesAccounts(stockCode,{from='',to=''}={}){
  const product=smmProductKey(stockCode,{});
  return getSMMAccountChoices({side:'credit',from,to}).filter(account=>/^60[012](?:\.|$)/.test(account.code) && smmProductKey(account.code,{})===product);
}
function smmTemplateDefaults(){
  const value=(id,fallback)=>document.getElementById(id)?.value || fallback;
  return {inventory:value('smmInventory','periodic'),method:value('smmValuation','AOM'),from:value('smmFrom',''),to:value('smmTo','')};
}
function buildSmmTemplateDraft(selection){
  const {stockCode,salesCode,costAccount,inventory='periodic',method='AOM',from='',to=''}=selection;
  if(!/^153(?:\.|$)/.test(stockCode || '') || !/^60[012](?:\.|$)/.test(salesCode || '')) throw new Error('Stok ve satış hesaplarını seçin.');
  const mainOnly=stockCode==='153' && /^60[012]$/.test(salesCode);
  if(!(mainOnly?/^62\d$/:/^621(?:\.|$)/).test(costAccount || '') || !accountExistsInPlan(costAccount)) throw new Error(mainOnly?'Hesap planından 62 ile başlayan uygun bir ana maliyet hesabı seçin.':'Hesap planından uygun bir 621 maliyet hesabı seçin.');
  for(const code of [stockCode,costAccount]){
    // Ana hesap modunda tanımlı ama kullanılmamış alt hesaplar engel değildir.
    if(!accountExistsInPlan(code) || (!mainOnly && accountHasChildren(code))) throw new Error(`${code} için kayıt yapılabilir bir hesap seçin.`);
    const check=canPostToAccount(code);if(!check.ok) throw new Error(check.reason);
  }
  const report=calculateSMM({name:getAccName(stockCode) || stockCode,inputAccounts:[stockCode],outputAccounts:[salesCode],inputSide:'debit',outputSide:'credit',inventory,valuation:method,from,to,openingMode:'history',outputNature:'auto',overrides:{...SMM_STATE.overrides}});
  if(!report.reliable) throw new Error(report.issues.filter(issue=>issue.severity==='error').map(issue=>issue.message).slice(0,3).join(' '));
  if(report.saleCost==null || report.saleCost<=0 || report.outputQ<=0) throw new Error('Seçilen dönem için fişe aktarılabilecek satış maliyeti yok. Hesapları, tarihleri ve miktar bilgilerini kontrol edin.');
  const amount=report.saleCost/100,soldQty=report.outputQ/SMM_SCALE;
  const desc=`Satılan Mal Maliyeti (${stockCode} · ${inventory==='periodic'?'Aralıklı':'Sürekli'} ${method})`;
  return {report,amount,soldQty,desc,lines:[{account:costAccount,debit:amount,desc},{account:stockCode,credit:amount,quantity:soldQty,desc}]};
}
function smmTemplateVoucherState(){
  return JSON.stringify({voucher:collectVoucher(),raw:[...document.querySelectorAll('#voucherTable tbody input')].map(input=>[input.value,input.dataset.code || '']),readonly:READONLY_MODE,key:CURRENT_VOUCHER_ORIGINAL_KEY});
}
async function applySmmTemplate(){
  const selector=document.getElementById('tplSelect');
  const source=JSON.stringify(DB.vouchers),form=smmTemplateVoucherState();
  try {
    const selection=await showSmmSelectionDialog({stocks:collectSmmStockAccounts(),...smmTemplateDefaults()});
    if(!selection) return;
    if(READONLY_MODE || source!==JSON.stringify(DB.vouchers) || form!==smmTemplateVoucherState()) throw new Error('Fiş veya kaynak kayıtlar pencere açıkken değişti. Şablonu yeniden açıp kontrol edin.');
    const draft=buildSmmTemplateDraft(selection);
    document.querySelector('#voucherTable tbody').innerHTML='';
    document.getElementById('v_desc').value=draft.desc;
    draft.lines.forEach(line=>addVoucherRow(line));
    mirrorVoucherDescToLineDescriptions(draft.desc);
    markDirty();recalcVoucherTotals();CURRENT_VOUCHER_ROW=null;
  } catch(error){alert(error.message || 'Satılan mal maliyeti fişe aktarılamadı.');}
  finally {if(selector)selector.value='';}
}
function showSmmSelectionDialog({stocks=[],inventory='periodic',method='AOM',from='',to=''}={}){
  return new Promise(resolve=>{
    const existing=document.getElementById('smmSelectModal');
    if(existing) existing.querySelector('[data-smm-template-cancel]')?.click();
    const previousFocus=document.activeElement;
    const backdrop=document.createElement('div');backdrop.id='smmSelectModal';backdrop.className='modal-backdrop show';
    const card=document.createElement('div');card.className='modal-card smm-template-dialog';
    card.setAttribute('role','dialog');card.setAttribute('aria-modal','true');card.setAttribute('aria-labelledby','smmTemplateTitle');card.setAttribute('aria-describedby','smmTemplateHelp');
    card.innerHTML=`<div class="modal-head smm-template-head"><h3 id="smmTemplateTitle">Satılan Mal Maliyeti</h3><button type="button" data-smm-template-cancel aria-label="Pencereyi kapat">×</button></div>
      <div class="modal-body smm-template-body"><p id="smmTemplateHelp" class="muted">SMM stok kartıyla aynı hesaplama kullanılır. Tutarı kontrol edip fişe aktarın.</p>
      <div class="smm-template-grid"><label>Envanter Yöntemi<select id="smmTemplateInventory"><option value="perpetual">Sürekli Envanter Yöntemi</option><option value="periodic">Aralıklı Envanter Yöntemi</option></select></label><label>Stok Değerleme Yöntemi<select id="smmTemplateMethod"><option value="FIFO">FIFO – İlk Giren İlk Çıkar</option><option value="LIFO">LIFO – Son Giren İlk Çıkar</option><option value="AOM">AOM – Ağırlıklı Ortalama Maliyet</option></select></label>
      <label>Stok Giriş Hesabı · Borç<select id="smmTemplateStock"></select></label><label>Satış Hesabı · Alacak<select id="smmTemplateSales"></select></label></div>
      <div class="smm-template-dates"><label>Başlangıç Tarihi<input id="smmTemplateFrom" type="date" /></label><label>Bitiş Tarihi<input id="smmTemplateTo" type="date" /></label><label>Maliyet Hesabı · Borç<select id="smmTemplateExpense"></select></label></div>
      <div id="smmTemplatePreview" class="smm-template-preview"></div><p id="smmTemplateMessage" class="smm-template-message" role="status" aria-live="polite"></p><p id="smmTemplateLifo" class="muted" hidden>LIFO eğitim ve karşılaştırma amaçlıdır.</p></div>
      <div class="modal-foot smm-template-foot"><span class="muted">Fişe aktarılır; otomatik kaydedilmez.</span><button type="button" data-smm-template-cancel>İptal</button><button type="button" class="primary" id="smmTemplateApply">Fişe Aktar</button></div>`;
    const field=id=>card.querySelector('#smmTemplate'+id);
    field('Inventory').value=inventory;field('Method').value=method;field('From').value=from;field('To').value=to;
    const stockOptions=getSMMAccountChoices({side:'debit',from,to}).filter(account=>stocks.includes(account.code));
    const option=account=>`<option value="${escapeHTML(account.code)}">${escapeHTML(account.code)} · ${escapeHTML(account.name)} — ${smmQuantity(account.q)} / ${smmMoney(account.value)} TL</option>`;
    field('Stock').innerHTML=stockOptions.map(option).join('') || '<option value="">Miktarlı stok hesabı bulunamadı</option>';
    const preferredStock=[...SMM_STATE.input].find(code=>stockOptions.some(account=>account.code===code));
    if(preferredStock)field('Stock').value=preferredStock;
    function refreshExpenses(){
      const stockCode=field('Stock').value;
      field('Expense').innerHTML='<option value="">Maliyet hesabı seçin</option>'+smmTemplateExpenseAccounts(stockCode).map(account=>`<option value="${escapeHTML(account.code)}">${escapeHTML(account.code)} · ${escapeHTML(account.name)}</option>`).join('');
      field('Expense').value=smmTemplateDefaultExpense(stockCode);
    }
    function refreshSales(){
      const old=field('Sales').value;
      const candidates=smmTemplateSalesAccounts(field('Stock').value,{from:field('From').value,to:field('To').value});
      field('Sales').innerHTML=candidates.map(option).join('') || '<option value="">Eşleşen miktarlı satış hesabı yok</option>';
      const preferred=[old,...SMM_STATE.output,'600'+field('Stock').value.slice(3)].find(code=>candidates.some(account=>account.code===code));
      if(preferred)field('Sales').value=preferred;
    }
    const selection=()=>({stockCode:field('Stock').value,salesCode:field('Sales').value,costAccount:field('Expense').value,inventory:field('Inventory').value,method:field('Method').value,from:field('From').value,to:field('To').value});
    function refreshStockTotals(){
      const selected=field('Stock').value;
      field('Stock').innerHTML=getSMMAccountChoices({side:'debit',from:field('From').value,to:field('To').value}).filter(account=>stocks.includes(account.code)).map(option).join('') || '<option value="">Miktarlı stok hesabı bulunamadı</option>';
      if(selected)field('Stock').value=selected;
    }
    function update(){
      const preview=field('Preview'),message=field('Message'),apply=field('Apply');
      field('Lifo').hidden=field('Method').value!=='LIFO';message.textContent='';apply.disabled=true;
      try {
        const draft=buildSmmTemplateDraft(selection());
        preview.innerHTML=`<div><span>Çıkış Miktarı</span><strong>${smmQuantity(draft.report.outputQ)}</strong></div><div><span>Satılan Malın Maliyeti</span><strong>${smmMoney(draft.report.saleCost)} TL</strong></div><div><span>Kalan Stok Değeri</span><strong>${smmMoney(draft.report.value)} TL</strong></div>`;
        message.textContent=draft.report.issues.map(issue=>issue.message).join(' ');apply.disabled=false;
      } catch(error){preview.innerHTML='';message.textContent=error.message || 'Maliyet hesaplanamadı.';}
    }
    refreshExpenses();refreshSales();update();
    const close=result=>{backdrop.remove();previousFocus?.focus?.();resolve(result);};
    card.querySelectorAll('[data-smm-template-cancel]').forEach(button=>button.addEventListener('click',()=>close(null)));
    field('Apply').addEventListener('click',()=>{update();if(!field('Apply').disabled)close(selection());});
    card.addEventListener('change',event=>{
      if(event.target===field('Stock')){refreshExpenses();refreshSales();}
      if([field('From'),field('To')].includes(event.target)){refreshStockTotals();refreshSales();}
      update();
    });
    card.addEventListener('input',event=>{if(event.target.type==='date'){refreshStockTotals();refreshSales();update();}});
    backdrop.addEventListener('click',event=>{if(event.target===backdrop)close(null);});
    card.addEventListener('keydown',event=>{
      if(event.key==='Escape'){event.preventDefault();event.stopPropagation();close(null);}
      if(event.key==='Tab'){
        const controls=[...card.querySelectorAll('input,select,button')].filter(control=>!control.disabled);
        const first=controls[0],last=controls[controls.length-1];
        if(event.shiftKey && document.activeElement===first){event.preventDefault();last?.focus();}
        if(!event.shiftKey && document.activeElement===last){event.preventDefault();first?.focus();}
      }
    });
    backdrop.appendChild(card);document.body.appendChild(backdrop);setTimeout(()=>field('Stock').focus(),0);
  });
}

function calculateSMMFromAllVouchers({ purchaseCode = '153', salesCode = '600', method = 'FIFO' } = {}){
  const purchases = [];
  const sales = [];

  (DB.vouchers || []).forEach(v=>{
    const isoDate = ymd(v.date);
    (v.lines || []).forEach((ln, idx)=>{
      const acc = String(ln.account || '');
      const qty = Math.max(0, toNum(ln.quantity));
      if (acc === purchaseCode){
        const amt = toNum(ln.debit);
        if (amt > 0 && qty > 0){
          purchases.push({ qty, amount: amt, isoDate, no: v.no, _idx: idx });
        }
      }
      if (acc === salesCode){
        const amt = toNum(ln.credit);
        if (amt > 0 && qty > 0){
          sales.push({ qty, amount: amt });
        }
      }
    });
  });

  const sum = arr => arr.reduce((s,it)=>({ qty: s.qty + it.qty, amt: s.amt + it.amount }), { qty:0, amt:0 });
  const pTot = sum(purchases);
  const sTot = sum(sales);
  const soldQty = Math.max(0, sTot.qty);

  if (pTot.qty <= 0 || soldQty <= 0) return { amount: 0, soldQty };

  const lots = purchases
    .map((it, idx)=>({ ...it, _idx: idx, unit: it.amount / it.qty, noNum: Number(it.no) || 0, iso: it.isoDate || '' }))
    .sort((a,b)=> a.iso.localeCompare(b.iso) || a.noNum - b.noNum || a._idx - b._idx)
    .map(it=>({ qty: it.qty, unit: it.unit, noNum: it.noNum, iso: it.iso, _idx: it._idx }));

  const cloneLots = arr => arr.map(l=>({ ...l }));

  function endingByFIFO(){
    const ls = cloneLots(lots);
    let need = soldQty;
    for(let i=0; i<ls.length && need>0; i++){
      const take = Math.min(ls[i].qty, need);
      ls[i].qty -= take;
      need -= take;
    }
    return ls.filter(l=>l.qty>0);
  }

  function endingByLIFO(){
    const ls = cloneLots(lots);
    let need = soldQty;
    for(let i=ls.length-1; i>=0 && need>0; i--){
      const take = Math.min(ls[i].qty, need);
      ls[i].qty -= take;
      need -= take;
    }
    return ls.filter(l=>l.qty>0);
  }

  const sumLayers = layers => layers.reduce((s,l)=>({ qty: s.qty + l.qty, amt: s.amt + (l.qty * l.unit) }), { qty:0, amt:0 });
  const fifoEnd = sumLayers(endingByFIFO());
  const lifoEnd = sumLayers(endingByLIFO());
  const avgPrice = pTot.qty > 0 ? (pTot.amt / pTot.qty) : 0;
  const aomQty = Math.max(0, pTot.qty - soldQty);
  const aomEndAmt = aomQty * avgPrice;

  const methodKey = method === 'LIFO' ? 'LIFO' : (method === 'AOM' ? 'AOM' : 'FIFO');
  const endingAmt = methodKey === 'FIFO' ? fifoEnd.amt : (methodKey === 'LIFO' ? lifoEnd.amt : aomEndAmt);
  const smmAmount = Math.max(0, pTot.amt - endingAmt);

  return { amount: smmAmount, soldQty };
}

function applyTemplateByKey(key){
  // Pasif fişte çalışmasın
  if (READONLY_MODE){
    alert('Bu fiş pasif. Şablon kullanmak için "Fişi Güncelle" ile düzenlemeyi açın.');
    document.getElementById('tplSelect').value = '';
    return;
  }

  if (key === 'smm') return applySmmTemplate();

  const tbody = document.querySelector('#voucherTable tbody');
  tbody.innerHTML = '';

  if (key === 'purchaseInv'){
    // Alış Faturası
    const base = randomThousandBetween(50000, 100000); // 50.000–100.000
    const kdvAmount = base * 0.20;
    const totalAmount = base + kdvAmount;
    const quantity = randomIntBetween(400, 500);

    addVoucherRow({ account: '153', debit: base, quantity: quantity, desc: 'mal alış faturası' });
    addVoucherRow({ account: '191', debit: kdvAmount, desc: 'mal alış faturası KDV' });
    addVoucherRow({ account: '320', credit: totalAmount, desc: 'mal alış faturası toplam' });

    document.getElementById('v_desc').value = 'Alış Faturası';
  }
  else if (key === 'salesInv'){
    // Satış Faturası
    const base = randomThousandBetween(50000, 100000); // 50.000–100.000
    const kdvAmount = base * 0.20;
    const totalAmount = base + kdvAmount;
    const quantity = randomIntBetween(300, 400);

    addVoucherRow({ account: '120', debit: totalAmount, desc: 'satış faturası toplam' });
    addVoucherRow({ account: '600', credit: base, quantity: quantity, desc: 'satış faturası' });
    addVoucherRow({ account: '391', credit: kdvAmount, desc: 'satış faturası KDV' });

    document.getElementById('v_desc').value = 'Satış Faturası';
  }
  else if (key === 'gider'){
    // Gider Faturası
    const base = randomThousandBetween(10000, 50000); // 10.000–50.000, 1000'in katı
    const kdv  = base * 0.20;
    const toplam = base + kdv;

    addVoucherRow({ account:'770', debit: base,   desc:'gider faturası' });
    addVoucherRow({ account:'191', debit: kdv,    desc:'gider faturası KDV' });
    addVoucherRow({ account:'329', credit: toplam,desc:'gider faturası toplam' });

    document.getElementById('v_desc').value = 'Gider Faturası';
  }
  else if (key === 'tahsil'){
    // Müşteriden Tahsilat
    const tutar = randomThousandBetween(10000, 50000);

    addVoucherRow({ account:'102', debit: tutar,  desc:'müşteriden tahsilat' });
    addVoucherRow({ account:'120', credit: tutar, desc:'müşteriden tahsilat' });

    document.getElementById('v_desc').value = 'Müşteriden Tahsilat';
  }
  else if (key === 'odeme'){
    // Satıcıya Ödeme
    const tutar = randomThousandBetween(10000, 50000);

    addVoucherRow({ account:'320', debit: tutar,  desc:'satıcıya ödeme' });
    addVoucherRow({ account:'102', credit: tutar, desc:'satıcıya ödeme' });

    document.getElementById('v_desc').value = 'Satıcıya Ödeme';
  }
  else if (key === 'kredi'){
    // Kredi Kullanımı — mevcut davranış korunur: 102 borç / 300 alacak
    const tutar = randomThousandBetween(10000, 50000);

    addVoucherRow({ account:'102', debit: tutar,  desc:'kredi kullanımı' });
    addVoucherRow({ account:'300', credit: tutar, desc:'kredi kullanımı' });

    document.getElementById('v_desc').value = 'Kredi Kullanımı';
  }
  else if (key === 'demirbas'){
    // Demirbaş Alımı
    const tutar = randomThousandBetween(10000, 50000);

    addVoucherRow({ account:'255', debit: tutar,  desc:'demirbaş alımı' });
    addVoucherRow({ account:'329', credit: tutar, desc:'demirbaş alımı' });

    document.getElementById('v_desc').value = 'Demirbaş Alımı';
  }
  else if (key === 'banka2kasa'){
    // Bankadan Kasaya
    const tutar = randomThousandBetween(10000, 50000);

    addVoucherRow({ account:'100', debit: tutar,  desc:'bankadan kasaya' });
    addVoucherRow({ account:'102', credit: tutar, desc:'bankadan kasaya' });

    document.getElementById('v_desc').value = 'Bankadan Kasaya';
  }
  else if (key === 'kdvKahsup'){
    const EPS = 0.005;
    const round2 = (val) => Math.round((Number(val) + Number.EPSILON) * 100) / 100;
    const lines = [];

    ['391', '191', '190'].forEach(root=>{
      const balances = collectAccountFamilyBalances(root);
      balances.forEach(item=>{
        const net = round2(item.balance);
        if (Math.abs(net) < EPS) return;
        const amount = round2(Math.abs(net));
        if (net > 0){
          lines.push({ account: item.account, credit: amount, desc: `KDV Kahsup ${item.account} ters kayıt` });
        } else {
          lines.push({ account: item.account, debit: amount, desc: `KDV Kahsup ${item.account} ters kayıt` });
        }
      });
    });

    let td = lines.reduce((sum, line)=> sum + toNum(line.debit), 0);
    let tc = lines.reduce((sum, line)=> sum + toNum(line.credit), 0);

    if (Math.abs(td - tc) > EPS){
      const diff = round2(Math.abs(td - tc));
      if (td > tc){
        const acc360 = pickPostableAccountForFamily('360');
        if (!acc360){
          alert('KDV Kahsup için 360 hesap ailesinde uygun kayıt hesabı bulunamadı.');
          document.getElementById('tplSelect').value = '';
          return;
        }
        lines.push({ account: acc360, credit: diff, desc: 'KDV Kahsup fark dengeleme (360)' });
      } else {
        const preferred190 = lines
          .map(line=>String(line.account || ''))
          .filter(code=> code === '190' || code.startsWith('190.'));
        const acc190 = pickPostableAccountForFamily('190', preferred190);
        if (!acc190){
          alert('KDV Kahsup için 190 hesap ailesinde uygun kayıt hesabı bulunamadı.');
          document.getElementById('tplSelect').value = '';
          return;
        }
        lines.push({ account: acc190, debit: diff, desc: 'KDV Kahsup fark dengeleme (190)' });
      }
    }

    const finalLines = lines.filter(line => toNum(line.debit) > 0 || toNum(line.credit) > 0);
    if (finalLines.length < 2){
      alert('KDV Kahsup için kapatılacak bakiye bulunamadı.');
      document.getElementById('tplSelect').value = '';
      return;
    }

    finalLines.forEach(line=> addVoucherRow(line));
    document.getElementById('v_desc').value = 'KDV Kahsup';
  }
  else if (key === 'ucretTahakkuk'){
    // Ücret Tahakkuku Asgari Ücret
    const asgariUcret = 33030.00;
    const round2 = (val) => Math.round((Number(val) + Number.EPSILON) * 100) / 100;

    const kisiSayisi = prompt('Asgari ücretli sayısı belirtiniz:');
    if (!kisiSayisi || isNaN(kisiSayisi) || kisiSayisi <= 0) {
      alert('Geçerli bir çalışan sayısı giriniz.');
      document.getElementById('tplSelect').value = '';
      return;
    }
    const kisi = parseInt(kisiSayisi, 10);

    // Hesaplamalar (kuruşa yuvarlanmış)
    const brutRaw = asgariUcret * 1.1875 * kisi;
    const sgkKesintiler1Raw = asgariUcret * 0.1875 * kisi;
    const sgkKesintiler2Raw = asgariUcret * 0.15 * kisi;
    const netRaw = brutRaw - sgkKesintiler1Raw - sgkKesintiler2Raw;

    const brutUcret = round2(brutRaw);
    const sgkKesintiler1 = round2(sgkKesintiler1Raw);
    const sgkKesintiler2 = round2(sgkKesintiler2Raw);
    let netUcret = round2(netRaw);

    // Toplamların dengede kalması için olası 1 kuruş farkı net ücrete yansıt
    const diff = round2(brutUcret - (sgkKesintiler1 + sgkKesintiler2 + netUcret));
    if (Math.abs(diff) >= 0.01) {
      netUcret = round2(netUcret + diff);
    }

    // Fiş satırları
    addVoucherRow({ account:'770', debit: brutUcret, desc: kisi + ' çalışan için brüt ücret + işveren payları' });
    addVoucherRow({ account:'360', credit: 0, desc: kisi + ' çalışan için ödenecek net ücretler' });
    addVoucherRow({ account:'361', credit: sgkKesintiler1, desc: kisi + ' çalışan için işveren SGK payı' });
    addVoucherRow({ account:'361', credit: sgkKesintiler2, desc: kisi + ' çalışan için işçi SGK kesintisi' });
    addVoucherRow({ account:'335', credit: netUcret, desc: kisi + ' çalışan için ödenecek net ücretler' });

    document.getElementById('v_desc').value = kisi + ' çalışan için ücret tahakkuku';
  }

  mirrorVoucherDescToLineDescriptions(document.getElementById('v_desc')?.value || '');
  markDirty();
  recalcVoucherTotals();

  if (document.activeElement && typeof document.activeElement.blur === 'function') {
    document.activeElement.blur();
  }
  CURRENT_VOUCHER_ROW = null;

  // Seçimi sıfırla
  const sel = document.getElementById('tplSelect');
  if (sel) sel.value = '';
}



