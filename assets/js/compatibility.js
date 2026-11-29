/* =========================
   COA Toolbar (Sadece Temizle)
   ========================= */
(function(){
  // ---- Elemanlar
  const elClear = document.getElementById('btnCoaClear');
  const elMsg   = document.getElementById('coaMsg');
  if (!elClear) return; // modal yoksa sessiz çık

  // ---- Anahtar ve IO yardımcıları (çok-anahtarlı, migrate destekli)
  const PRIMARY_SUBACC_KEY = (typeof window.SUBACC_KEY === 'string' && window.SUBACC_KEY.trim())
    ? window.SUBACC_KEY.trim()
    : 'bmuhasebe_v2_subaccounts';

  const ALT_KEYS = [
    PRIMARY_SUBACC_KEY,
    'bmuhasebe_subaccounts',
    'SUBACCOUNTS_V1',
    'SUBACCOUNTS',
    'muhasebe_subaccounts'
  ];

  const readJSON = (key) => {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return null;
      const val = JSON.parse(raw);
      return Array.isArray(val) ? val : null;
    } catch { return null; }
  };

  const getSubaccounts = () => {
    try {
      if (typeof loadSubaccounts === 'function') {
        const arr = loadSubaccounts();
        if (Array.isArray(arr) && arr.length) return arr;
      }
    } catch {}

    for (const k of ALT_KEYS) {
      const arr = readJSON(k);
      if (Array.isArray(arr) && arr.length) {
        if (k !== PRIMARY_SUBACC_KEY) {
          try { localStorage.setItem(PRIMARY_SUBACC_KEY, JSON.stringify(arr)); } catch {}
        }
        window.SUBACCOUNTS = arr.slice();
        return arr.slice();
      }
    }

    if (Array.isArray(window.SUBACCOUNTS) && window.SUBACCOUNTS.length) {
      try { localStorage.setItem(PRIMARY_SUBACC_KEY, JSON.stringify(window.SUBACCOUNTS)); } catch {}
      return window.SUBACCOUNTS.slice();
    }
    return [];
  };

  const setSubaccounts = (arr) => {
    const safe = Array.isArray(arr) ? arr : [];
    if (typeof saveSubaccounts === 'function') {
      try { saveSubaccounts(safe); } catch {}
    }
    try { localStorage.setItem(PRIMARY_SUBACC_KEY, JSON.stringify(safe)); } catch {}
    window.SUBACCOUNTS = safe.slice();
  };

  // ---- Ekranı kesin tazele
  const refreshAccountUI = () => {
    const subs = getSubaccounts();

    if (typeof buildAccountOptions === 'function') {
      try { buildAccountOptions(); } catch(e){ console.debug('buildAccountOptions err:', e); }
    }
    if (typeof renderCoaList === 'function') {
      try { renderCoaList(); } catch(e){ console.debug('renderCoaList err:', e); }
    }

    // Fallback: select ve listeyi elle kur
    const mains = Array.isArray(window.ACCOUNTS)
      ? window.ACCOUNTS.map(a => ({ code: String(a.code), name: String(a.name) }))
      : [];

    const parentSel = document.getElementById('coaParent');
    if (parentSel) {
      const keep = parentSel.value;
      const opts = [
        ...mains.map(a => `<option value="${a.code}">${a.code} ${a.name}</option>`),
        ...subs.map(s => `<option value="${s.code}">${s.code} ${s.name}</option>`)
      ].join('');
      parentSel.innerHTML = opts || '<option value="">(Hesap yok)</option>';
      if (keep && [...parentSel.options].some(o => o.value === keep)) parentSel.value = keep;
    }

    const updSel = document.getElementById('coaUpdateSelect');
    if (updSel) {
      const keep = updSel.value;
      updSel.innerHTML = subs.length
        ? subs.map(s => `<option value="${s.code}">${s.code} ${s.name}</option>`).join('')
        : '<option value="">(Alt hesap yok)</option>';
      if (keep && [...updSel.options].some(o => o.value === keep)) updSel.value = keep;
    }

    const listEl = document.getElementById('coaList');
    if (listEl && (typeof renderCoaList !== 'function')) {
      listEl.innerHTML = subs.length
        ? subs.map(s => `<div>${s.code} — ${s.name}</div>`).join('')
        : '<div class="muted">Alt hesap yok.</div>';
    }

    try {
      document.dispatchEvent(new CustomEvent('subaccounts:changed', { detail: { count: subs.length } }));
    } catch {}
  };

  // ---- Mesaj yardımcı
  const showMsg = (text, type='info') => {
    if (!elMsg) return;
    elMsg.className = '';
    elMsg.textContent = '';

    let cls = 'alert alert-enter ';
    if (type === 'success') cls += 'alert-success';
    else if (type === 'error') cls += 'alert-error';
    else cls += 'alert-info';

    const icon = document.createElement('i');
    icon.textContent = type === 'success' ? '✓' : (type === 'error' ? '⚠' : 'ℹ');
    const span = document.createElement('span');
    span.textContent = String(text || '');

    elMsg.className = cls;
    elMsg.setAttribute('role', type === 'error' ? 'alert' : 'status');
    elMsg.replaceChildren(icon, span);
  };

  // ---- Hareket kontrolü (üst kodda kayıt var mı?)
  const hasPosting = (code) => {
    if (typeof hasAnyPostingFor === 'function') return !!hasAnyPostingFor(code);
    return false;
  };

  // ---- Temizle (tüm alt hesapları sil)
  const handleClear = () => {
    const subs = getSubaccounts();
    if (!Array.isArray(subs) || subs.length === 0) {
      showMsg('Silinecek alt hesap yok.', 'info');
      return;
    }
    for (const s of subs) {
      if (hasPosting(s.code)) {
        showMsg('Bazı hesaplarda kayıtlar var, silinemez.', 'error');
        return;
      }
    }
    const ok = confirm('Tüm alt hesaplar silinecek. Emin misiniz?');
    if (!ok) return;

    setSubaccounts([]);
    refreshAccountUI();
    showMsg('Alt hesaplar temizlendi.', 'success');
  };

  // ---- Olay bağlama
  elClear.addEventListener('click', handleClear);
})();


  /* =========================
   SUBACCOUNT Cross-Tab Sync
   ========================= */
(function(){
  // localStorage anahtarı: kodunuzda SUBACC_KEY tanımlıysa onu kullan, yoksa varsayılanı.
  const SUBACC_KEY = (typeof window.SUBACC_KEY === 'string' && window.SUBACC_KEY.trim())
    ? window.SUBACC_KEY
    : 'bmuhasebe_v2_subaccounts';

  // Değişikliği bu sekmede UI'ya uygula
  const refreshUI = () => {
    if (typeof buildAccountOptions === 'function') buildAccountOptions();
    if (typeof renderCoaList === 'function') renderCoaList(); // varsa liste render fonksiyonunuz
    // İsterseniz burada başka select/alan tetiklemeleri de yapabilirsiniz
  };

  // Başka sekmede localStorage değişirse tetiklenir
  window.addEventListener('storage', (ev) => {
    if (ev.key !== SUBACC_KEY) return; // ilgisiz anahtar
    try {
      // Yeni değer geldiğinde UI'ı güncelle
      refreshUI();
      const elMsg = document.getElementById('coaMsg');
      if (elMsg) {
        elMsg.textContent = 'Alt hesaplar başka bir pencerede güncellendi.';
        elMsg.style.color = '#374151';
      }
    } catch (e) {
      // Sessiz hata
      console.debug('Cross-tab sync error:', e);
    }
  });
})();

