// Baskı yalnızca kayıtlı fişleri okur; taslağı, filtreleri ve veri modelini değiştirmez.
const BULK_PRINT_ITEMS = ['journal', 'ledger', 'trial', 'income', 'balance'];

function planBulkPrint(selected, pairFinancialReports = false){
  const ordered = BULK_PRINT_ITEMS.filter(id => selected.includes(id));
  const groups = [];
  for (let index = 0; index < ordered.length; index++){
    if (ordered[index] === 'income' && ordered[index + 1] === 'balance' && pairFinancialReports){
      groups.push(['income', 'balance']);
      index++;
    } else groups.push([ordered[index]]);
  }
  return groups;
}

// Mevcut bilanço üreticisinin aynı hesaplanmış verileri, etkileşimsiz baskıda kullanılır.
function balanceSheetStaticHTML(data){
  const column = (mains, left) => {
    let total = 0;
    const rows = [];
    for (const main of mains){
      const groups = main.groups.filter(code => data.groups[code]?.accounts.length);
      if (!groups.length) continue;
      const sum = groups.reduce((value, code) => value + data.groups[code].sum, 0);
      total += sum;
      rows.push(`<tr class="bulk-subtotal"><th>${escapeHTML(main.code)} ${escapeHTML(data.names[main.code])}</th><td class="right">${fmt(sum)}</td></tr>`);
      for (const code of groups){
        const group = data.groups[code];
        rows.push(`<tr class="bulk-subtotal"><th>${escapeHTML(code)} ${escapeHTML(data.names[code])}</th><td class="right">${fmt(group.sum)}</td></tr>`);
        for (const account of [...group.accounts].sort((a,b) => a.code.localeCompare(b.code))){
          rows.push(`<tr><td>${escapeHTML(account.code)}. ${escapeHTML(account.name)}</td><td class="right">${fmt(account.amount)}</td></tr>`);
        }
      }
    }
    return { total, html:`<table class="bulk-data-table"><tbody>${rows.join('')}</tbody><tfoot><tr><th>${left ? 'VARLIK (AKTİF) TOPLAMI' : 'KAYNAKLAR (PASİF) TOPLAMI'}</th><td class="right">${fmt(total)}</td></tr></tfoot></table>` };
  };
  const left = column(data.leftMains, true);
  const right = column(data.rightMains, false);
  const diff = left.total - right.total;
  const note = Math.abs(diff) < 0.005 ? '' : `<p class="bulk-balance-warning">Bilanço eşit değil. Fark: ${fmt(Math.abs(diff))} TL. Dönem kârı/zararı otomatik eklenmemiştir.</p>`;
  return `<div class="bulk-balance-grid">${left.html}${right.html}</div>${note}`;
}

function bulkTrialHTML(accounts){
  const totals = [0,0,0,0];
  const rows = accounts.map(account => {
    const amounts = [account.debitTotal,account.creditTotal,account.debitBalance,account.creditBalance];
    amounts.forEach((amount,index) => { totals[index] += amount; });
    return `<tr><td>${escapeHTML(account.code)}</td><td>${escapeHTML(account.name)}</td>${amounts.map(amount => `<td class="right">${fmt(amount / 100)}</td>`).join('')}</tr>`;
  }).join('');
  return `<table class="bulk-data-table bulk-trial-table"><thead><tr><th>Kod</th><th>Hesap Adı</th><th>Borç Toplamı</th><th>Alacak Toplamı</th><th>Borç Bakiyesi</th><th>Alacak Bakiyesi</th></tr></thead><tbody>${rows}</tbody><tfoot><tr><th colspan="2">GENEL TOPLAM</th>${totals.map(amount => `<td class="right">${fmt(amount / 100)}</td>`).join('')}</tr></tfoot></table>`;
}

function bulkReportHTML(id, content){
  const titles = { ledger:'Büyük Defter (T Hesapları)', trial:'Mizan', income:'Gelir Tablosu', balance:'Bilanço' };
  return `<section class="bulk-report-section" data-bulk-report="${id}"><h1>${titles[id]}</h1>${content}</section>`;
}

function bulkJournalHTML(measureRoot){
  const options = journalDisplayOptions();
  const ruler = document.createElement('div');
  ruler.style.height = '260mm';
  measureRoot.appendChild(ruler);
  const height = ruler.getBoundingClientRect().height;
  ruler.style.height = '3mm';
  const gap = ruler.getBoundingClientRect().height;
  ruler.remove();
  const measure = (entry, wide) => {
    measureRoot.style.width = wide ? '194mm' : '94mm';
    measureRoot.innerHTML = journalCardHTML(entry, { ...options, print:true, wide });
    return measureRoot.firstElementChild.getBoundingClientRect().height;
  };
  const pages = paginateJournal(getJournalEntries(), measure, { twoColumns:true, height, gap });
  return `<section data-bulk-report="journal">${journalPrintPagesHTML(pages, options)}</section>`;
}

