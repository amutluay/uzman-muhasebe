// Yevmiye görünümü, mevcut fişleri değiştirmeden ve yeniden numaralandırmadan okur.
let JOURNAL_PRINTING = false;

function getJournalEntries(vouchers = DB.vouchers){
  return [...vouchers]
    .sort((a, b) => ymd(a.date).localeCompare(ymd(b.date)) || toVoucherNoNum(a.no) - toVoucherNoNum(b.no))
    .map(voucher => {
      const lines = (voucher.lines || []).map(line => ({
        code: String(line.account || ''),
        name: getAccName(line.account),
        debit: Math.round(toNum(line.debit) * 100),
        credit: Math.round(toNum(line.credit) * 100),
        quantity: toNum(line.quantity),
        desc: String(line.desc || '')
      }));
      return {
        key: ymd(voucher.date) + '|' + String(voucher.no),
        no: String(voucher.no),
        date: ymd(voucher.date),
        desc: String(voucher.desc || ''),
        lines: [...lines.filter(line => line.debit > 0), ...lines.filter(line => line.credit > 0)]
      };
    });
}

function journalDisplayOptions(){
  return {
    descriptions: !!document.getElementById('journalLineDescriptions')?.checked,
    mainAccounts: !!document.getElementById('journalMainAccounts')?.checked,
    quantities: !!document.getElementById('journalQuantities')?.checked
  };
}

function journalDisplayLines(lines, mainAccounts){
  if (!mainAccounts) return lines;

  // Borç ve alacak, aynı ana hesaba ait olsa bile ayrı gruplar olarak kalır.
  const groups = new Map();
  const rows = [];
  for (const line of lines){
    if (!line.code.includes('.')){
      rows.push(line);
      continue;
    }
    const root = getRootMain(line.code);
    const key = `${root}|${line.credit > 0 ? 'A' : 'B'}`;
    if (!groups.has(key)){
      const summary = { code:root, name:getAccName(root), debit:0, credit:0, desc:'', isSummary:true };
      const group = { summary, children:[] };
      groups.set(key, group);
      rows.push(group);
    }
    const { summary, children } = groups.get(key);
    summary.debit += line.debit;
    summary.credit += line.credit;
    children.push({ ...line, isChild:true });
  }
  return rows.flatMap(row => row.summary ? [row.summary, ...row.children] : [row]);
}

function journalCardHTML(entry, { descriptions = false, mainAccounts = false, quantities = false, print = false, wide = false } = {}){
  const safe = escapeHTML;
  const no = safe(entry.no.padStart(4, '0'));
  const rows = journalDisplayLines(entry.lines, mainAccounts).map(line => `<tr${line.isSummary ? ' class="journal-main-account"' : ''}>
    <td class="journal-account${line.credit > 0 ? ' journal-credit' : ''}${line.isChild ? ' journal-subaccount' : ''}"><span class="journal-code">${safe(line.code)}</span> ${safe(line.name)}${line.desc.trim() ? `<span class="journal-line-description"${descriptions ? '' : ' hidden'}> (${safe(line.desc.trim())})</span>` : ''}</td>
    <td class="journal-number">${line.debit ? fmt(line.debit / 100) : ''}</td>
    <td class="journal-number">${line.credit ? fmt(line.credit / 100) : ''}</td>${quantities ? `<td class="journal-number">${line.quantity ? fmt(line.quantity) : ''}</td>` : ''}
  </tr>`).join('');
  const totals = mainAccounts || quantities ? `<tfoot><tr>
    <th scope="row">Madde Toplamı</th>
    <td class="journal-number">${fmt(entry.lines.reduce((sum, line) => sum + line.debit, 0) / 100)}</td>
    <td class="journal-number">${fmt(entry.lines.reduce((sum, line) => sum + line.credit, 0) / 100)}</td>${quantities ? '<td></td>' : ''}
  </tr></tfoot>` : '';
  const meta = `<div class="journal-meta"><span>Fiş No: ${no}</span><span>Tarih: <time datetime="${safe(entry.date)}">${safe(dmyFromISO(entry.date))}</time></span></div>`;
  const attributes = print ? '' : ` data-journal-key="${safe(entry.key)}" tabindex="0" aria-label="Fiş ${safe(entry.no)}, ${safe(dmyFromISO(entry.date))}. Açmak için Enter tuşuna basın." title="Fişi açmak için çift tıklayın"`;
  return `<article class="${print ? 'journal-print-card' : 'journal-entry'}${wide ? ' journal-print-wide' : ''}"${attributes}>
    ${print ? meta : ''}<table class="journal-table${quantities ? ' journal-with-quantity' : ''}"><thead><tr><th>${print ? 'Hesap' : meta}</th><th>Borç</th><th>Alacak</th>${quantities ? '<th>Miktar</th>' : ''}</tr></thead><tbody>${rows}</tbody>${totals}</table>
    <div class="journal-description"><strong>Açıklama:</strong><span>${safe(entry.desc || '—')}</span></div>
  </article>`;
}

