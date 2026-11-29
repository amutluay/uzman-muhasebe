/* =============================
   HESAP PLANI PANELİ & BİNDİNG
   ============================= */

// Üst hesap seçimini her zaman güncel tut
function populateCoaParentSelect(preferCode = ''){
  const parentSel = document.getElementById('coaParent');
  if (!parentSel) return;

  const previous = parentSel.value;
  const options = buildAccountOptions();

  parentSel.innerHTML = '';
  if (!options.length){
    const empty = document.createElement('option');
    empty.value = '';
    empty.textContent = '(Hesap yok)';
    parentSel.appendChild(empty);
    return;
  }

  options.forEach(o=>{
    const op = document.createElement('option');
    op.value = o.code;
    op.textContent = o.label;
    parentSel.appendChild(op);
  });

  const preferred = [preferCode, previous].find(code => code && options.some(o=>o.code===code)) || '';
  if (preferred) parentSel.value = preferred;
}

// Tüm fiş satırlarındaki hesap input'larını güncelle (alt hesap eklendiğinde çağır)
function refreshAllAccountSelectElements(){
  refreshAccountOptionsCache();
  document.querySelectorAll('#voucherTable tbody input.account-input').forEach(input=>{
    const code = input.dataset.code || getAccountCodeFromInput(input);
    if (code && isValidAccountCode(code)) {
      setAccountInputCode(input, code);
    } else {
      input.value = '';
      input.dataset.code = '';
    }
  });

  // Hesap planı güncelleme dropdown'ını da güncelle
  populateCoaUpdateSelect();

  // Üst hesap select'ini güncelle
  populateCoaParentSelect(CURRENT_COA_SELECTED_CODE);

}

function highlightCoaListSelection(code, { ensureVisible=false } = {}){
  const list = document.getElementById('coaList');
  if (!list) return;

  const targetCode = (code || '').trim();
  list.querySelectorAll('.row').forEach(row=>{
    row.classList.toggle('coa-selected', !!targetCode && row.dataset.code === targetCode);
  });

  if (!targetCode) return;
  const row = list.querySelector(`.row[data-code="${targetCode}"]`);
  if (row && ensureVisible){
    row.scrollIntoView({ block:'center' });
  }
}

function ensureSelectedAccountVisibleInList(code){
  if (!code) return;
  const list = document.getElementById('coaList');
  const search = document.getElementById('coaSearch');
  if (!list || !search || !search.value) return;
  if (list.querySelector(`.row[data-code="${code}"]`)) return;
  search.value = '';
  renderCoaList();
}

function syncCoaSelection(code, { ensureVisible=false } = {}){
  const selectedCode = (code || '').trim();
  CURRENT_COA_SELECTED_CODE = selectedCode;

  const parentSel = document.getElementById('coaParent');
  if (parentSel){
    const hasOption = Array.from(parentSel.options).some(opt => opt.value === selectedCode);
    if (!parentSel.options.length || (selectedCode && !hasOption)){
      populateCoaParentSelect(selectedCode);
    }
    const afterPopulate = Array.from(parentSel.options).some(opt => opt.value === selectedCode);
    if (selectedCode && afterPopulate) parentSel.value = selectedCode;
  }

  const updateSelect = document.getElementById('coaUpdateSelect');
  if (updateSelect){
    const hasOption = Array.from(updateSelect.options).some(opt => opt.value === selectedCode);
    if (selectedCode && hasOption) updateSelect.value = selectedCode;
    if (!selectedCode) updateSelect.value = '';
  }

  const nameInput = document.getElementById('coaUpdateName');
  if (nameInput){
    if (selectedCode){
      const account = getAllAccountsFlat().find(acc => acc.code === selectedCode);
      nameInput.value = account ? account.name : '';
    } else {
      nameInput.value = '';
    }
  }

  if (selectedCode) LAST_USED_ACCOUNT = selectedCode;

  if (ensureVisible && selectedCode) ensureSelectedAccountVisibleInList(selectedCode);
  highlightCoaListSelection(selectedCode, { ensureVisible });
}

