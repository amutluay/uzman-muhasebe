// Bilanço sekmesi kayıtlı fişleri değiştirmeden mevcut raporun verisini kullanır.
const BALANCE_CLASS_NAMES = {
  1: 'DÖNEN VARLIKLAR',
  2: 'DURAN VARLIKLAR',
  3: 'KISA VADELİ YABANCI KAYNAKLAR',
  4: 'UZUN VADELİ YABANCI KAYNAKLAR',
  5: 'ÖZKAYNAKLAR',
};

const BALANCE_GROUP_NAMES = {
  10: 'HAZIR DEĞERLER', 11: 'MENKUL KIYMETLER', 12: 'TİCARİ ALACAKLAR',
  13: 'DİĞER ALACAKLAR', 15: 'STOKLAR',
  17: 'YILLARA YAYGIN İNŞAAT VE ONARIM MALİYETLERİ',
  18: 'GELECEK AYLARA AİT GİDERLER VE GELİR TAHAKKUKLARI', 19: 'DİĞER DÖNEN VARLIKLAR',
  22: 'TİCARİ ALACAKLAR', 23: 'DİĞER ALACAKLAR', 24: 'MALİ DURAN VARLIKLAR',
  25: 'MADDİ DURAN VARLIKLAR', 26: 'MADDİ OLMAYAN DURAN VARLIKLAR',
  27: 'ÖZEL TÜKENMEYE TABİ VARLIKLAR',
  28: 'GELECEK YILLARA AİT GİDERLER VE GELİR TAHAKKUKLARI', 29: 'DİĞER DURAN VARLIKLAR',
  30: 'MALİ BORÇLAR', 32: 'TİCARİ BORÇLAR', 33: 'DİĞER BORÇLAR',
  34: 'ALINAN AVANSLAR', 35: 'YILLARA YAYGIN İNŞAAT VE ONARIM HAKEDİŞLERİ',
  36: 'ÖDENECEK VERGİ VE DİĞER YÜKÜMLÜLÜKLER', 37: 'BORÇ VE GİDER KARŞILIKLARI',
  38: 'GELECEK AYLARA AİT GELİRLER VE GİDER TAHAKKUKLARI',
  39: 'DİĞER KISA VADELİ YABANCI KAYNAKLAR',
  40: 'MALİ BORÇLAR', 42: 'TİCARİ BORÇLAR', 43: 'DİĞER BORÇLAR',
  44: 'ALINAN AVANSLAR', 47: 'BORÇ VE GİDER KARŞILIKLARI',
  48: 'GELECEK YILLARA AİT GELİRLER VE GİDER TAHAKKUKLARI',
  49: 'DİĞER UZUN VADELİ YABANCI KAYNAKLAR',
  50: 'ÖDENMİŞ SERMAYE', 52: 'SERMAYE YEDEKLERİ', 54: 'KÂR YEDEKLERİ',
  57: 'GEÇMİŞ YILLAR KÂRLARI', 58: 'GEÇMİŞ YILLAR ZARARLARI',
  59: 'DÖNEM NET KÂRI (ZARARI)',
};

function getBalanceSheetData(){
  const data = makeBalanceSheetReportHTML({ dataOnly:true });
  const accounts = Object.values(data.groups).flatMap(group => group.accounts)
    .map(account => ({ code:account.code, name:account.name, value:Math.round(account.amount * 100) }))
    .sort((a,b) => a.code.localeCompare(b.code, 'tr', { numeric:true }));
  const assets = accounts.filter(account => /^[12]/.test(account.code));
  const liabilities = accounts.filter(account => /^[345]/.test(account.code));
  const periodResult = Math.round(data.netProfit * 100);
  const assetTotal = assets.reduce((sum,account) => sum + account.value, 0);
  const liabilityTotal = liabilities.reduce((sum,account) => sum + account.value, 0) + periodResult;
  return { assets, liabilities, assetTotal, liabilityTotal, periodResult, difference:assetTotal-liabilityTotal, hasEntries:DB.vouchers.length > 0 };
}

