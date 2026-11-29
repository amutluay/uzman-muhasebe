  // ------- Para girişi: canlı biçim (kuruş girişi için virgül desteği) -------
  function attachMoneyMask(el, peerToClear){
    
    function getCaretPosition(input) {
      if (!input) return 0;
      if (input.selectionStart !== undefined) {
        return input.selectionStart;
      }
      return 0;
    }

    function setCaretPosition(input, pos) {
      if (!input) return;
      if (input.setSelectionRange) {
        input.focus();
        input.setSelectionRange(pos, pos);
      }
    }

    el.addEventListener('focus', (e)=>{
      setTimeout(()=>{ 
        if(el.select) el.select(); 
      }, 0);
    });

    el.addEventListener('input', (e)=>{
      let raw = e.target.value;
      const caret = getCaretPosition(e.target);
      // Maske geçersiz metni temizlese de KDV işleminde sessizce tutar kabul etme.
      el.vatAmountInvalid = raw.trim() !== '' && readVoucherVatCents(raw) === null;
      
      // Sadece rakam, virgül ve noktaya izin ver
      let val = raw.replace(/[^\d,.]/g, '');
      
      // Birden fazla virgül veya nokta varsa sadece birini koru
      let commaCount = (val.match(/,/g) || []).length;
      let dotCount = (val.match(/\./g) || []).length;
      
      if (commaCount > 1) {
        // İlk virgülü koru, diğerlerini sil
        val = val.replace(/,/g, '');
        const firstCommaIndex = raw.indexOf(',');
        if (firstCommaIndex >= 0) {
          val = val.substring(0, firstCommaIndex) + ',' + val.substring(firstCommaIndex);
        }
      }
      
      if (dotCount > 1) {
        // İlk noktayı koru, diğerlerini sil
        val = val.replace(/\./g, '');
        const firstDotIndex = raw.indexOf('.');
        if (firstDotIndex >= 0) {
          val = val.substring(0, firstDotIndex) + '.' + val.substring(firstDotIndex);
        }
      }
      
      // Virgül ve nokta birlikte varsa, sadece birini koru (son giren)
      if (val.includes(',') && val.includes('.')) {
        const lastCommaIndex = val.lastIndexOf(',');
        const lastDotIndex = val.lastIndexOf('.');
        
        if (lastCommaIndex > lastDotIndex) {
          val = val.replace(/\./g, '');
        } else {
          val = val.replace(/,/g, '');
        }
      }
      
      e.target.value = val;
      
      // İmleç konumunu ayarla
      setCaretPosition(e.target, caret);
      
      if (peerToClear && toNum(val) > 0) peerToClear.value = '';

      recalcVoucherTotals();
      markDirty();
    });

    el.addEventListener('blur', (e)=>{
      if (el.value.trim() !== '') {
        el.vatAmountInvalid = el.vatAmountInvalid || readVoucherVatCents(el.value) === null;
        // Formatla: bindelik ayraçları ekle
        const num = toNum(el.value);
        el.value = fmt(num);
      }
    });

  }

// KDV için metni doğrudan tam sayı kuruşa çevir; kayan nokta ile para çarpma.
function readVoucherVatCents(raw){
  let text = String(raw ?? '').trim();
  if (/^\d+(?:[,.]\d{1,2})?$/.test(text)) {
    text = text.replace(',', '.');
  } else if (/^\d{1,3}(?:\.\d{3})+,\d{1,2}$/.test(text)) {
    text = text.replace(/\./g, '').replace(',', '.');
  } else if (/^\d{1,3}(?:,\d{3})+\.\d{1,2}$/.test(text)) {
    text = text.replace(/,/g, '');
  } else {
    return null;
  }
  const [whole, fraction = ''] = text.split('.');
  const cents = BigInt(whole) * 100n + BigInt(fraction.padEnd(2, '0'));
  return cents <= BigInt(Number.MAX_SAFE_INTEGER) ? cents : null;
}

function buildVoucherVatLine(debitText, creditText, desc, rate){
  if (![1, 10, 20].includes(rate)) throw new Error('Geçersiz KDV oranı.');
  const hasDebit = String(debitText ?? '').trim() !== '';
  const hasCredit = String(creditText ?? '').trim() !== '';
  if (hasDebit === hasCredit) {
    throw new Error('KDV eklemek için yalnızca borç veya yalnızca alacak alanını doldurun.');
  }
  const cents = readVoucherVatCents(hasDebit ? debitText : creditText);
  if (cents === null || cents <= 0n) {
    throw new Error('Geçerli, pozitif ve en fazla iki kuruş haneli bir tutar girin.');
  }
  const scaled = cents * BigInt(rate);
  if (scaled < 100n) throw new Error('Hesaplanan KDV 0,01 TL altında; satır eklenmedi.');
  const vatCents = (scaled + 50n) / 100n;
  const amount = Number(vatCents) / 100;
  return {
    account: hasDebit ? '191' : '391',
    debit: hasDebit ? amount : 0,
    credit: hasCredit ? amount : 0,
    quantity: '',
    desc: desc ?? ''
  };
}

