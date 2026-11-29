// Referanstaki beş kademeli görünüm; tutarlar tam sayı kuruş olarak toplanır.
const INCOME_STATEMENT_STAGES = [
  { prefixes:['60','61'], title:'NET SATIŞLAR' },
  { prefixes:['62'], title:'BRÜT SATIŞ KÂRI VEYA ZARARI' },
  { prefixes:['63'], title:'FAALİYET KÂRI VEYA ZARARI' },
  { prefixes:['64','65','66','67','68'], title:'DÖNEM KÂRI VEYA ZARARI' },
  { prefixes:['69'], title:'DÖNEM NET KÂRI VEYA ZARARI' },
];

function getIncomeStatementData(){
  const accounts = new Map();
  for (const voucher of DB.vouchers){
    for (const line of voucher.lines || []){
      const account = String(line.account || '');
      if (!/^6\d{2}(?:\.|$)/.test(account)) continue;
      const code = account.slice(0,3);
      const debit = Math.round(toNum(line.debit) * 100);
      const credit = Math.round(toNum(line.credit) * 100);
      if (!debit && !credit) continue;
      if (!accounts.has(code)) accounts.set(code, { code, name:getAccName(code) || '', debit:0, credit:0 });
      const row = accounts.get(code);
      row.debit += debit;
      row.credit += credit;
    }
  }
  const rows = [...accounts.values()].sort((a,b) => a.code.localeCompare(b.code))
    .map(row => ({ ...row, effect:row.credit-row.debit }));
  let total = 0;
  const stages = INCOME_STATEMENT_STAGES.map(stage => {
    const stageRows = rows.filter(row => stage.prefixes.some(prefix => row.code.startsWith(prefix)));
    total += stageRows.reduce((sum,row) => sum+row.effect,0);
    return { title:stage.title, rows:stageRows, total };
  });
  const showNetSales = rows.some(row => row.code === '600') && rows.some(row => row.code >= '601' && row.code <= '612');
  return { rows, stages, result:total, showNetSales };
}

function incomeStatementContentHTML(report, { print = false, showDetails = false } = {}){
  if (!report.rows.length) return '<div class="journal-empty"><span aria-hidden="true">∑</span><h3>Gelir tablosuna ait hareket yok</h3><p class="muted">6xx hesaplarına kayıt yapıldığında gelir tablosu otomatik oluşacak.</p><button type="button" data-income-new-voucher>Fiş Girişine Git</button></div>';
  const rows = report.stages.map((stage,index) => {
    const accounts = stage.rows.map(row => {
      const attrs = print ? '' : ` data-income-account="${escapeHTML(row.code)}" tabindex="0" title="${escapeHTML(row.code)} hesabının ekstresini açmak için çift tıklayın veya Enter tuşuna basın."`;
      const negative = row.effect < 0 && !/\(-\)\s*$/.test(row.name) ? ' (-)' : '';
      const details = showDetails ? `<td class="income-statement-number">${fmt(row.debit/100)}</td><td class="income-statement-number">${fmt(row.credit/100)}</td>` : '';
      return `<tr${attrs}><td><span class="income-statement-code">${escapeHTML(row.code)}</span> ${escapeHTML(row.name)}${negative}</td>${details}<td class="income-statement-number">${fmt(row.effect/100)}</td></tr>`;
    }).join('');
    const subtotal = index === 0 && !report.showNetSales ? '' : `<tr class="income-statement-subtotal${index === report.stages.length-1 ? ' income-statement-final' : ''}"><th scope="row" colspan="${showDetails ? 3 : 1}">${escapeHTML(stage.title)}</th><td class="income-statement-number">${fmt(stage.total/100)}</td></tr>`;
    return accounts+subtotal;
  }).join('');
  const detailHeaders = showDetails ? '<th scope="col" class="income-statement-number">Borç</th><th scope="col" class="income-statement-number">Alacak</th>' : '';
  return `<div class="income-statement-scroll"><table class="income-statement-table" aria-label="Gelir tablosu"><thead><tr><th scope="col">Hesap</th>${detailHeaders}<th scope="col" class="income-statement-number">TL Tutar</th></tr></thead><tbody>${rows}</tbody></table></div><p class="income-statement-note muted">7xx hesapları bu rapora otomatik aktarılmaz. Dönem sonu aktarım fişleri elle girilebilir. Tüm kayıtlı fişler kullanılır. Tutarlar TL'dir.</p>`;
}

function renderIncomeStatementPanel(){
  document.getElementById('incomeStatementMessage').textContent = '';
  document.getElementById('incomeStatementContent').innerHTML = incomeStatementContentHTML(getIncomeStatementData(), {
    showDetails:document.getElementById('incomeStatementShowDetails').checked,
  });
}

function openIncomeStatementAccount(code){
  if (!getIncomeStatementData().rows.some(row => row.code === code)) return;
  openReportInNewTab('Hesap Ekstresi', makeLedgerReportHTML(code, { includeChildren:true }));
}

function buildIncomeStatementPrintHTML(report, { showDetails = false } = {}){
  return `<h1>Gelir Tablosu</h1>${incomeStatementContentHTML(report,{print:true,showDetails})}`;
}

async function printIncomeStatement(){
  if (JOURNAL_PRINTING || GENERAL_LEDGER_PRINTING) return;
  const report = getIncomeStatementData();
  const message = document.getElementById('incomeStatementMessage');
  message.textContent = '';
  if (!report.rows.length){ message.textContent = 'Yazdırılacak gelir tablosu hareketi yok.'; return; }
  JOURNAL_PRINTING = true;
  const button = document.getElementById('incomeStatementPrint');
  button.disabled = true;
  const root = document.createElement('div');
  root.id = 'incomeStatementPrintRoot';
  root.innerHTML = buildIncomeStatementPrintHTML(report, {
    showDetails:document.getElementById('incomeStatementShowDetails').checked,
  });
  const style = document.createElement('style');
  style.textContent = '@page { size:A4 portrait; margin:8mm; }';
  let started = false, timeout;
  const beforePrint = () => { started = true; };
  const cleanup = () => {
    clearTimeout(timeout);
    window.removeEventListener('beforeprint', beforePrint);
    window.removeEventListener('afterprint', cleanup);
    root.remove();style.remove();
    document.body.classList.remove('income-statement-printing');
    button.disabled = false;
    JOURNAL_PRINTING = false;
  };
  try {
    document.body.appendChild(root);document.head.appendChild(style);
    if (document.fonts?.ready) await document.fonts.ready;
    document.body.classList.add('income-statement-printing');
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
    cleanup();message.textContent = error.message || 'Gelir tablosu yazdırılamadı.';
  }
}

function initIncomeStatementPanel(){
  document.getElementById('incomeStatementShowDetails').addEventListener('change', renderIncomeStatementPanel);
  document.getElementById('incomeStatementPrint').addEventListener('click', printIncomeStatement);
  const content = document.getElementById('incomeStatementContent');
  content.addEventListener('click', event => {
    if (event.target.closest('[data-income-new-voucher]')) activateWorkspaceTab('tab-voucher', { focus:true });
  });
  content.addEventListener('dblclick', event => {
    const row = event.target.closest('[data-income-account]');
    if (row) openIncomeStatementAccount(row.dataset.incomeAccount);
  });
  content.addEventListener('keydown', event => {
    if (event.key !== 'Enter') return;
    const row = event.target.closest('[data-income-account]');
    if (row){ event.preventDefault();openIncomeStatementAccount(row.dataset.incomeAccount); }
  });
}