function balanceSheetClasses(report){
  const rows = [...report.assets, ...report.liabilities];
  if (report.periodResult) rows.push({ code:'59', name:'Hesaplanan dönem kârı / zararı', value:report.periodResult, synthetic:true });
  return Object.entries(BALANCE_CLASS_NAMES).map(([code,name]) => {
    const accounts = rows.filter(row => row.code.startsWith(code));
    const groups = new Map();
    for (const row of accounts){
      const key = row.code.slice(0,2);
      if (!groups.has(key)) groups.set(key, { code:key, name:BALANCE_GROUP_NAMES[key] || 'DİĞER HESAPLAR', rows:[], total:0 });
      groups.get(key).rows.push(row);
      groups.get(key).total += row.value;
    }
    return { code,name,rows:accounts,total:accounts.reduce((sum,row) => sum+row.value,0),groups:[...groups.values()].sort((a,b) => a.code.localeCompare(b.code)) };
  });
}

function balanceSheetView(){
  return ['summary','accounts','groups'].find(mode => document.getElementById('balance-show-'+mode)?.checked) || 'default';
}

function setBalanceSheetView(mode = 'default'){
  for (const value of ['summary','accounts','groups']) document.getElementById('balance-show-'+value).checked = value === mode;
  renderBalanceSheetPanel();
}

function balanceSheetAccountHTML(row, print){
  const attributes = print || row.synthetic ? '' : ` data-balance-account="${escapeHTML(row.code)}" tabindex="0" title="${escapeHTML(row.code)} hesabının ekstresini açmak için çift tıklayın veya Enter tuşuna basın."`;
  const label = row.synthetic ? escapeHTML(row.name) : `<span class="balance-sheet-code">${escapeHTML(row.code)}.</span> ${escapeHTML(row.name)}`;
  return `<tr${row.synthetic ? ' class="balance-sheet-period"' : ''}${attributes}><td>${label}</td><td class="balance-sheet-number">${fmt(row.value / 100)}</td></tr>`;
}

function balanceSheetColumnHTML(classes, total, left, mode, print){
  let rows = '';
  if (mode === 'default'){
    rows = classes.flatMap(main => main.rows).map(row => balanceSheetAccountHTML(row,print)).join('');
    if (!rows) rows = '<tr><td colspan="2" class="muted">Kayıt yok</td></tr>';
  } else {
    for (const main of classes){
      if (mode === 'groups' && !main.groups.length) continue;
      rows += `<tr class="balance-sheet-class"><th scope="row">${main.code} ${escapeHTML(main.name)}</th><td class="balance-sheet-number">${fmt(main.total / 100)}</td></tr>`;
      if (mode === 'accounts') rows += main.rows.map(row => balanceSheetAccountHTML(row,print)).join('');
      if (mode === 'groups'){
        for (const group of main.groups){
          rows += `<tr class="balance-sheet-group"><th scope="row">${group.code} ${escapeHTML(group.name)}</th><td class="balance-sheet-number">${fmt(group.total / 100)}</td></tr>`;
          rows += group.rows.map(row => balanceSheetAccountHTML(row,print)).join('');
        }
      }
    }
    if (!rows) rows = '<tr><td colspan="2" class="muted">Kayıt yok</td></tr>';
  }
  const heading = mode === 'default' ? `<h3>${left ? 'Aktif <span>Varlıklar</span>' : 'Pasif <span>Kaynaklar</span>'}</h3>` : '';
  return `<div class="balance-sheet-column">${heading}<table class="balance-sheet-table" aria-label="${left ? 'Aktif varlıklar' : 'Pasif kaynaklar'}">${mode === 'default' ? '<thead><tr><th>Hesap</th><th class="balance-sheet-number">Tutar</th></tr></thead>' : ''}<tbody>${rows}</tbody></table><table class="balance-sheet-table balance-sheet-total"><tfoot><tr><th scope="row">${left ? 'AKTİF TOPLAMI' : 'PASİF TOPLAMI'}</th><td class="balance-sheet-number">${fmt(total / 100)}</td></tr></tfoot></table></div>`;
}

function balanceSheetContentHTML(report, mode = 'default', { print = false } = {}){
  if (!report.hasEntries) return '<div class="journal-empty"><span aria-hidden="true">∑</span><h3>Henüz kayıt yok</h3><p class="muted">İlk fişi kaydettiğinizde bilanço otomatik oluşacak.</p><button type="button" data-balance-new-voucher>Fiş Girişine Git</button></div>';
  const classes = balanceSheetClasses(report);
  const warning = report.difference ? `<p class="balance-sheet-warning">Bilanço dengelenmiyor. Fark: ${fmt(Math.abs(report.difference) / 100)} TL. 7xx veya 9xx hesaplarında aktarılmamış bakiye ve diğer kayıtları kontrol edin.</p>` : '';
  return `${warning}<div class="balance-sheet-grid${mode === 'summary' ? ' balance-sheet-summary' : ''}">${balanceSheetColumnHTML(classes.filter(main => /^[12]$/.test(main.code)),report.assetTotal,true,mode,print)}${balanceSheetColumnHTML(classes.filter(main => /^[345]$/.test(main.code)),report.liabilityTotal,false,mode,print)}</div><p class="balance-sheet-note muted">6xx bakiyelerinden dönem sonucu hesaplanır ve bu görünümde özkaynaklara eklenir. 7xx ve 9xx hesapları bilançoya otomatik aktarılmaz. Tüm kayıtlı fişler kullanılır.</p>`;
}