function addVoucherVatRow(sourceTr, rate){
  if (READONLY_MODE) return null;
  const debit = sourceTr.children[1].querySelector('input');
  const credit = sourceTr.children[2].querySelector('input');
  try {
    if (debit.vatAmountInvalid || credit.vatAmountInvalid) {
      throw new Error('Geçersiz tutar. Borç veya alacak alanını yeniden girin.');
    }
    const line = buildVoucherVatLine(debit.value, credit.value,
      sourceTr.children[4].querySelector('input').value, rate);
    if (!accountExistsInPlan(line.account)) {
      throw new Error(`${line.account} hesabı hesap planında bulunamadı; KDV satırı eklenmedi.`);
    }
    if (accountHasChildren(line.account)) {
      const subaccount = `${line.account}.${String(rate).padStart(2, '0')}`;
      if (!accountExistsInPlan(subaccount)) {
        throw new Error(`%${rate} KDV için ${subaccount} alt hesabı hesap planında bulunamadı; KDV satırı eklenmedi.`);
      }
      line.account = subaccount;
    }
    const posting = canPostToAccount(line.account);
    if (!posting.ok) throw new Error(posting.reason);
    const newTr = addVoucherRow(line, sourceTr);
    markDirty();
    recalcVoucherTotals();
    const target = newTr.children[line.debit ? 1 : 2].querySelector('input');
    target.focus();
    target.select?.();
    return newTr;
  } catch (error) {
    showAccSelectError(error.message);
    return null;
  }
}

  // ---------- Fiş Girişi ----------
function positionVoucherAccountList(list){
  const bounds = list.parentElement.getBoundingClientRect();
  const frame = list.closest('.voucher-table-scroll').getBoundingClientRect();
  const viewportWidth = document.documentElement.clientWidth;
  const viewportHeight = document.documentElement.clientHeight;
  const left = Math.max(8, bounds.left, frame.left + 1);
  const right = Math.min(viewportWidth - 8, frame.right - 1);
  const below = viewportHeight - bounds.bottom - 12;
  const above = bounds.top - 12;
  const opensUp = below < 200 && above > below;
  list.style.visibility = bounds.right <= left || bounds.left >= right || bounds.bottom <= 0 || bounds.top >= viewportHeight ? 'hidden' : '';
  list.style.left = `${left}px`;
  list.style.maxWidth = `${Math.max(0, right - left)}px`;
  list.style.minWidth = `${Math.max(0, Math.min(bounds.width, right - left))}px`;
  list.style.maxHeight = `${Math.max(0, Math.min(260, opensUp ? above : below))}px`;
  list.style.top = opensUp ? 'auto' : `${bounds.bottom + 4}px`;
  list.style.bottom = opensUp ? `${viewportHeight - bounds.top + 4}px` : 'auto';
}

function repositionOpenVoucherAccountList(event){
  const list = document.querySelector('#voucherTable .acc-dropdown-list.open');
  if (list && event.target !== list) positionVoucherAccountList(list);
}

