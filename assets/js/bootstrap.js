  // ---------- Başlat ----------
  window.addEventListener('load', ()=>{
    initBackupUI();
    loadDB();

    // Fiş formu
    document.getElementById('v_balance').addEventListener('click', balanceRemaining);
    document.getElementById('v_save').addEventListener('click', saveVoucher);
    document.getElementById('v_load').addEventListener('click', loadSelectedVoucher);
    // YENİ: "Fişi Güncelle" butonu pasif fişi düzenlemeye açar
    document.getElementById('v_edit').addEventListener('click', ()=> setVoucherEditable(true));
    document.getElementById('v_new').addEventListener('click', () => newVoucher());
    document.getElementById('v_delete').addEventListener('click', deleteVoucher);
    const helpBtn = document.getElementById('helpBtn');
    if (helpBtn) {
      helpBtn.addEventListener('click', ()=>{
        window.open('https://www.muhasebe.info/paket-programlar/uzman-muhasebe-program', '_blank');
      });
    }

    // Şablon seçimi

(function attachTemplateListener(){
    const sel = document.getElementById('tplSelect');
    if (!sel) return;

    sel.addEventListener('change', (e)=>{
      const val = e.target.value;

      if (val === 'yansitma'){
        const tpl = buildYansitmaTemplate();
        e.target.value = '';
        if (!tpl) return;

        const tbody = document.querySelector('#voucherTable tbody');
        if (tbody) tbody.innerHTML = '';
        tpl.lines.forEach(line => addVoucherRow(line));

        const todayISO = ymd(new Date());
        const elDate = document.getElementById('v_tarih');
        const elNo   = document.getElementById('v_fisno');
        const elDesc = document.getElementById('v_desc');
        if (elDate && !elDate.value) elDate.value = todayISO;
        if (elNo && !elNo.value) {
          const nextNo = (typeof nextVoucherNo === 'function') ? nextVoucherNo() : String(Date.now());
          elNo.value = nextNo;
        }
        if (elDesc) elDesc.value = tpl.description;
        mirrorVoucherDescToLineDescriptions(tpl.description);
        if (typeof setVoucherEditable === 'function') setVoucherEditable(true);
        if (typeof recalcVoucherTotals === 'function') recalcVoucherTotals();
        if (typeof markDirty === 'function') markDirty();
        if (typeof CURRENT_VOUCHER_ORIGINAL_KEY !== 'undefined') CURRENT_VOUCHER_ORIGINAL_KEY = null;

        alert('Yansıtma satırları forma yerleştirildi. Kaydetmeden önce tutarları kontrol edin.');
        return;
      }

      // başka şablonlar varsa burada else-if ile devam edilebilir...
    });
  })();

    document.getElementById('tplSelect').addEventListener('change', (e)=>{
      const val = e.target.value;
      if (val) applyTemplateByKey(val);
    });

    // --- Fiş Raporu Modal Bağlantıları ---
    document.getElementById('lnkSavedVouchers').addEventListener('click', function(e) {
      e.preventDefault();
      showVoucherListModal();
    });
    document.getElementById('voucherListCloseBtn').addEventListener('click', hideVoucherListModal);
    document.getElementById('voucherListSortBtn').addEventListener('click', sortVouchersChronologicallyAndRenumber);
    document.getElementById('voucherListSelectBtn').addEventListener('click', selectVoucherFromList);
    // --- EKLENECEK KOD SONU ---

    // Mizan
    document.getElementById('btnMizan').addEventListener('click', renderMizan);
    document.getElementById('btnPrintMizan').addEventListener('click', printMizan);
    
    // Mizan seçimlerinde otomatik yükleme
    document.getElementById('mzFrom').addEventListener('change', ()=>{
      const mzMonthlyRange = document.getElementById('mzMonthlyRange');
      const mzFromMonth = document.getElementById('mzFromMonth');
      if (mzMonthlyRange) mzMonthlyRange.value = '';
      if (mzFromMonth) mzFromMonth.value = '';
      renderMizan();
    });
    document.getElementById('mzTo').addEventListener('change', ()=>{
      const mzMonthlyRange = document.getElementById('mzMonthlyRange');
      const mzToMonth = document.getElementById('mzToMonth');
      if (mzMonthlyRange) mzMonthlyRange.value = '';
      if (mzToMonth) mzToMonth.value = '';
      renderMizan();
    });
    document.getElementById('mzFromMonth').addEventListener('change', ()=>{
      const mzMonthlyRange = document.getElementById('mzMonthlyRange');
      if (mzMonthlyRange) mzMonthlyRange.value = '';
      renderMizan();
    });
    document.getElementById('mzToMonth').addEventListener('change', ()=>{
      const mzMonthlyRange = document.getElementById('mzMonthlyRange');
      if (mzMonthlyRange) mzMonthlyRange.value = '';
      renderMizan();
    });
    document.getElementById('mzMonthlyRange').addEventListener('change', renderMizan);
    document.getElementById('mizanType').addEventListener('change', renderMizan);
    document.getElementById('mzShowDetails').addEventListener('change', updateMizanLayout);

    // Fiş yazdırma
    bindVoucherPrintSelect();

    // Veri yönetimi
    document.getElementById('btnExportTSV').addEventListener('click', exportTSV);
    document.getElementById('fileImportTSV').addEventListener('change', e=>{
      const f=e.target.files[0]; if(f) importVouchersTSV(f); e.target.value='';
    });
    document.getElementById('btnExportAccountsTSV').addEventListener('click', exportAccountsTSV);
    document.getElementById('fileImportAccountsTSV').addEventListener('change', e=>{
      const f=e.target.files[0]; if(f) importAccountsTSV(f); e.target.value='';
    });

    document.getElementById('btnClear').addEventListener('click', clearAll);

    // Üst alanlar "dirty"
    document.getElementById('v_tarih').addEventListener('change', markDirty);
    document.getElementById('v_desc').addEventListener('input', (e)=>{
      mirrorVoucherDescToLineDescriptions(e.target.value);
      markDirty();
    });
    document.getElementById('v_desc').addEventListener('change', (e)=>{
      mirrorVoucherDescToLineDescriptions(e.target.value);
      markDirty();
    });
    
    document.getElementById('v_prev').addEventListener('click', ()=> navigateVoucher('prev')); // AŞAĞI (daha eski)
    document.getElementById('v_next').addEventListener('click', ()=> navigateVoucher('next')); // YUKARI (daha yeni)

    // Başlangıç durumu
    newVoucher();
    refreshVoucherList();
    renderMizan();
    initWorkspaceTabs();
    initJournalPanel();
    initGeneralLedgerPanel();
    initSMMPanel();
    initIncomeStatementPanel();
    initBalanceSheetPanel();
    initBulkPrintPanel();
    initSettingsPanel();
    window.addEventListener('resize', repositionOpenVoucherAccountList);
    window.addEventListener('scroll', repositionOpenVoucherAccountList, true);
 });