function renderJournalPanel(){
  const list = document.getElementById('journalList');
  if (!list) return;
  const entries = getJournalEntries();
  const options = journalDisplayOptions();
  document.getElementById('journalMessage').textContent = '';
  list.innerHTML = entries.length
    ? entries.map(entry => journalCardHTML(entry, options)).join('')
    : '<div class="journal-empty"><span aria-hidden="true">∑</span><h3>Henüz kayıt yok</h3><p class="muted">İlk fişi kaydettiğinizde yevmiye defteri otomatik oluşacak.</p><button type="button" data-journal-voucher>Fiş Girişine Git</button></div>';
}

// Ölçülmüş fişleri bölmeden, soldan sağa ve yukarıdan aşağıya sayfalara dağıt.
function paginateJournal(entries, measure, { twoColumns = false, height, gap } = {}){
  if (!(height > 0) || !Number.isFinite(height) || !Number.isFinite(gap) || gap < 0) {
    throw new Error('Yevmiye baskı ölçüleri geçersiz.');
  }
  const pages = [];
  const columnCount = twoColumns ? 2 : 1;
  let page = null;
  let column = 0;
  let usedHeight = 0;
  const measuredHeight = (entry, wide) => {
    const measured = measure(entry, wide);
    if (!Number.isFinite(measured) || measured <= 0) throw new Error('Yevmiye kaydının baskı ölçüsü alınamadı.');
    return measured;
  };
  const startPage = () => {
    page = { columns:Array.from({ length:columnCount }, () => []), wide:!twoColumns };
    pages.push(page);
    column = 0;
    usedHeight = 0;
  };
  for (const entry of entries){
    const entryHeight = measuredHeight(entry, !twoColumns);
    if (entryHeight > height){
      if (!twoColumns || measuredHeight(entry, true) > height) {
        throw new Error(`${entry.no} numaralı fiş bölünmeden bir A4 sayfasına sığmıyor.`);
      }
      pages.push({ columns:[[entry]], wide:true });
      page = null;
      continue;
    }
    if (!page) startPage();
    if (usedHeight + (page.columns[column].length ? gap : 0) + entryHeight > height){
      column++;
      usedHeight = 0;
      if (column === columnCount) startPage();
    }
    usedHeight += (page.columns[column].length ? gap : 0) + entryHeight;
    page.columns[column].push(entry);
  }
  let debitTotal = 0;
  let creditTotal = 0;
  for (const current of pages){
    for (const entry of current.columns.flat()){
      for (const line of entry.lines){
        debitTotal += line.debit;
        creditTotal += line.credit;
      }
    }
    current.debitTotal = debitTotal;
    current.creditTotal = creditTotal;
  }
  return pages;
}

function journalPrintPagesHTML(pages, options){
  return pages.map(page => `<section class="journal-print-page${page.wide ? ' journal-print-single' : ''}">
    <div class="journal-print-content">${page.columns.map(column => `<div class="journal-print-column">${column.map(entry => journalCardHTML(entry, { ...options, print:true, wide:page.wide })).join('')}</div>`).join('')}</div>
    <div class="journal-print-total"><strong>DEVREDEN DAHİL TOPLAM</strong><strong class="journal-number">${fmt(page.debitTotal / 100)}</strong><strong class="journal-number">${fmt(page.creditTotal / 100)}</strong></div>
  </section>`).join('');
}