function makeAccSelect(){
  if (!ACCOUNT_OPTIONS_CACHE.length) refreshAccountOptionsCache();
  const wrap = document.createElement('div');
  wrap.className = 'acc-dropdown';

  const input = document.createElement('input');
  input.type = 'text';
  input.className = 'account-input';
  input.placeholder = 'Hesap kodu';
  input.setAttribute('inputmode', 'text');

  const list = document.createElement('div');
  list.className = 'acc-dropdown-list';

  const state = { items: [], activeIndex: -1, suppressBlur: false, navUsed: false };

  const showList = ()=>{ positionVoucherAccountList(list); list.classList.add('open'); };
  const hideList = ()=>{ list.classList.remove('open'); };
  const updateActive = (nextIdx)=>{
    if (!state.items.length) return;
    const idx = Math.max(0, Math.min(state.items.length - 1, nextIdx));
    state.activeIndex = idx;
    Array.from(list.children).forEach((el,i)=>{
      el.classList.toggle('active', i === idx);
    });
    const activeEl = list.children[idx];
    if (activeEl) activeEl.scrollIntoView({ block:'nearest' });
  };
  const focusNextVoucherField = ()=>{
    const tr = input.closest('tr');
    const nextInput = tr?.children?.[1]?.querySelector('input');
    if (nextInput && !nextInput.disabled){
      nextInput.focus();
      nextInput.select?.();
    }
  };
  const selectByCode = (code)=>{
    const chk = canPostToAccount(code);
    if (!chk.ok){
      showAccSelectError(chk.reason);
      return false;
    }
    state.suppressBlur = true;
    setAccountInputCode(input, code);
    input.dataset.code = code;
    input.dataset.prevCode = code;
    input.dataset.prevDisplay = input.value;
    input.dataset.justSelected = '1';
    hideList();
    markDirty();
    recalcVoucherTotals();
    setTimeout(()=>{ state.suppressBlur = false; }, 0);
    return true;
  };

  input.addEventListener('focus', ()=>{
    const code = input.dataset.code || getAccountCodeFromInput(input);
    if (code) LAST_USED_ACCOUNT = code;
    input.dataset.prevCode = code || '';
    input.dataset.prevDisplay = input.value || '';
    input.dataset.userEdited = '0';
    state.navUsed = false;
    if (code){
      const root = code.split('.')[0];
      input.value = root + '.';
      renderAccountDropdownList(list, input.value, state, input);
      showList();
      const end = input.value.length;
      input.setSelectionRange(end, end);
    } else {
      renderAccountDropdownList(list, '', state, input);
      showList();
      input.select();
    }
  });
  input.addEventListener('mousedown', (e)=>{
    e.preventDefault();
    input.focus();
    input.select();
  });

  input.addEventListener('input', ()=>{
    input.dataset.userEdited = '1';
    input.dataset.code = '';
    state.navUsed = false;
    renderAccountDropdownList(list, input.value, state, input);
    showList();
  });

  input.addEventListener('keydown', (e)=>{
    if (e.key === 'ArrowDown' && !e.ctrlKey && !e.metaKey){
      if (!list.classList.contains('open')){
        renderAccountDropdownList(list, input.value, state, input);
        showList();
      }
      state.navUsed = true;
      updateActive(state.activeIndex + 1);
      e.preventDefault();
      e.stopPropagation();
      return;
    }
    if (e.key === 'ArrowUp' && !e.ctrlKey && !e.metaKey){
      if (!list.classList.contains('open')){
        renderAccountDropdownList(list, input.value, state, input);
        showList();
      }
      state.navUsed = true;
      updateActive(state.activeIndex - 1);
      e.preventDefault();
      e.stopPropagation();
      return;
    }
    if (e.key === 'Enter' && !e.ctrlKey && !e.metaKey && !e.altKey){
      const rawCode = String(input.value || '').trim();
      const newSubMatch = rawCode.match(/^(\d{3}(?:\.\d{2})+)$/);
      const newSubCode = newSubMatch ? newSubMatch[1] : '';
      if (newSubCode && !accountExistsInPlan(newSubCode)){
        e.preventDefault();
        e.stopPropagation();
        startMissingSubaccountFlow(newSubCode, input);
        return;
      }
      let moved = false;
      if (list.classList.contains('open') && state.items[state.activeIndex]){
        moved = selectByCode(state.items[state.activeIndex].code);
      } else {
        const code = getAccountCodeFromInput(input);
        if (code){
          moved = selectByCode(code);
        } else if (input.dataset.prevCode){
          setAccountInputCode(input, input.dataset.prevCode);
          moved = true;
        }
      }
      hideList();
      if (moved) focusNextVoucherField();
      e.preventDefault();
      e.stopPropagation();
      return;
    }
    if (e.key === 'Escape'){
      if (input.dataset.prevCode) setAccountInputCode(input, input.dataset.prevCode);
      hideList();
      e.preventDefault();
      e.stopPropagation();
      return;
    }
    if (e.key === 'Tab' && !e.shiftKey){
      const rawCode = String(input.value || '').trim();
      const newSubMatch = rawCode.match(/^(\d{3}(?:\.\d{2})+)$/);
      const newSubCode = newSubMatch ? newSubMatch[1] : '';
      if (newSubCode && !accountExistsInPlan(newSubCode)){
        e.preventDefault();
        e.stopPropagation();
        startMissingSubaccountFlow(newSubCode, input);
        return;
      }
      let moved = false;
      const code = getAccountCodeFromInput(input);
      if (code){
        moved = selectByCode(code);
      } else if (input.dataset.prevCode){
        setAccountInputCode(input, input.dataset.prevCode);
        moved = true;
      }
      hideList();
      if (moved){
        e.preventDefault();
        focusNextVoucherField();
      }
      e.stopPropagation();
      return;
    }
  });

  input.addEventListener('blur', ()=>{
    if (state.suppressBlur) return;
    if (input.dataset.justSelected === '1'){
      input.dataset.justSelected = '0';
      hideList();
      return;
    }
    const hasNewCode = Boolean(getAccountCodeFromInput(input));
    if (hasNewCode){
      validateAccountInput(input);
    }
    if (!hasNewCode && input.dataset.prevCode){
      setAccountInputCode(input, input.dataset.prevCode);
    }
    hideList();
  });

  list.addEventListener('mousedown', (e)=>{
    const row = e.target.closest('.acc-option');
    if (!row) return;
    state.suppressBlur = true;
    const code = row.dataset.code;
    if (code) selectByCode(code);
    setTimeout(()=>{ state.suppressBlur = false; }, 0);
    e.preventDefault();
  });

  wrap.appendChild(input);
  wrap.appendChild(list);
  return wrap;
}

  function addVoucherRow(pref = {}, afterTr = null){
  const tb = document.querySelector('#voucherTable tbody');
  const tr = document.createElement('tr');

  // --- 1. Hesap seçimi ---
  const tdAcc = document.createElement('td');
  const accWrap = makeAccSelect();
  const accInput = accWrap.querySelector('input.account-input');
  const prefAcc = pref.account || pref.hesapKodu || '';
  if (prefAcc) setAccountInputCode(accInput, prefAcc);
  tdAcc.appendChild(accWrap);

  // --- 2. Borç ---
  const tdDr = document.createElement('td');
  const dr = document.createElement('input');
  dr.type = 'text'; dr.className = 'right'; dr.setAttribute('inputmode','decimal');
  dr.value = (pref.debit ?? pref.borc) ? fmt(toNum(pref.debit ?? pref.borc)) : '';
  tdDr.appendChild(dr);

  // --- 3. Alacak ---
  const tdCr = document.createElement('td');
  const cr = document.createElement('input');
  cr.type = 'text'; cr.className = 'right'; cr.setAttribute('inputmode','decimal');
  cr.value = (pref.credit ?? pref.alacak) ? fmt(toNum(pref.credit ?? pref.alacak)) : '';
  tdCr.appendChild(cr);

  // --- 4. Miktar ---
  const tdQty = document.createElement('td');
  const qty = document.createElement('input');
  qty.type = 'text'; qty.className = 'right'; qty.setAttribute('inputmode', 'decimal');
  qty.value = (pref.quantity ?? pref.miktar) ? fmt(toNum(pref.quantity ?? pref.miktar)) : '';
  tdQty.appendChild(qty);

  // --- 5. Açıklama ---
  const tdDc = document.createElement('td');
  const dc = document.createElement('input');
  dc.type = 'text'; dc.placeholder = 'Açıklama';
  const hasLineDesc =
    Object.prototype.hasOwnProperty.call(pref, 'desc') ||
    Object.prototype.hasOwnProperty.call(pref, 'aciklama');
  const voucherDesc = (document.getElementById('v_desc')?.value || '').trim();
  dc.value = hasLineDesc
    ? (pref.desc ?? pref.aciklama ?? '')
    : (voucherDesc || '');
  dc.maxLength = 50;
  tdDc.appendChild(dc);

  // --- 6. KDV Ekle ---
  const tdVat = document.createElement('td');
  const vatActions = document.createElement('div');
  vatActions.className = 'voucher-vat-actions';
  [1, 10, 20].forEach(rate => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = `%${rate}`;
    button.title = `Bu satırın tutarına %${rate} KDV ekle`;
    button.setAttribute('aria-label', `%${rate} KDV ekle`);
    button.disabled = READONLY_MODE;
    button.addEventListener('click', () => addVoucherVatRow(tr, rate));
    vatActions.appendChild(button);
  });
  tdVat.appendChild(vatActions);

  // --- 7. Sil ---
  const tdDel = document.createElement('td');
  const del = document.createElement('button');
  del.type = 'button';
  del.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M3 6h18M9 6V4h6v2M5 6l1 14h12l1-14M10 10v6M14 10v6"/></svg>';
  del.title = 'Satırı Sil';
  del.setAttribute('aria-label', 'Satırı Sil');
  del.className = 'voucher-icon-button voucher-delete-row';
  del.onclick = ()=>{ tr.remove(); recalcVoucherTotals(); markDirty(); };
  tdDel.appendChild(del);

    // --- 8. Ekle (+ Satır) ---
  const tdAdd = document.createElement('td');
  const btnAdd = document.createElement('button');
  btnAdd.type = 'button';
  btnAdd.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true" focusable="false"><path d="M12 5v14M5 12h14"/></svg>';
  btnAdd.className = 'voucher-icon-button voucher-add-row';
  btnAdd.setAttribute('aria-label', 'Satır ekle');
  btnAdd.title = 'Bu satırın altına yeni satır ekle';
  btnAdd.addEventListener('click', ()=>{
    const topDesc = (document.getElementById('v_desc')?.value || '').trim();
    const newTr = addVoucherRow(topDesc ? { desc: topDesc } : {}, tr); // bu satırın altına
    const target = newTr.querySelector('input.account-input');
    target?.focus();
    markDirty(); recalcVoucherTotals();
  });
  tdAdd.appendChild(btnAdd);

  // --- Satırı tabloya yerleştir ---
  tr.appendChild(tdAcc);
  tr.appendChild(tdDr);
  tr.appendChild(tdCr);
  tr.appendChild(tdQty); // Miktar
  tr.appendChild(tdDc);
  tr.appendChild(tdVat);
  tr.appendChild(tdDel);
  tr.appendChild(tdAdd);

  if (afterTr && afterTr.parentNode === tb){
    tb.insertBefore(tr, afterTr.nextSibling);
  } else {
    tb.appendChild(tr);
  }

  // Maske ve tek-taraf kuralı
  attachMoneyMask(dr, cr);
  attachMoneyMask(cr, dr);
  attachMoneyMask(qty, null); // Miktar için de maske

  // Odak takibi / dirty
  [accInput, dr, cr, qty, dc].forEach(el=>{
    el.addEventListener('focus', ()=>{ CURRENT_VOUCHER_ROW = tr; });
  });
  accInput.addEventListener('change', markDirty);
  dc.addEventListener('input', markDirty);

  recalcVoucherTotals();
  return tr;
}