async function buildBulkPrintHTML(selected, measureRoot){
  const accounts = getGeneralLedgerAccounts();
  const reports = {};
  if (selected.includes('ledger')) reports.ledger = bulkReportHTML('ledger', generalLedgerContentHTML(accounts, { print:true }));
  if (selected.includes('trial')) reports.trial = bulkReportHTML('trial', bulkTrialHTML(accounts));
  if (selected.includes('income')){
    // Eski raporun sabit sütun stillerini taşımadan aynı tutarları kullan.
    const income = makeIncomeReportHTML().replace(/<style>[\s\S]*?<\/style>/g, '');
    reports.income = bulkReportHTML('income', income);
  }
  if (selected.includes('balance')) reports.balance = bulkReportHTML('balance', makeBalanceSheetReportHTML());
  let pair = false;
  if (reports.income && reports.balance){
    measureRoot.style.width = '194mm';
    measureRoot.innerHTML = `<div class="bulk-print-report bulk-financial-pair">${reports.income}${reports.balance}</div>`;
    const contentHeight = measureRoot.firstElementChild.getBoundingClientRect().height;
    const ruler = document.createElement('div');
    ruler.style.height = '276mm';
    measureRoot.appendChild(ruler);
    pair = contentHeight <= ruler.getBoundingClientRect().height - 8;
  }
  const parts = [];
  for (const group of planBulkPrint(selected, pair)){
    parts.push(group[0] === 'journal'
      ? `<div class="bulk-print-report">${bulkJournalHTML(measureRoot)}</div>`
      : `<div class="bulk-print-report${group.length > 1 ? ' bulk-financial-pair' : ''}">${group.map(id => reports[id]).join('')}</div>`);
  }
  return parts.join('');
}

function selectedBulkReports(){
  return Array.from(document.querySelectorAll('#bulkPrintOptions input:checked'), input => input.value);
}

function updateBulkPrintButton(){
  document.getElementById('bulkPrintButton').disabled = JOURNAL_PRINTING || GENERAL_LEDGER_PRINTING || !selectedBulkReports().length;
}

async function printSelectedReports(){
  if (JOURNAL_PRINTING || GENERAL_LEDGER_PRINTING) return;
  const selected = selectedBulkReports();
  const message = document.getElementById('bulkPrintMessage');
  message.textContent = '';
  if (!planBulkPrint(selected).length){ message.textContent = 'En az bir rapor seçin.'; return; }
  if (!getGeneralLedgerAccounts().length){ message.textContent = 'Yazdırılacak kayıtlı fiş yok.'; return; }
  JOURNAL_PRINTING = true;
  updateBulkPrintButton();
  const measureRoot = document.createElement('div');
  measureRoot.className = 'journal-print-measure bulk-print-layout';
  measureRoot.setAttribute('aria-hidden', 'true');
  const root = document.createElement('div');
  root.id = 'bulkPrintRoot';
  root.className = 'bulk-print-layout';
  const style = document.createElement('style');
  style.textContent = '@page { size:A4 portrait; margin:8mm; }';
  let started = false;
  let timeout;
  const beforePrint = () => { started = true; };
  const cleanup = () => {
    clearTimeout(timeout);
    window.removeEventListener('beforeprint', beforePrint);
    window.removeEventListener('afterprint', cleanup);
    measureRoot.remove(); root.remove(); style.remove();
    document.body.classList.remove('bulk-printing');
    JOURNAL_PRINTING = false;
    updateBulkPrintButton();
  };
  try {
    document.body.appendChild(measureRoot);
    if (document.fonts?.ready) await document.fonts.ready;
    root.innerHTML = await buildBulkPrintHTML(selected, measureRoot);
    measureRoot.remove();
    document.body.appendChild(root);
    document.head.appendChild(style);
    document.body.classList.add('bulk-printing');
    window.addEventListener('beforeprint', beforePrint);
    window.addEventListener('afterprint', cleanup);
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    window.print();
    if (JOURNAL_PRINTING && !started){
      timeout = setTimeout(() => {
        if (started) return;
        cleanup();
        message.textContent = 'Yazdırma penceresi açılmadı. Programı ayrı bir tarayıcıda açıp tekrar deneyin.';
      }, 2000);
    }
  } catch (error){
    cleanup();
    message.textContent = error.message || 'Raporlar yazdırılamadı.';
  }
}

function initBulkPrintPanel(){
  document.getElementById('bulkPrintOptions').addEventListener('change', () => {
    document.getElementById('bulkPrintMessage').textContent = '';
    updateBulkPrintButton();
  });
  document.getElementById('bulkPrintButton').addEventListener('click', printSelectedReports);
}