async function printJournalLayout(twoColumns){
  if (JOURNAL_PRINTING) return;
  const message = document.getElementById('journalMessage');
  const entries = getJournalEntries();
  message.textContent = '';
  if (!entries.length){ message.textContent = 'Yazdırılacak yevmiye kaydı yok.'; return; }
  JOURNAL_PRINTING = true;
  const buttons = [document.getElementById('journalPrintOne'), document.getElementById('journalPrintTwo')];
  buttons.forEach(button => { button.disabled = true; });
  const measureRoot = document.createElement('div');
  measureRoot.className = 'journal-print-measure';
  measureRoot.setAttribute('aria-hidden', 'true');
  const printRoot = document.createElement('div');
  printRoot.id = 'journalPrintRoot';
  const pageStyle = document.createElement('style');
  pageStyle.textContent = '@page { size:A4 portrait; margin:8mm; }';
  let previewStarted = false;
  let previewTimeout;
  const onBeforePrint = () => { previewStarted = true; };
  const cleanup = () => {
    clearTimeout(previewTimeout);
    window.removeEventListener('beforeprint', onBeforePrint);
    window.removeEventListener('afterprint', cleanup);
    measureRoot.remove();
    printRoot.remove();
    pageStyle.remove();
    document.body.classList.remove('journal-printing');
    JOURNAL_PRINTING = false;
    buttons.forEach(button => { button.disabled = false; });
  };
  try {
    const options = journalDisplayOptions();
    document.body.appendChild(measureRoot);
    if (document.fonts?.ready) await document.fonts.ready;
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
    const pages = paginateJournal(entries, measure, { twoColumns, height, gap });
    printRoot.innerHTML = journalPrintPagesHTML(pages, options);
    measureRoot.remove();
    document.body.appendChild(printRoot);
    document.head.appendChild(pageStyle);
    document.body.classList.add('journal-printing');
    window.addEventListener('beforeprint', onBeforePrint);
    window.addEventListener('afterprint', cleanup);
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    // Bazı tarayıcılar baskı penceresi kapanmadan print() çağrısından döner.
    window.print();
    if (JOURNAL_PRINTING && !previewStarted){
      previewTimeout = setTimeout(() => {
        if (previewStarted) return;
        cleanup();
        message.textContent = 'Yazdırma penceresi açılmadı. Yevmiye Defteri’ni ayrı bir tarayıcıda açıp tekrar deneyin.';
      }, 2000);
    }
  } catch (error){
    cleanup();
    message.textContent = error.message || 'Yevmiye yazdırılamadı.';
  }
}

function initJournalPanel(){
  const list = document.getElementById('journalList');
  document.getElementById('journalLineDescriptions').addEventListener('change', event => {
    list.querySelectorAll('.journal-line-description').forEach(span => { span.hidden = !event.target.checked; });
  });
  document.getElementById('journalMainAccounts').addEventListener('change', renderJournalPanel);
  document.getElementById('journalQuantities').addEventListener('change', renderJournalPanel);
  document.getElementById('journalPrintOne').addEventListener('click', () => printJournalLayout(false));
  document.getElementById('journalPrintTwo').addEventListener('click', () => printJournalLayout(true));
  list.addEventListener('click', event => {
    if (event.target.closest('[data-journal-voucher]')) activateWorkspaceTab('tab-voucher', { focus:true });
  });
  list.addEventListener('dblclick', event => {
    const entry = event.target.closest('[data-journal-key]');
    if (entry) openReferencedVoucher(entry.dataset.journalKey);
  });
  list.addEventListener('keydown', event => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    const entry = event.target.closest('[data-journal-key]');
    if (!entry) return;
    event.preventDefault();
    openReferencedVoucher(entry.dataset.journalKey);
  });
}