function mirrorVoucherDescToLineDescriptions(descText){
  // Sadece yeni fiş girişinde üst açıklamayı satırlara yansıt.
  if (CURRENT_VOUCHER_ORIGINAL_KEY) return;
  const text = (descText ?? '').toString().trim();
  document.querySelectorAll('#voucherTable tbody tr').forEach((r)=>{
    const lineDescInput = r.children[4]?.querySelector('input');
    if (lineDescInput) lineDescInput.value = text;
  });
}

document.addEventListener('input', (e)=>{
  if (e.target && e.target.id === 'v_desc'){
    mirrorVoucherDescToLineDescriptions(e.target.value);
  }
});
document.addEventListener('change', (e)=>{
  if (e.target && e.target.id === 'v_desc'){
    mirrorVoucherDescToLineDescriptions(e.target.value);
  }
});

  function collectVoucher(){
    const date=document.getElementById('v_tarih').value;
    const no=document.getElementById('v_fisno').value.trim();
    const rows=document.querySelectorAll('#voucherTable tbody tr');
    const lines=[];
    rows.forEach(r=>{
      const accInput = r.children[0].querySelector('input.account-input');
      const account = (accInput?.dataset.code || getAccountCodeFromInput(accInput) || '').trim();
      const debit=toNum(r.children[1].querySelector('input').value);
      const credit=toNum(r.children[2].querySelector('input').value);
      const quantity=toNum(r.children[3].querySelector('input').value);
      const desc = r.children[4].querySelector('input')?.value || '';
      if (account && ((debit>0) !== (credit>0))) lines.push({account,debit,credit,quantity,desc});
    });
    const vdesc = document.getElementById('v_desc').value.trim();
    return {date, no, desc:vdesc, lines};
  }

  function recalcVoucherTotals(){
    const rows=document.querySelectorAll('#voucherTable tbody tr');
    let td=0, tc=0, tq=0, active=0;
    let missing153 = false, missing600 = false;
    const EPS = 1e-4;
    let unexpectedQty = false;
    rows.forEach(r=>{
      r.classList.remove('voucher-row-warning','voucher-row-quantity-warning');
      const accInput = r.children[0].querySelector('input.account-input');
      const account = (accInput?.dataset.code || getAccountCodeFromInput(accInput) || '').trim();
      const dv=toNum(r.children[1].querySelector('input').value);
      const cv=toNum(r.children[2].querySelector('input').value);
      const qv=toNum(r.children[3].querySelector('input').value);
      const isActiveLine = account && (dv>0 || cv>0);
      if (isActiveLine && account.startsWith('153') && Math.abs(qv) <= EPS){
        missing153 = true;
        r.classList.add('voucher-row-warning');
      }
      if (isActiveLine && account.startsWith('600') && Math.abs(qv) <= EPS){
        missing600 = true;
        r.classList.add('voucher-row-warning');
      }
      if (account && Math.abs(qv) > EPS && !(account.startsWith('153') || account.startsWith('600'))){
        unexpectedQty = true;
        r.classList.add('voucher-row-quantity-warning');
      }
      td+=dv; tc+=cv; tq+=qv; if (dv>0 || cv>0) active++;
    });
    document.getElementById('v_tdb').textContent=fmt(td);
    document.getElementById('v_tcr').textContent=fmt(tc);
    document.getElementById('v_tqty').textContent=fmt(tq);
    const hasTwoActive = active>=2;
    const hasBothSides = td>0 && tc>0;
    const balanced = hasTwoActive && hasBothSides && Math.abs(td-tc)<0.005;
    const warnState = hasTwoActive && hasBothSides && !balanced;
    const totalsRow = document.getElementById('voucherTotalsRow');
    const btn=document.getElementById('v_save');
    if (totalsRow) totalsRow.classList.remove('status-warn','status-ok');
    if (btn) btn.classList.remove('status-warn','status-ok');

    const canSave = balanced;
    const disabledReason = READONLY_MODE ? 'Pasif fiş kaydedilemez. "Fişi Güncelle" ile düzenlemeyi açın.'
      : !hasTwoActive ? 'Fiş en az iki dolu satır içermelidir.'
      : !hasBothSides ? 'Borç ve Alacak tarafında tutar bulunmalıdır.'
      : !balanced ? 'Toplam Borç ve Alacak eşit olmalıdır.'
      : '';

    if (btn){
      btn.disabled = READONLY_MODE || !canSave;
      const saveShortcutHint = 'Kısayol: Ctrl+S';
      btn.title = disabledReason ? `${disabledReason}\n${saveShortcutHint}` : saveShortcutHint;
      if (!READONLY_MODE){
        if (warnState) btn.classList.add('status-warn');
        else if (canSave) btn.classList.add('status-ok');
      }
    }

    if (totalsRow && !READONLY_MODE){
      if (warnState) totalsRow.classList.add('status-warn');
      else if (canSave) totalsRow.classList.add('status-ok');
    }

    showVoucherWarnings({ missing153, missing600, unexpectedQty });
  }

  function showVoucherWarnings({ missing153 = false, missing600 = false, unexpectedQty = false } = {}){
    const panel = document.getElementById('voucherWarnings');
    if (!panel) return;

    panel.replaceChildren();

    const messages = [];
    if (missing153) messages.push('153 hesap kullandınız ve miktar bilgisi girmediniz. Kontrol ediniz.');
    if (missing600) messages.push('600 hesap kullandınız ve miktar bilgisi girmediniz. Kontrol ediniz.');
    if (unexpectedQty) messages.push('153 ve 600 hesap dışında bir hesaba miktar bilgisi giriyorsunuz. Emin misiniz?');

    if (!messages.length){
      panel.style.display = 'none';
      return;
    }

    messages.forEach(msg=>{
      const box = document.createElement('div');
      box.className = 'alert alert-error alert-enter';
      const icon = document.createElement('i');
      icon.textContent = '⚠';
      const span = document.createElement('span');
      span.textContent = msg;
      box.append(icon, span);
      panel.appendChild(box);
    });

    panel.style.display = 'flex';
  }