function renderBalanceSheetPanel(){
  document.getElementById('balanceSheetMessage').textContent = '';
  document.getElementById('balanceSheetContent').innerHTML = balanceSheetContentHTML(getBalanceSheetData(), balanceSheetView());
}

function openBalanceSheetAccount(code){
  const report = getBalanceSheetData();
  if (!report.assets.concat(report.liabilities).some(row => row.code === code)) return;
  openReportInNewTab('Hesap Ekstresi', makeLedgerReportHTML(code, { includeChildren:true }));
}

function buildBalanceSheetPrintHTML(report, mode){
  const labels = { default:'Hesaplar',summary:'Hesap Sınıfları',accounts:'Sınıflar ve Hesaplar',groups:'Sınıflar, Gruplar ve Hesaplar' };
  return `<h1>Bilanço</h1><p class="balance-sheet-print-mode">${labels[mode] || labels.default}</p>${balanceSheetContentHTML(report,mode,{print:true})}`;
}

async function printBalanceSheet(){
  if (JOURNAL_PRINTING || GENERAL_LEDGER_PRINTING) return;
  const report = getBalanceSheetData();
  const message = document.getElementById('balanceSheetMessage');
  message.textContent = '';
  if (!report.hasEntries){ message.textContent = 'Yazdırılacak bilanço kaydı yok.'; return; }
  JOURNAL_PRINTING = true;
  const button = document.getElementById('balanceSheetPrint');
  button.disabled = true;
  const root = document.createElement('div');
  root.id = 'balanceSheetPrintRoot';
  root.innerHTML = buildBalanceSheetPrintHTML(report, balanceSheetView());
  const style = document.createElement('style');
  style.textContent = '@page { size:A4 portrait; margin:8mm; }';
  let started = false, timeout;
  const beforePrint = () => { started = true; };
  const cleanup = () => {
    clearTimeout(timeout);
    window.removeEventListener('beforeprint', beforePrint);
    window.removeEventListener('afterprint', cleanup);
    root.remove();style.remove();
    document.body.classList.remove('balance-sheet-printing');
    button.disabled = false;
    JOURNAL_PRINTING = false;
  };
  try {
    document.body.appendChild(root);document.head.appendChild(style);
    if (document.fonts?.ready) await document.fonts.ready;
    document.body.classList.add('balance-sheet-printing');
    window.addEventListener('beforeprint', beforePrint);
    window.addEventListener('afterprint', cleanup);
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    window.print();
    if (JOURNAL_PRINTING && !started){
      timeout = setTimeout(() => {
        if (started) return;
        cleanup();message.textContent = 'Yazdırma penceresi açılmadı. Programı ayrı bir tarayıcıda açıp tekrar deneyin.';
      }, 2000);
    }
  } catch (error){
    cleanup();message.textContent = error.message || 'Bilanço yazdırılamadı.';
  }
}

function initBalanceSheetPanel(){
  for (const mode of ['summary','accounts','groups']){
    document.getElementById('balance-show-'+mode).addEventListener('change', event => setBalanceSheetView(event.target.checked ? mode : 'default'));
  }
  document.getElementById('balanceSheetPrint').addEventListener('click', printBalanceSheet);
  const content = document.getElementById('balanceSheetContent');
  content.addEventListener('click', event => {
    if (event.target.closest('[data-balance-new-voucher]')) activateWorkspaceTab('tab-voucher', { focus:true });
  });
  content.addEventListener('dblclick', event => {
    const row = event.target.closest('[data-balance-account]');
    if (row) openBalanceSheetAccount(row.dataset.balanceAccount);
  });
  content.addEventListener('keydown', event => {
    if (event.key !== 'Enter') return;
    const row = event.target.closest('[data-balance-account]');
    if (row){ event.preventDefault();openBalanceSheetAccount(row.dataset.balanceAccount); }
  });
}
