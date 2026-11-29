// Büyük Defter, aynı veri modelindeki gerçek hareketleri hesap bazında okur.
// Tutarlar tam sayı kuruştur; alt hesaplar ana hesaba tekrar eklenmez.
let GENERAL_LEDGER_PRINTING = false;

function getGeneralLedgerAccounts(vouchers = DB.vouchers){
  const accounts = new Map();
  const ordered = [...vouchers].sort((a, b) => ymd(a.date).localeCompare(ymd(b.date)) || toVoucherNoNum(a.no) - toVoucherNoNum(b.no));
  for (const voucher of ordered){
    for (const line of voucher.lines || []){
      const code = String(line.account || '').trim();
      const debit = Math.round(toNum(line.debit) * 100);
      const credit = Math.round(toNum(line.credit) * 100);
      if (!code || (debit <= 0 && credit <= 0)) continue;
      if (!accounts.has(code)){
        accounts.set(code, { code, name:getAccName(code), debitEntries:[], creditEntries:[], debitTotal:0, creditTotal:0 });
      }
      const account = accounts.get(code);
      const movement = {
        key:ymd(voucher.date) + '|' + String(voucher.no),
        no:String(voucher.no), date:ymd(voucher.date), desc:String(line.desc || voucher.desc || '')
      };
      if (debit > 0){
        account.debitEntries.push({ ...movement, amount:debit });
        account.debitTotal += debit;
      }
      if (credit > 0){
        account.creditEntries.push({ ...movement, amount:credit });
        account.creditTotal += credit;
      }
    }
  }
  return [...accounts.values()]
    .sort((a, b) => a.code.localeCompare(b.code, 'tr', { numeric:true }))
    .map(account => ({
      ...account,
      debitBalance:Math.max(account.debitTotal - account.creditTotal, 0),
      creditBalance:Math.max(account.creditTotal - account.debitTotal, 0)
    }));
}

function generalLedgerMovementHTML(entry, print){
  if (!entry) return '';
  const content = `<span class="general-ledger-number">M${escapeHTML(entry.no)}</span><span class="general-ledger-amount">${fmt(entry.amount / 100)}</span>`;
  if (print) return `<span class="general-ledger-movement">${content}</span>`;
  const title = `${dmyFromISO(entry.date)} · Fiş ${entry.no}${entry.desc ? ' · ' + entry.desc : ''}`;
  return `<a class="general-ledger-movement" href="#voucherPanel" data-ledger-voucher="${escapeHTML(entry.key)}" title="${escapeHTML(title)}" aria-label="Fiş ${escapeHTML(entry.no)}, ${escapeHTML(dmyFromISO(entry.date))}, ${fmt(entry.amount / 100)} TL. Fişi aç.">${content}</a>`;
}

function generalLedgerCardHTML(account, { print = false } = {}){
  const rowCount = Math.max(account.debitEntries.length, account.creditEntries.length);
  const rows = Array.from({ length:rowCount }, (_, index) => `<tr><td>${generalLedgerMovementHTML(account.debitEntries[index], print)}</td><td>${generalLedgerMovementHTML(account.creditEntries[index], print)}</td></tr>`).join('');
  const title = `${account.code} ${account.name}`.trim();
  const debitBalance = account.creditBalance ? '' : `Bakiye ${fmt(account.debitBalance / 100)}`;
  const creditBalance = account.creditBalance ? `Bakiye ${fmt(account.creditBalance / 100)}` : '';
  return `<article class="general-ledger-card" data-ledger-account="${escapeHTML(account.code)}">
    <h3 title="${escapeHTML(title)}"><span class="general-ledger-code">${escapeHTML(account.code)}</span> ${escapeHTML(account.name)}</h3>
    <table class="general-ledger-table" aria-label="${escapeHTML(title)} T hesabı">
      <thead><tr><th scope="col">BORÇ</th><th scope="col">ALACAK</th></tr></thead>
      <tbody>${rows}</tbody>
      <tfoot><tr><td>Top. ${fmt(account.debitTotal / 100)}</td><td>Top. ${fmt(account.creditTotal / 100)}</td></tr>
      <tr class="general-ledger-balance"><td>${debitBalance}</td><td>${creditBalance}</td></tr></tfoot>
    </table>
  </article>`;
}