// Yalnızca yükleme tamamlandıktan sonra oluşturulur; liste seçimi silme hedefi değildir.
let LOADED_VOUCHER_PREVIEW = null;

function getVisibleVoucherForDeletion(){
  if (!READONLY_MODE || FORM_DIRTY || !LOADED_VOUCHER_PREVIEW) return null;
  if (CURRENT_VOUCHER_ORIGINAL_KEY !== LOADED_VOUCHER_PREVIEW.key) return null;
  const panel = document.getElementById('voucherPanel');
  if (!panel || panel.hidden || !panel.getClientRects().length) return null;
  const voucher = DB.vouchers.find(v => ymd(v.date) + '|' + String(v.no) === LOADED_VOUCHER_PREVIEW.key);
  if (!voucher || JSON.stringify(voucher) !== LOADED_VOUCHER_PREVIEW.saved) return null;
  if (JSON.stringify(collectVoucher()) !== LOADED_VOUCHER_PREVIEW.form) return null;
  return voucher;
}

function updateVoucherDeleteButton(){
  const button = document.getElementById('v_delete');
  if (!button) return;
  button.disabled = !getVisibleVoucherForDeletion();
  button.title = button.disabled ? 'Silmek için kayıtlı bir fişi yükleyip ön izlemesini açın.' : 'Ekranda ön izlenen fişi sil';
}

  // ---------- Düzenleme modu (Pasif/Aktif) ----------