function showCoaPanel(){ 
  // Üst hesap select'ini doldur
  const parentSel = document.getElementById('coaParent');
  const prevParent = parentSel ? parentSel.value : '';
  populateCoaParentSelect(CURRENT_COA_SELECTED_CODE || prevParent || LAST_USED_ACCOUNT);

  const updateSel = document.getElementById('coaUpdateSelect');
  const initialSelection = CURRENT_COA_SELECTED_CODE || (updateSel ? updateSel.value : '') || prevParent || LAST_USED_ACCOUNT;
  if (initialSelection) syncCoaSelection(initialSelection, { ensureVisible:false });
  if (!initialSelection) highlightCoaListSelection('', { ensureVisible:false });

  activateWorkspaceTab('btnAccounts');
}

function getCoaBalances(){
  // Hesap bakiyelerini hesapla (hiyerarşik toplama ile)
  const accounts = getAllAccountsFlat();
  const directBalances = {}; // Doğrudan hareket olan hesaplar
  const hierarchicalBalances = {}; // Hiyerarşik toplamlar dahil

  // Önce doğrudan hareketleri topla
  DB.vouchers.forEach(v => {
    (v.lines || []).forEach(ln => {
      const code = ln.account;
      if (!directBalances[code]) directBalances[code] = { debit: 0, credit: 0, quantity: 0, quantityBalance: 0 };
      directBalances[code].debit += toNum(ln.debit);
      directBalances[code].credit += toNum(ln.credit);
      const quantity = toNum(ln.quantity);
      directBalances[code].quantity += quantity;
      const side = getAccMeta(code).side;
      if (toNum(ln.debit) > 0) directBalances[code].quantityBalance += side === 'B' ? quantity : side === 'A' ? -quantity : 0;
      else if (toNum(ln.credit) > 0) directBalances[code].quantityBalance += side === 'A' ? quantity : side === 'B' ? -quantity : 0;
    });
  });

  // Hiyerarşik bakiyeleri hesapla
  function calculateHierarchicalBalance(accountCode) {
    if (hierarchicalBalances[accountCode] !== undefined) {
      return hierarchicalBalances[accountCode];
    }

    // Doğrudan bakiye
    const direct = directBalances[accountCode] || { debit: 0, credit: 0, quantity: 0, quantityBalance: 0 };
    let totalDebit = direct.debit;
    let totalCredit = direct.credit;
    let totalQuantity = direct.quantity;
    let totalQuantityBalance = direct.quantityBalance;

    // Alt hesapların bakiyelerini ekle
    accounts.forEach(acc => {
      if (acc.code !== accountCode && acc.code.startsWith(accountCode + '.')) {
        // Bu hesap, accountCode'un doğrudan alt hesabı mı kontrol et
        const parts = acc.code.split('.');
        const parentParts = accountCode.split('.');
        if (parts.length === parentParts.length + 1) {
          const childBalance = calculateHierarchicalBalance(acc.code);
          totalDebit += childBalance.debit;
          totalCredit += childBalance.credit;
          totalQuantity += childBalance.quantity;
          totalQuantityBalance += childBalance.quantityBalance;
        }
      }
    });

    hierarchicalBalances[accountCode] = { debit: totalDebit, credit: totalCredit, quantity: totalQuantity, quantityBalance: totalQuantityBalance };
    return hierarchicalBalances[accountCode];
  }

  accounts.forEach(acc => calculateHierarchicalBalance(acc.code));
  return hierarchicalBalances;
}

