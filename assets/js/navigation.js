  // ---------- Enter ile ileri (Tab gibi) ----------
  function focusablesInVoucher(){
    return Array.from(document.querySelectorAll(
      '#v_tarih, #v_fisno, #v_desc, #v_select, #voucherTable input, #v_balance, #v_save'
    )).filter(el => !el.disabled && el.offsetParent !== null);
  }
  function focusFirstVoucherAccountInput(){
    let firstAccInput = document.querySelector('#voucherTable tbody tr input.account-input:not(:disabled)');
    if (!firstAccInput){
      const newRow = addVoucherRow();
      firstAccInput = newRow?.querySelector('input.account-input');
    }
    if (firstAccInput){
      firstAccInput.focus();
      firstAccInput.select?.();
    }
  }
  function focusNext(current){
    if (current?.id === 'v_tarih'){
      const descEl = document.getElementById('v_desc');
      descEl?.focus();
      descEl?.select?.();
      return;
    }
    if (current?.id === 'v_desc'){
      focusFirstVoucherAccountInput();
      return;
    }
    const list = focusablesInVoucher();
    const idx = list.indexOf(current);
    if (idx === list.length - 1 && current.closest('#voucherTable')){
      addVoucherRow();
      const lastRow = document.querySelector('#voucherTable tbody tr:last-child');
      if(lastRow) (lastRow.querySelector('input.account-input'))?.focus();
      return;
    }
    if (idx > -1 && idx < list.length - 1){
      list[idx+1].focus();
      if (list[idx+1].select) list[idx+1].select();
    }
  }
  function getVoucherCellFocusable(td){
    if (!td) return null;
    const el = td.querySelector('input:not(:disabled), button:not(:disabled), select:not(:disabled), textarea:not(:disabled)');
    return (el && el.offsetParent !== null) ? el : null;
  }
  function moveVoucherFocusBy(rowDelta, colDelta, fromEl){
    const fromTd = fromEl?.closest?.('#voucherTable tbody td');
    const fromTr = fromTd?.parentElement;
    if (!fromTd || !fromTr) return false;
    const rows = Array.from(document.querySelectorAll('#voucherTable tbody tr'));
    const rowIdx = rows.indexOf(fromTr);
    if (rowIdx < 0) return false;
    const targetRowIdx = rowIdx + rowDelta;
    const targetColIdx = fromTd.cellIndex + colDelta;
    if (targetRowIdx < 0 || targetRowIdx >= rows.length) return false;
    const targetTr = rows[targetRowIdx];
    if (!targetTr || targetColIdx < 0 || targetColIdx >= targetTr.children.length) return false;
    const targetEl = getVoucherCellFocusable(targetTr.children[targetColIdx]);
    if (!targetEl) return false;
    targetEl.focus();
    targetEl.select?.();
    return true;
  }
  
  // Hesap planı modalında Enter ile alt hesap ekleme
  function focusablesInCoaModal(){
    return Array.from(document.querySelectorAll(
      '#coaParent, #coaSuffix, #coaName, #coaAdd'
    )).filter(el => !el.disabled && el.offsetParent !== null);
  }
  function focusNextInCoa(current){
    const list = focusablesInCoaModal();
    const idx = list.indexOf(current);
    if (idx === list.length - 1){
      // Son elemandaysa (Add butonu) alt hesap ekle
      onCoaAdd();
      return;
    }
    if (idx > -1 && idx < list.length - 1){
      list[idx+1].focus();
      if (list[idx+1].select) list[idx+1].select();
    }
  }
  
  document.addEventListener('keydown', (e)=>{
    if ((e.ctrlKey || e.metaKey) && ['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key)){
      const t = e.target;
      if (t?.closest?.('#voucherTable tbody')){
        e.preventDefault();
        e.stopPropagation();
        if (e.key === 'ArrowUp') moveVoucherFocusBy(-1, 0, t);
        if (e.key === 'ArrowDown') moveVoucherFocusBy(1, 0, t);
        if (e.key === 'ArrowLeft') moveVoucherFocusBy(0, -1, t);
        if (e.key === 'ArrowRight') moveVoucherFocusBy(0, 1, t);
        return;
      }
    }
    if (e.key === 'Tab' && !e.shiftKey && e.target?.id === 'v_tarih'){
      e.preventDefault();
      const descEl = document.getElementById('v_desc');
      descEl?.focus();
      descEl?.select?.();
      return;
    }
    if (e.key === 'Tab' && !e.shiftKey && e.target?.id === 'v_desc'){
      e.preventDefault();
      focusFirstVoucherAccountInput();
      return;
    }
    if(e.key === 'Enter' && !e.ctrlKey && !e.metaKey && !e.altKey){
      const t = e.target;
      // Hesap planı sekmesinde Enter ile ilerleme
      if(t.closest('#accountsPanel')){
        // Yapıştır alanında Enter boşluk satırı açabilsin
        if (t.id === 'coaPasteInput' || t.closest('#coaPastePanel')) return;
        e.preventDefault();
        focusNextInCoa(t);
        return;
      }
      // Fiş girişinde Enter ile ilerleme
      if(t.closest('#voucherTable') || t.id==='v_desc' || t.id==='v_tarih'){
        if (t.closest('button')) return; // Enter, odaktaki satır işlemi düğmesini çalıştırır.
        e.preventDefault();
        focusNext(t);
      }
    }
  });

  // ---------- Kısayol: Ctrl/⌘+S ile Kaydet ----------
  document.addEventListener('keydown', (e)=>{
    if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && (((e.key || '').toLowerCase() === 's') || e.code === 'KeyS')) {
      e.preventDefault();
      const btn = document.getElementById('v_save');
      if (!btn.disabled) saveVoucher();
    }
  });

  // ---------- Kısayol: Ctrl/⌘+Enter ile Fişi Dengele ----------
  window.addEventListener('keydown', (e)=>{
    const isEnter = (e.key === 'Enter' || e.code === 'Enter' || e.code === 'NumpadEnter');
    if (isEnter && (e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey) {
      e.preventDefault();
      const btn = document.getElementById('v_balance');
      if (btn && !btn.disabled) btn.click();
    }
  }, true);

  // ---------- Odak satır takibi ----------
  document.addEventListener('focusin', (e)=>{
    const tr = e.target.closest('#voucherTable tbody tr');
    if (tr) CURRENT_VOUCHER_ROW = tr;
  });

  // ---------- Sayfadan ayrılma uyarısı ----------
  window.addEventListener('beforeunload', (e)=>{
    e.preventDefault();
    e.returnValue = '';
  });

  // ---------- Program sekmeleri ----------
  function activateWorkspaceTab(tabId, { focus = false } = {}){
    const tabs = Array.from(document.querySelectorAll('#workspaceTabs [role="tab"]'));
    const selected = tabs.find(tab => tab.id === tabId);
    if (!selected) return;

    tabs.forEach(tab => {
      const active = tab === selected;
      tab.setAttribute('aria-selected', String(active));
      tab.tabIndex = active ? 0 : -1;
      const panel = document.getElementById(tab.getAttribute('aria-controls'));
      if (panel) panel.hidden = !active;
    });
    if (selected.id === 'btnAccounts') renderCoaList();
    if (selected.id === 'tab-mizan') updateMizanLayout();
    if (selected.id === 'tab-journal') renderJournalPanel();
    if (selected.id === 'tab-general-ledger') renderGeneralLedgerPanel();
    if (selected.id === 'tab-account-statement') renderAccountStatementPanel();
    if (selected.id === 'tab-smm') refreshSMMPanel();
    if (selected.id === 'tab-income-statement') renderIncomeStatementPanel();
    if (selected.id === 'tab-balance-sheet') renderBalanceSheetPanel();
    if (selected.id === 'tab-bulk-print') updateBulkPrintButton();
    if (selected.id === 'tab-data') renderSettingsPanel();
    updateVoucherDeleteButton();
    if (focus) selected.focus();
  }

  function initWorkspaceTabs(){
    const tablist = document.getElementById('workspaceTabs');
    if (!tablist || tablist.dataset.initialized) return;
    tablist.dataset.initialized = 'true';
    const tabs = Array.from(tablist.querySelectorAll('[role="tab"]'));

    tabs.forEach((tab, index) => {
      tab.addEventListener('click', () => activateWorkspaceTab(tab.id));
      tab.addEventListener('keydown', event => {
        if (event.ctrlKey || event.metaKey || event.altKey) return;
        let next;
        if (event.key === 'ArrowRight') next = (index + 1) % tabs.length;
        else if (event.key === 'ArrowLeft') next = (index - 1 + tabs.length) % tabs.length;
        else if (event.key === 'Home') next = 0;
        else if (event.key === 'End') next = tabs.length - 1;
        else return;
        event.preventDefault();
        activateWorkspaceTab(tabs[next].id, { focus: true });
      });
    });
    activateWorkspaceTab('tab-voucher');
  }

  function updateAlertsTabCount(count){
    const tab = document.getElementById('tab-alerts');
    const badge = document.getElementById('alertsTabCount');
    if (!tab || !badge) return;
    badge.textContent = String(count);
    badge.hidden = count === 0;
    tab.classList.toggle('has-warning', count > 0);
    tab.setAttribute('aria-label', count > 0
      ? `Hatalar ve Uyarılar (${count} uyarı)` : 'Hatalar ve Uyarılar');
  }