function setVoucherEditable(isEditable){
  READONLY_MODE = !isEditable;
  if (isEditable) LOADED_VOUCHER_PREVIEW = null;

  // Fiş panelini pasifken işaretle.
  const fisFieldset = document.getElementById('voucherPanel');
  if (fisFieldset) fisFieldset.classList.toggle('readonly', !isEditable);

  // Üst alanlar (tarih ve fiş açıklaması) - fiş no zaten readonly
  document.getElementById('v_tarih').disabled = !isEditable;
  document.getElementById('v_desc').disabled  = !isEditable;

  // Tablo içi tüm giriş ve butonlar
  document.querySelectorAll('#voucherTable input, #voucherTable button').forEach(el=>{
    el.disabled = !isEditable;
  });

  // Düzenlemeye etki eden araçlar
  ['v_balance','tplSelect'].forEach(id=>{
    const el = document.getElementById(id);
    if (el) el.disabled = !isEditable;
  });

  // "Yeni", "Yükle", "Önceki", "Sonraki" her zaman aktif kalsın
  // "Fişi Güncelle" butonu sadece pasifken aktif olsun
  const editBtn = document.getElementById('v_edit');
  if (editBtn) editBtn.disabled = isEditable;

  // Kaydet butonu: denge şartı + pasiflik birlikte değerlensin
  recalcVoucherTotals();
  updateVoucherDeleteButton();
}


  function nextVoucherNo(){
    const nums=DB.vouchers.map(v=>parseInt(String(v.no).replace(/[^0-9]/g,''),10)).filter(n=>!isNaN(n));
    const next=(nums.length? Math.max(...nums)+1 : 1);
    return String(next);
  }

  function newVoucher(defaultDate = null, focusDateField = false){
    CURRENT_VOUCHER_ORIGINAL_KEY = null;
    const nextDate = defaultDate ? ymd(defaultDate) : ymd(new Date());
    document.getElementById('v_tarih').value = nextDate;
    document.getElementById('v_fisno').value = nextVoucherNo();
    document.getElementById('v_desc').value = '';
    document.querySelector('#voucherTable tbody').innerHTML='';
    addVoucherRow(); addVoucherRow();
    recalcVoucherTotals();
    setVoucherEditable(true); // boş yeni fiş düzenlenebilir olsun

    FORM_DIRTY = false;
    setSavedMessage(false);

    if (focusDateField){
      const dateEl = document.getElementById('v_tarih');
      dateEl?.focus();
    }
  }

  function upsertVoucher(v, originalKey = null){
    if(!v.date) throw new Error('Tarih zorunudur.');
    if(!v.no)   throw new Error('Fiş No boş olamaz.');
    if(!Array.isArray(v.lines)||v.lines.length<2) throw new Error('Bir fiş en az 2 satırdan oluşmalıdır.');

    let td=0, tc=0;
    v.lines.forEach((ln,i)=>{
      if(!ln.account) throw new Error(`Satır ${i+1}: Hesap Kodu zorunlu.`);
      if((ln.debit>0 && ln.credit>0) || (ln.debit===0 && ln.credit===0)) throw new Error(`Satır ${i+1}: Borç/Alacak tek taraflı olmalı.`);
      const postingCheck = canPostToAccount(ln.account);
      if (!postingCheck.ok) throw new Error(`Satır ${i+1}: ${postingCheck.reason}`);
      td+=toNum(ln.debit); tc+=toNum(ln.credit);
    });
    if(Math.abs(td-tc)>0.005) throw new Error('Fiş dengede değil.');

    const keyNo   = String(v.no);
    const keyDate = ymd(v.date);
    let idx = -1;
    if (originalKey){
      const sep = originalKey.indexOf('|');
      if (sep > -1){
        const origDate = originalKey.slice(0, sep);
        const origNo = originalKey.slice(sep + 1);
        idx = DB.vouchers.findIndex(x=>ymd(x.date)===origDate && String(x.no)===origNo);
      }
    }
    if (idx < 0){
      idx = DB.vouchers.findIndex(x=>String(x.no)===keyNo && ymd(x.date)===keyDate);
    }
    if(idx>=0){
      const prev = DB.vouchers[idx] || {};
      v.createdAt = v.createdAt || prev.createdAt || new Date().toISOString();
      DB.vouchers[idx]=v;
    } else {
      v.createdAt = v.createdAt || new Date().toISOString();
      DB.vouchers.push(v);
    }
    saveDB();
  }

  function saveVoucher(){
  // PASİF KORUMA: pasif fişte kaydetme
  if (READONLY_MODE){
    alert('Bu fiş pasif. Değişiklik yapmak için "Fişi Güncelle" düğmesine tıklayın.');
    return;
  }

  const msg = document.getElementById('v_msg');
  msg.textContent = 'Kaydediliyor...';

  try{
    const v = collectVoucher();
    const originalKey = CURRENT_VOUCHER_ORIGINAL_KEY;
    upsertVoucher(v, originalKey);
    const savedKey = ymd(v.date) + '|' + String(v.no);
    CURRENT_VOUCHER_ORIGINAL_KEY = savedKey;

    FORM_DIRTY = false;
    setSavedMessage(true);
    refreshVoucherList();
    renderMizan();

    // "Kaydedildi" göründükten 1 sn sonra yeni fişe geç:
    // tarih son kaydedilen fişle aynı gelsin ve imleç tarih alanında olsun.
    setTimeout(() => {
      if (READONLY_MODE || FORM_DIRTY || CURRENT_VOUCHER_ORIGINAL_KEY !== savedKey) return;
      newVoucher(v.date, true);
    }, 1000);

  }catch(e){
    msg.textContent = 'Hata: ' + e.message;
    msg.classList.add('error');
  }
}