function renderCoaList(){
  const q = slugTR(document.getElementById('coaSearch').value || '');
  const box = document.getElementById('coaList');
  box.innerHTML = '';

  // Başlık satırı ekle
  const headerRow = document.createElement('div');
  headerRow.className = 'coa-header';
  headerRow.innerHTML = `
    <div class="coa-col-code">Kod</div>
    <div class="coa-col-name">Hesap Adı</div>
    <div class="coa-col-balance">Bakiye</div>
    <div class="coa-col-side">B/A</div>
    <div class="coa-col-quantity" data-coa-detail hidden title="Kayıtlı hareketlerdeki miktarların toplamı">Miktar</div>
    <div class="coa-col-quantity-balance" data-coa-detail hidden title="Hesabın normal yönüne göre net miktar">Miktar Bakiye</div>
    <div class="coa-col-reverse">Ters Bakiye</div>
  `;
  box.appendChild(headerRow);

  const balances = getCoaBalances();

  getAllAccountsFlat().forEach(acc => {
    const depth = acc.code.split('.').length - 1;
    const isMainAccount = depth === 0;
    
    // Hiyerarşik bakiye hesapla
    const balance = balances[acc.code];
    const diff = balance.debit - balance.credit;
    const actualSide = diff >= 0 ? 'B' : 'A';
    const balanceAmount = Math.abs(diff);
    
    // Ters bakiye kontrolü
    const expectedSide = acc.side;
    const isReversed = expectedSide && expectedSide !== actualSide && balanceAmount > 0;

    // Dal işareti ile görsel hiyerarşi (1 seviye için 1, torunlar için 2)
    const branch = depth === 0 ? '' : `${'↳'.repeat(Math.min(depth, 2))} `;
    
    const row = document.createElement('div');
    row.className = 'row indent-' + Math.min(depth, 3);
    
    // Mizanla aynı beyaz veri satırları ve normal kalınlıkta sayılar.
    if (isMainAccount) {
      row.style.backgroundColor = '#fff';
      row.style.color = '#000';
      row.style.fontWeight = '400';
    } else {
      row.style.backgroundColor = '#fff';
      row.style.color = '#2563eb';
    }
    
    // Ters bakiye varsa pembe fon
    if (isReversed) {
      row.style.backgroundColor = '#fce7f3';
    }
    
    row.innerHTML = `
      <div class="coa-col-code" title="${escapeHTML(acc.code)}">${escapeHTML(branch + acc.code)}</div>
      <div class="coa-col-name" title="${escapeHTML(acc.name)}">${escapeHTML(acc.name)}</div>
      <div class="coa-col-balance">${balanceAmount > 0 ? fmt(balanceAmount) : '0,00'}</div>
      <div class="coa-col-side">${balanceAmount > 0 ? actualSide : '-'}</div>
      <div class="coa-col-quantity" data-coa-detail hidden>${fmtNoZero(balance.quantity)}</div>
      <div class="coa-col-quantity-balance" data-coa-detail hidden>${fmtNoZero(balance.quantityBalance)}</div>
      <div class="coa-col-reverse">${isReversed ? 'ters bakiye' : ''}</div>
    `;
    row.dataset.code = acc.code;

    row.addEventListener('click', () => {
      syncCoaSelection(acc.code, { ensureVisible:false });
    });

    row.addEventListener('dblclick', () => {
      syncCoaSelection(acc.code, { ensureVisible:true });
    });
    
    const hay = slugTR(acc.code + ' ' + acc.name);
    if (!q || hay.includes(q)) box.appendChild(row);
  });
  highlightCoaListSelection(CURRENT_COA_SELECTED_CODE, { ensureVisible:false });
  updateCoaDetails();
}

function updateCoaDetails(){
  const list = document.getElementById('coaList');
  if (!list) return;
  const show = !!document.getElementById('coaShowDetails')?.checked;
  list.classList.toggle('coa-with-quantity', show);
  list.querySelectorAll('[data-coa-detail]').forEach(cell => { cell.hidden = !show; });
  updateCoaColumnWidths();
}

function updateCoaColumnWidths(){
  const list = document.getElementById('coaList');
  const context = document.createElement('canvas').getContext('2d');
  if (!list || !context) return;
  const sample = list.querySelector('.row .coa-col-balance') || list.querySelector('.coa-header');
  const style = getComputedStyle(sample);
  context.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
  const widthFor = (selector, minimum) => Array.from(list.querySelectorAll(selector))
    .reduce((width, cell) => Math.max(width, context.measureText(cell.textContent.trim().replace(/\d/g, '0')).width + 19), minimum);
  list.style.setProperty('--coa-code-width', `${Math.ceil(widthFor('.row .coa-col-code', 58))}px`);
  list.style.setProperty('--coa-balance-width', `${Math.ceil(widthFor('.row .coa-col-balance', 70))}px`);
  if (list.classList.contains('coa-with-quantity')){
    list.style.setProperty('--coa-quantity-width', `${Math.ceil(widthFor('.row .coa-col-quantity', 64))}px`);
    list.style.setProperty('--coa-quantity-balance-width', `${Math.ceil(widthFor('.row .coa-col-quantity-balance', 110))}px`);
  }
}