function generalLedgerContentHTML(accounts, { print = false } = {}){
  if (!accounts.length){
    return '<div class="journal-empty"><span aria-hidden="true">∑</span><h3>Henüz kayıt yok</h3><p class="muted">İlk fişi kaydettiğinizde büyük defter otomatik oluşacak.</p><button type="button" data-ledger-new-voucher>Fiş Girişine Git</button></div>';
  }
  return `<div class="general-ledger-grid">${accounts.map(account => generalLedgerCardHTML(account, { print })).join('')}</div>`;
}

function renderGeneralLedgerPanel(){
  document.getElementById('generalLedgerMessage').textContent = '';
  document.getElementById('generalLedgerContent').innerHTML = generalLedgerContentHTML(getGeneralLedgerAccounts());
}

function buildGeneralLedgerPrintHTML(accounts){
  return `<h1 class="general-ledger-print-title">Büyük Defter (T Hesapları)</h1><p class="general-ledger-print-note">M: Fiş numarasıdır. Tutarlar Türk lirası olarak gösterilir.</p>${generalLedgerContentHTML(accounts, { print:true })}`;
}

async function printGeneralLedger(){
  if (GENERAL_LEDGER_PRINTING || JOURNAL_PRINTING) return;
  const accounts = getGeneralLedgerAccounts();
  const message = document.getElementById('generalLedgerMessage');
  message.textContent = '';
  if (!accounts.length){ message.textContent = 'Yazdırılacak büyük defter kaydı yok.'; return; }
  GENERAL_LEDGER_PRINTING = true;
  const button = document.getElementById('generalLedgerPrint');
  button.disabled = true;
  const root = document.createElement('div');
  root.id = 'generalLedgerPrintRoot';
  root.innerHTML = buildGeneralLedgerPrintHTML(accounts);
  const style = document.createElement('style');
  style.textContent = '@page { size:A4 portrait; margin:8mm; }';
  let previewStarted = false;
  let timeout;
  const onBeforePrint = () => { previewStarted = true; };
  const cleanup = () => {
    clearTimeout(timeout);
    window.removeEventListener('beforeprint', onBeforePrint);
    window.removeEventListener('afterprint', cleanup);
    root.remove();
    style.remove();
    document.body.classList.remove('general-ledger-printing');
    button.disabled = false;
    GENERAL_LEDGER_PRINTING = false;
  };
  try {
    document.body.appendChild(root);
    document.head.appendChild(style);
    if (document.fonts?.ready) await document.fonts.ready;
    document.body.classList.add('general-ledger-printing');
    window.addEventListener('beforeprint', onBeforePrint);
    window.addEventListener('afterprint', cleanup);
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    window.print();
    if (GENERAL_LEDGER_PRINTING && !previewStarted){
      timeout = setTimeout(() => {
        if (previewStarted) return;
        cleanup();
        message.textContent = 'Yazdırma penceresi açılmadı. Programı ayrı bir tarayıcıda açıp tekrar deneyin.';
      }, 2000);
    }
  } catch (error){
    cleanup();
    message.textContent = error.message || 'Büyük defter yazdırılamadı.';
  }
}

function initGeneralLedgerPanel(){
  document.getElementById('generalLedgerPrint').addEventListener('click', printGeneralLedger);
  document.getElementById('generalLedgerContent').addEventListener('click', event => {
    const movement = event.target.closest('[data-ledger-voucher]');
    if (movement){
      event.preventDefault();
      openReferencedVoucher(movement.dataset.ledgerVoucher);
    } else if (event.target.closest('[data-ledger-new-voucher]')){
      activateWorkspaceTab('tab-voucher', { focus:true });
    }
  });
}