function deleteVoucher(){
  const voucher = getVisibleVoucherForDeletion();
  if (!voucher){
    updateVoucherDeleteButton();
    alert('Silmek için kayıtlı bir fişi yükleyip ekranda ön izlemesini açın. Yalnızca ön izlemesi görünen fiş silinebilir.');
    return;
  }
  const no = String(voucher.no);
  if(!confirm(`${dmyFromISO(ymd(voucher.date))} tarihli, ${no} numaralı ekranda görünen fiş silinsin mi? Bu işlem geri alınamaz.`)) return;
  // Onay sırasında hedef veya görünüm değiştiyse silme; başka kayda geri düşme.
  if (getVisibleVoucherForDeletion() !== voucher){
    updateVoucherDeleteButton();
    alert('Fiş ön izlemesi değişti. Silmek istediğiniz fişi yeniden yükleyin.');
    return;
  }
  const idx = DB.vouchers.indexOf(voucher);

  DB.vouchers.splice(idx,1);
  saveDB();
  refreshVoucherList();
  newVoucher();
  renderMizan();
  alert(`Fiş ${no} silindi.`);
}


  // ---------- Fiş Liste / Yükle ----------
  function refreshVoucherList(){
    const sel = document.getElementById('v_select');
    sel.innerHTML = '';

    const list = [...DB.vouchers].sort((a,b)=>{
      const da = ymd(a.date), db = ymd(b.date);
      const byDate = db.localeCompare(da);
      if(byDate!==0) return byDate;
      const an = parseInt(String(a.no).replace(/[^0-9]/g,''),10) || 0;
      const bn = parseInt(String(b.no).replace(/[^0-9]/g,''),10) || 0;
      return bn - an;
    });

    list.forEach(v=>{
      const opt = document.createElement('option');
      opt.value = ymd(v.date) + '|' + v.no;
      const td = v.lines.reduce((s,x)=>s+toNum(x.debit),0);
      const tc = v.lines.reduce((s,x)=>s+toNum(x.credit),0);
      const debitMain = [];
      const creditMain = [];
      const debitSeen = new Set();
      const creditSeen = new Set();
      (v.lines || []).forEach(ln=>{
        const acc = String(ln?.account || '').trim();
        if (!acc) return;
        const mainCode = acc.split('.')[0];
        if (!mainCode) return;
        if (toNum(ln?.debit) > 0 && !debitSeen.has(mainCode)){
          debitSeen.add(mainCode);
          debitMain.push(mainCode);
        }
        if (toNum(ln?.credit) > 0 && !creditSeen.has(mainCode)){
          creditSeen.add(mainCode);
          creditMain.push(mainCode);
        }
      });
      const debitText = debitMain.length ? debitMain.join(',') : '-';
      const creditText = creditMain.length ? creditMain.join(',') : '-';
      const totalText = fmt(Math.abs(td - tc) < 0.005 ? td : Math.max(td, tc));
      opt.textContent = `${v.no} — ${dmyFromISO(v.date)}${v.desc ? ' — ' + v.desc : ''} (B: ${debitText} / A: ${creditText}) (T: ${totalText})`;
      sel.appendChild(opt);
    });
  }

  function loadSelectedVoucher(){
    LOADED_VOUCHER_PREVIEW = null;
    updateVoucherDeleteButton();
    const sel=document.getElementById('v_select'); if(!sel.value) return;
    const [d,no]=sel.value.split('|');
    const v=DB.vouchers.find(x=>ymd(x.date)===d && String(x.no)===no);
    if(!v) return;
    document.getElementById('v_tarih').value=ymd(v.date);
    document.getElementById('v_fisno').value=v.no;
    document.getElementById('v_desc').value = v.desc || '';
    CURRENT_VOUCHER_ORIGINAL_KEY = ymd(v.date) + '|' + String(v.no);
    const tbody=document.querySelector('#voucherTable tbody'); tbody.innerHTML='';
    (v.lines||[]).forEach(ln=> addVoucherRow({account:ln.account, debit:ln.debit, credit:ln.credit, quantity:ln.quantity, desc:ln.desc}));
    if((v.lines||[]).length===0){ addVoucherRow(); addVoucherRow(); }
    recalcVoucherTotals();

    FORM_DIRTY = false;
    setSavedMessage(false);
    setVoucherEditable(false); // Yüklenen geçmiş fiş pasif gelsin
    LOADED_VOUCHER_PREVIEW = {
      key:CURRENT_VOUCHER_ORIGINAL_KEY,
      saved:JSON.stringify(v),
      form:JSON.stringify(collectVoucher())
    };
    updateVoucherDeleteButton();

  }

  function loadVoucherByKey(key){
    if (!key) return false;
    const sel = document.getElementById('v_select');
    if (!sel) return false;

    let option = Array.from(sel.options).find(o => o.value === key);
    if (!option){
      refreshVoucherList();
      option = Array.from(sel.options).find(o => o.value === key);
    }
    if (!option) return false;

    sel.value = key;
    loadSelectedVoucher();
    return true;
  }

  function openReferencedVoucher(key){
    if (!DB.vouchers.some(voucher => ymd(voucher.date) + '|' + String(voucher.no) === key)) return false;
    if (FORM_DIRTY && !confirm('Bu fişte kaydedilmemiş değişiklikler var. Seçilen fişe geçmek ister misiniz?')) return false;
    if (!loadVoucherByKey(key)) return false;
    activateWorkspaceTab('tab-voucher', { focus:true });
    const message = document.getElementById('v_msg');
    message.classList.remove('error');
    message.textContent = 'Fiş yüklendi. Düzenlemek için "Fişi Güncelle"ye tıklayın.';
    return true;
  }