function setCoaMsg(text, type='info'){
  const el = document.getElementById('coaMsg');
  if (!el) { if(text) alert(text); return; }
  el.className = '';
  el.textContent = '';
  if (!text) return;
  let cls = 'alert ';
  if (type === 'success') cls += 'alert-success';
  else if (type === 'error') cls += 'alert-error';
  else cls += 'alert-info';
  const icon = document.createElement('i');
  icon.textContent = type === 'success' ? '✓' : (type === 'error' ? '⚠' : 'ℹ');
  const span = document.createElement('span');
  span.textContent = String(text);
  el.className = cls;
  el.setAttribute('role', type === 'error' ? 'alert' : 'status');
  el.replaceChildren(icon, span);
}

function toggleCoaPastePanel(force){
  const panel = document.getElementById('coaPastePanel');
  if (!panel) return;
  const willShow = typeof force === 'boolean' ? force : !panel.classList.contains('show');
  panel.classList.toggle('show', willShow);
  if (willShow){
    const ta = document.getElementById('coaPasteInput');
    if (ta){
      ta.focus();
      ta.select();
    }
  }
}

function parsePastedCoa(raw){
  const lines = String(raw || '').replace(/\r/g,'').split('\n').map(l=>l.trim()).filter(Boolean);
  const seen = new Set();
  const items = [];
  lines.forEach(line=>{
    let code = '';
    let name = '';
    if (line.includes('\t')){
      const parts = line.split('\t');
      code = (parts[0] || '').trim();
      name = parts.slice(1).join(' ').trim();
    } else {
      const m = line.match(/^(\S+)\s+(.*)$/);
      if (m){
        code = m[1].trim();
        name = m[2].trim();
      }
    }
    if (!code || !name) return;
    code = code.replace(/\s+/g,'');
    if (!/^\d{3}(?:\.\d{2,3})+$/.test(code)) return;
    const root = code.slice(0,3);
    if (!ACCOUNTS.some(a => a.code === root)) return;
    if (seen.has(code)) return;
    if (ACCOUNTS.some(a => a.code === code)) return;
    seen.add(code);
    items.push({ code, name });
  });
  return items;
}

function applyPastedCoa(){
  const ta = document.getElementById('coaPasteInput');
  const raw = ta ? ta.value : '';
  if (!raw || !raw.trim()){
    alert('Lütfen hesap listesi yapıştırın.');
    return;
  }
  const items = parsePastedCoa(raw);
  if (!items.length){
    setCoaMsg('Geçerli alt hesap bulunamadı. Kodları ve adları kontrol edin.', 'error');
    return;
  }
  const existing = new Set([
    ...ACCOUNTS.map(a=>a.code),
    ...(Array.isArray(SUBACCOUNTS) ? SUBACCOUNTS.map(sa=>sa.code) : [])
  ]);
  const added = [];
  const skipped = [];
  items.forEach(it=>{
    if (existing.has(it.code)) { skipped.push({code:it.code, reason:'Zaten var'}); return; }
    const parent = splitAncestors(it.code)[0] || it.code.slice(0,3);
    if (!accountExistsInPlan(parent)) { skipped.push({code:it.code, reason:'Üst hesap bulunamadı'}); return; }
    if (hasAnyPostingFor(parent)) { skipped.push({code:it.code, reason:'Üst hesapta işlem var'}); return; }
    added.push(it);
    existing.add(it.code);
  });
  if (!added.length){
    const msg = skipped.length ? 'Uygun yeni alt hesap bulunamadı. (Üst hesap hareketi veya tekrarlar nedeniyle atlandı.)' : 'Uygun alt hesap bulunamadı.';
    setCoaMsg(msg, 'error');
    return;
  }
  SUBACCOUNTS.push(...added);
  saveSubaccounts();
  renderCoaList();
  refreshAllAccountSelectElements();
  const info = skipped.length ? ` (${skipped.length} satır atlandı.)` : '';
  setCoaMsg(`${added.length} adet alt hesap eklendi.${info}`, 'success');
  if (ta) ta.value = '';
  toggleCoaPastePanel(false);
}

function clearPastedCoa(){
  const ta = document.getElementById('coaPasteInput');
  if (ta){
    ta.value = '';
    ta.focus();
  }
}

// Alt hesap ekleme
function onCoaAdd(){
  const parent = document.getElementById('coaParent').value.trim();
  const suffix = document.getElementById('coaSuffix').value.trim();
  const name   = document.getElementById('coaName').value.trim();

  if (!parent){ alert('Üst hesap seçin.'); return; }
  if (!/^\d{2}$/.test(suffix)){ alert('Alt kod 2 haneli olmalıdır (ör. 01).'); return; }
  if (!name){ alert('Alt hesap adı zorunludur.'); return; }

  const validParent = canCreateSubUnder(parent);
  if (!validParent.ok){ alert(validParent.reason); return; }

  const newCode = parent + '.' + suffix;
  if (!/^\d{3}(?:\.\d{2})+$/.test(newCode)){
    alert('Kod biçimi geçersiz. Örn: 100.01 veya 100.01.02'); return;
  }
  const exists = getAllAccountsFlat().some(a=> a.code === newCode);
  if (exists){ alert('Bu hesap kodu zaten var.'); return; }

  SUBACCOUNTS.push({ code:newCode, name });
  saveSubaccounts();

  document.getElementById('coaSuffix').value = '';
  document.getElementById('coaName').value = '';

  renderCoaList();
  showCoaPanel(); // parent listesi de yenilensin
  refreshAllAccountSelectElements();

  syncCoaSelection(newCode, { ensureVisible:true });
  // Art arda aynı üst hesaba alt hesap eklemeyi sürdür.
  document.getElementById('coaParent').value = parent;
}

// Hesap güncelleme dropdown'ını doldur
function populateCoaUpdateSelect(){
  const updateSelect = document.getElementById('coaUpdateSelect');
  if (!updateSelect) return;
  const previousValue = updateSelect.value;
  
  updateSelect.innerHTML = '';
  
  // Boş seçenek ekle
  const emptyOption = document.createElement('option');
  emptyOption.value = '';
  emptyOption.textContent = 'Hesap Seçin';
  updateSelect.appendChild(emptyOption);
  
  // Tüm hesapları ekle
  getAllAccountsFlat().forEach(acc => {
    const option = document.createElement('option');
    option.value = acc.code;
    // Hiyerarşik görünüm için girinti ekle
    const depth = acc.code.split('.').length - 1;
    const indent = depth ? ' '.repeat(depth) : ''; // Unicode em space for better alignment
    option.textContent = `${indent}${acc.code} - ${acc.name}`;
    updateSelect.appendChild(option);
  });

  const preferred = CURRENT_COA_SELECTED_CODE || previousValue;
  const hasPreferred = preferred && Array.from(updateSelect.options).some(opt => opt.value === preferred);
  updateSelect.value = hasPreferred ? preferred : '';
  syncCoaSelection(updateSelect.value, { ensureVisible:false });
}

// Hesap adı güncelleme
function onCoaUpdate(){
  const selectEl = document.getElementById('coaUpdateSelect');
  const fallbackCode = CURRENT_COA_SELECTED_CODE || '';
  const code = (selectEl ? selectEl.value : '').trim() || fallbackCode.trim();
  if (selectEl && code && selectEl.value !== code && [...selectEl.options].some(o=>o.value===code)) {
    selectEl.value = code;
  }
  const newName = document.getElementById('coaUpdateName').value.trim();
  
  if (!code) { 
    alert('Lütfen güncellenecek bir hesap seçin.'); 
    return; 
  }
  
  if (!newName) { 
    alert('Lütfen yeni bir hesap adı girin.'); 
    return; 
  }
  
  // Ana hesap mı alt hesap mı kontrol et
  const isMainAccount = /^\d{3}$/.test(code);
  let updated = false;
  
  if (isMainAccount) {
    // Ana hesap güncelleme
    const account = ACCOUNTS.find(a => a.code === code);
    if (account) {
      account.name = newName;
      saveMainAccounts();
      updated = true;
    }
  } else {
    // Alt hesap güncelleme
    const index = SUBACCOUNTS.findIndex(sa => sa.code === code);
    if (index !== -1) {
      SUBACCOUNTS[index].name = newName;
      saveSubaccounts();
      updated = true;
    }
  }
  
  if (updated) {
    // UI'yi güncelle
    renderCoaList();
    refreshAllAccountSelectElements();
    document.getElementById('coaUpdateName').value = '';
    alert(`Hesap adı güncellendi: ${code} - ${newName}`);
  } else {
    alert('Hesap bulunamadı.');
  }
}