// --- Gezinme yardımcıları ---
function currentVoucherKeyFromForm(){
  const d = document.getElementById('v_tarih').value.trim();
  const n = document.getElementById('v_fisno').value.trim();
  if (!d || !n) return null;
  return ymd(d) + '|' + String(n);
}

function ensureSelectMatchesCurrent(){
  const sel = document.getElementById('v_select');
  if (!sel) return false;
  const key = currentVoucherKeyFromForm();
  if (!key) return false;
  const idx = Array.from(sel.options).findIndex(o => o.value === key);
  if (idx >= 0) { sel.selectedIndex = idx; return true; }
  return false;
}

// --- Gezinme yardımcıları ---
// directionStr: 'prev' = önceki fiş (kronolojik olarak daha eski, listede AŞAĞI),
//               'next' = sonraki fiş (kronolojik olarak daha yeni, listede YUKARI)
function navigateVoucher(directionStr){
  const sel = document.getElementById('v_select');
  if (!sel || !sel.options.length){
    alert('Gezinecek kayıt bulunamadı.');
    return;
  }

  // Kaydedilmemiş değişiklik uyarısı
  if (FORM_DIRTY){
    const ok = confirm('Bu fişte kaydedilmemiş değişiklikler var. Yine de diğer fişe geçilsin mi?');
    if (!ok) return;
  }

  // Eğer select boşsa, formdaki fişi seçmeye çalış
  if (!sel.value){
    if (!ensureSelectMatchesCurrent()){
      // bulunamazsa, başlangıç konumunu belirle
      sel.selectedIndex = (directionStr === 'next') ? 0 : (sel.options.length - 1);
    }
  }

  // LİSTE SIRASI: en yeni en üstte
  // Önceki (daha eski) -> index + 1
  // Sonraki (daha yeni) -> index - 1
  const step = (directionStr === 'prev') ? +1 : -1;

  let idx = sel.selectedIndex + step;

  // Sınır mesajları (doğru uçlar)
  if (idx < 0){
    alert('Zaten son fiştesiniz.');   // listenin en üstü = en yeni = "son fiş"
    return;
  }
  if (idx >= sel.options.length){
    alert('Zaten ilk fiştesiniz.');   // listenin en altı = en eski = "ilk fiş"
    return;
  }

  sel.selectedIndex = idx;
  loadSelectedVoucher();
  setVoucherEditable(false);

  // Seçimden sonra form & select senkron kalsın (opsiyonel ama faydalı)
  ensureSelectMatchesCurrent();
}


  window.addEventListener('message', function(event){
    const data = event.data;
    if (!data || typeof data !== 'object' || data.type !== 'ledger-open-voucher') return;

    const key = typeof data.key === 'string' ? data.key : '';
    const sourceWin = event.source;
    try { window.focus(); } catch {}

    if (!key){
      if (sourceWin && typeof sourceWin.postMessage === 'function'){
        sourceWin.postMessage({ type: 'ledger-open-voucher-result', status: 'error', message: 'Geçersiz fiş bilgisi iletildi.' }, '*');
      }
      return;
    }

    if (FORM_DIRTY){
      const proceed = confirm('Bu fişte kaydedilmemiş değişiklikler var. Seçilen fişe geçmek ister misiniz?');
      if (!proceed){
        if (sourceWin && typeof sourceWin.postMessage === 'function'){
          sourceWin.postMessage({ type: 'ledger-open-voucher-result', status: 'cancelled', key: key }, '*');
        }
        return;
      }
    }

    const loaded = loadVoucherByKey(key);
    if (!loaded){
      if (sourceWin && typeof sourceWin.postMessage === 'function'){
        sourceWin.postMessage({ type: 'ledger-open-voucher-result', status: 'error', message: 'Fiş ana ekranda bulunamadı.', key: key }, '*');
      }
      return;
    }

    activateWorkspaceTab('tab-voucher');

    const msgEl = document.getElementById('v_msg');
    if (msgEl){
      const keyParts = key.split('|');
      const voucherNo = keyParts.length > 1 ? keyParts[1].trim() : '';
      msgEl.textContent = voucherNo ? `Fiş ${voucherNo} yüklendi. Düzenlemek için "Fişi Güncelle"ye tıklayın.` : 'Fiş yüklendi. Düzenlemek için "Fişi Güncelle"ye tıklayın.';
      msgEl.classList.remove('error');
    }

    if (typeof ensureSelectMatchesCurrent === 'function'){
      ensureSelectMatchesCurrent();
    }

    try{
      if (typeof window.scrollTo === 'function'){
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else {
        document.documentElement.scrollTop = 0;
        document.body.scrollTop = 0;
      }
    }catch{}

    if (sourceWin && typeof sourceWin.postMessage === 'function'){
      sourceWin.postMessage({ type: 'ledger-open-voucher-result', status: 'ok', key: key }, '*');
    }
  });