// Hesap silme kontrolü
function canDeleteAccount(code){
  if (!code) return { ok:false, reason:'Lütfen silinecek bir hesap seçin.' };
  const isMainCode = /^\d{3}$/.test(code);
  if (isMainCode) return { ok:false, reason:'Ana hesaplar silinemez.' };
  const isSub = SUBACCOUNTS.some(sa => sa.code === code);
  if (!isSub) return { ok:false, reason:'Silinecek hesap bulunamadı veya alt hesap seçilmedi.' };
  const totals = sumAccountFamilyTotals(code);
  const hasMovement = toNum(totals.debit) > 0 || toNum(totals.credit) > 0;
  if (hasMovement) return { ok:false, reason:'İşlem gören hesap silinemez.' };
  if (accountHasChildren(code)) return { ok:false, reason:'Alt hesapları olan hesap silinemez. Önce alt hesapları kaldırın.' };
  return { ok:true };
}

// Hesap silme
function onCoaDelete(){
  const selectEl = document.getElementById('coaUpdateSelect');
  const fallbackCode = CURRENT_COA_SELECTED_CODE || '';
  const code = (selectEl ? selectEl.value : '').trim() || fallbackCode.trim();
  if (selectEl && code && selectEl.value !== code && [...selectEl.options].some(o=>o.value===code)) {
    selectEl.value = code;
  }
  const check = canDeleteAccount(code);
  if (!check.ok){
    alert(check.reason);
    return;
  }
  const confirmed = confirm('Bu hesabı silmek istediğinize emin misiniz?');
  if (!confirmed) return;
  const idx = SUBACCOUNTS.findIndex(sa => sa.code === code);
  if (idx === -1){
    alert('Hesap bulunamadı.');
    return;
  }
  SUBACCOUNTS.splice(idx, 1);
  saveSubaccounts();
  CURRENT_COA_SELECTED_CODE = '';
  document.getElementById('coaUpdateName').value = '';
  renderCoaList();
  refreshAllAccountSelectElements();
  alert(`Hesap silindi: ${code}`);
}

// Hesap seçildiğinde mevcut adı göster
function onCoaUpdateSelectChange(){
  const code = document.getElementById('coaUpdateSelect').value;
  syncCoaSelection(code, { ensureVisible:true });
}

function onCoaParentChange(){
  const code = document.getElementById('coaParent').value;
  syncCoaSelection(code, { ensureVisible:true });
}

// Olay bağlama ve ilk yükleme
function initSubaccountsUI(){
  // Kaydedilmiş ana ve alt hesapları yükle
  loadMainAccounts();
  loadSubaccounts();

  const s = document.getElementById('coaSearch');
  if (s) s.addEventListener('input', renderCoaList);
  document.getElementById('coaShowDetails')?.addEventListener('change', updateCoaDetails);

  const addBtn = document.getElementById('coaAdd');
  if (addBtn) addBtn.addEventListener('click', onCoaAdd);
  
  // Hesap güncelleme butonu ve select değişimi
  const updateBtn = document.getElementById('coaUpdate');
  if (updateBtn) updateBtn.addEventListener('click', onCoaUpdate);
  const deleteBtn = document.getElementById('coaDelete');
  if (deleteBtn) deleteBtn.addEventListener('click', onCoaDelete);
  const pasteToggle = document.getElementById('btnCoaPasteToggle');
  if (pasteToggle) pasteToggle.addEventListener('click', ()=> toggleCoaPastePanel());
  const pasteClose = document.getElementById('coaPasteClose');
  if (pasteClose) pasteClose.addEventListener('click', ()=> toggleCoaPastePanel(false));
  const pasteApply = document.getElementById('coaPasteApply');
  if (pasteApply) pasteApply.addEventListener('click', applyPastedCoa);
  const pasteClear = document.getElementById('coaPasteClear');
  if (pasteClear) pasteClear.addEventListener('click', clearPastedCoa);
  
  const updateSelect = document.getElementById('coaUpdateSelect');
  if (updateSelect) updateSelect.addEventListener('change', onCoaUpdateSelectChange);
  const parentSelect = document.getElementById('coaParent');
  if (parentSelect) parentSelect.addEventListener('change', onCoaParentChange);

  // Sayfa açılır açılmaz fiş satırındaki select'lerin ve rapor select'inin
  // alt hesapları da görmesi için bir kez yenile
  refreshAllAccountSelectElements();
}

// DOM yüklendiğinde başlat
document.addEventListener('DOMContentLoaded', initSubaccountsUI);

