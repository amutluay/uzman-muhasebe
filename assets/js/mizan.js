// ---------- Mizan ----------
function highlightMizanSelection(){
  const rows = document.querySelectorAll('#mizanTable tbody tr');
  let found = false;
  rows.forEach(row=>{
    const code = row.dataset && row.dataset.code;
    const match = CURRENT_MIZAN_SELECTED_CODE && code === CURRENT_MIZAN_SELECTED_CODE;
    if (match) found = true;
    row.classList.toggle('mizan-row-selected', !!match);
  });
  if (!found) CURRENT_MIZAN_SELECTED_CODE = null;
}

function openMizanAccount(code){
  if (!code) return;
  const range=getMizanDateRangeFromFilters();
  openReportInNewTab('Hesap Ekstresi', makeLedgerReportHTML(code, range));
}

function getMizanDateRangeFromFilters(){
  const mzFromEl = document.getElementById('mzFrom');
  const mzToEl = document.getElementById('mzTo');
  const mzFromMonthEl = document.getElementById('mzFromMonth');
  const mzToMonthEl = document.getElementById('mzToMonth');
  const mzMonthlyRangeEl = document.getElementById('mzMonthlyRange');

  const currentYear = new Date().getFullYear();
  const mkStart = (month)=> new Date(currentYear, month - 1, 1);
  const mkEnd = (month)=> new Date(currentYear, month, 0);

  const monthlyRange = parseInt(mzMonthlyRangeEl?.value || '', 10);
  let from = null;
  let to = null;

  if (Number.isInteger(monthlyRange) && monthlyRange >= 1 && monthlyRange <= 12){
    from = mkStart(1);
    to = mkEnd(monthlyRange);
    if (mzFromMonthEl) mzFromMonthEl.value = '1';
    if (mzToMonthEl) mzToMonthEl.value = String(monthlyRange);
  } else {
    const fromMonth = parseInt(mzFromMonthEl?.value || '', 10);
    const toMonth = parseInt(mzToMonthEl?.value || '', 10);
    from = (Number.isInteger(fromMonth) && fromMonth >= 1 && fromMonth <= 12)
      ? mkStart(fromMonth)
      : parseDateInput(mzFromEl?.value || '');
    to = (Number.isInteger(toMonth) && toMonth >= 1 && toMonth <= 12)
      ? mkEnd(toMonth)
      : parseDateInput(mzToEl?.value || '');
  }

  if (mzFromEl) mzFromEl.value = from ? ymd(from) : '';
  if (mzToEl) mzToEl.value = to ? ymd(to) : '';
  return { from, to };
}

function renderMizan(){
  const { from, to } = getMizanDateRangeFromFilters();
  const mizanType = document.getElementById('mizanType').value;

  // 1. Doğrudan hareket olan hesapların bakiyelerini hesapla
  const directBalances = {}; // Sadece fiş kaydı yapılan hesaplar

  DB.vouchers.forEach(v => {
    const d = parseDateInput(ymd(v.date));
    if (from && d < from) return;
    if (to   && d > to)   return;

    (v.lines || []).forEach(ln => {
      const code = ln.account;
      if (!directBalances[code]) directBalances[code] = { debit: 0, credit: 0, quantity: 0 };
      directBalances[code].debit += toNum(ln.debit);
      directBalances[code].credit += toNum(ln.credit);

      const qtyValue = toNum(ln.quantity);
      if (qtyValue !== 0) {
        const accMeta = getAccMeta(code);
        const accSide = accMeta.side;
        if (accSide === 'B') {
          if (toNum(ln.debit) > 0) directBalances[code].quantity += qtyValue;
          else if (toNum(ln.credit) > 0) directBalances[code].quantity -= qtyValue;
        } else if (accSide === 'A') {
          if (toNum(ln.credit) > 0) directBalances[code].quantity += qtyValue;
          else if (toNum(ln.debit) > 0) directBalances[code].quantity -= qtyValue;
        }
      }
    });
  });

  // 2. Mizan türüne göre gösterilecek hesapları belirle
  const displayCodes = new Set();
  
  if (mizanType === 'ana') {
    // Ana Hesap Mizan: Sadece ana hesapları (3 haneli) göster
    Object.keys(directBalances).forEach(code => {
      const rootCode = code.slice(0, 3);
      displayCodes.add(rootCode);
    });
  } else if (mizanType === 'alt') {
    // Alt Hesap Mizan: Sadece alt hesapları göster
    Object.keys(directBalances).forEach(code => {
      if (code.includes('.')) {
        displayCodes.add(code);
      }
    });
  } else {
    // Detay Mizan: Tüm hesapları göster (mevcut davranış)
    Object.keys(directBalances).forEach(code => {
      displayCodes.add(code);
      // Bu hesabın tüm ebeveyn hesaplarını da ekle
      splitAncestors(code).forEach(ancestor => displayCodes.add(ancestor));
    });
  }

  // 3. Her hesap için hiyerarşik bakiyeleri hesapla
  const hierarchicalBalances = {}; // Tüm hesaplar için bakiyeler (alt hesaplar dahil)
  
  function calculateHierarchicalBalance(accountCode) {
    if (hierarchicalBalances[accountCode] !== undefined) {
      return hierarchicalBalances[accountCode];
    }

    // Doğrudan bakiye (eğer varsa)
    const direct = directBalances[accountCode] || { debit: 0, credit: 0, quantity: 0 };
    let totalDebit = direct.debit;
    let totalCredit = direct.credit;
    let totalQuantity = direct.quantity;

    // Alt hesapların bakiyelerini topla (sadece detay mizan için)
    if (mizanType === 'detay' || mizanType === 'ana') {
      Object.keys(directBalances).forEach(childCode => {
        if (childCode !== accountCode && childCode.startsWith(accountCode + '.')) {
          // Bu, accountCode'un doğrudan veya dolaylı alt hesabı mı kontrol et
          const childBalance = directBalances[childCode];
          totalDebit += childBalance.debit;
          totalCredit += childBalance.credit;
          totalQuantity += childBalance.quantity;
        }
      });
    }

    hierarchicalBalances[accountCode] = { 
      debit: totalDebit, 
      credit: totalCredit, 
      quantity: totalQuantity 
    };
    return hierarchicalBalances[accountCode];
  }

  // 4. Görüntüleme için satırları oluştur
  const rows = [];
  displayCodes.forEach(code => {
    const balance = calculateHierarchicalBalance(code);
    
    const accMeta = getAccMeta(code);
    const diff = balance.debit - balance.credit;
    const side = diff >= 0 ? 'B' : 'A';
    const bal = Math.abs(diff);
    const expectedSide = accMeta.side;
    const mismatch = expectedSide && expectedSide !== side && bal > 0;
    const note = mismatch ? 'ters bakiye' : '';

    const borcBakiye = diff >= 0 ? diff : 0;
    const alacakBakiye = diff < 0 ? -diff : 0;

    // Fiş sayısını hesapla - bu hesap kodu için kaç farklı fişte işlem yapılmış
    let voucherCount = 0;
    const voucherNumbers = new Set();
    DB.vouchers.forEach(voucher => {
      const d = parseDateInput(ymd(voucher.date));
      if (from && d < from) return;
      if (to && d > to) return;
      
      voucher.lines.forEach(line => {
        if (String(line.account) === String(code) && 
            (toNum(line.debit) > 0 || toNum(line.credit) > 0)) {
          voucherNumbers.add(voucher.no);
        }
      });
    });
    voucherCount = voucherNumbers.size;

    rows.push({
      code: code,
      name: accMeta.name,
      expected: expectedSide,
      debit: balance.debit,
      credit: balance.credit,
      quantity: balance.quantity,
      side: side,
      balance: bal,
      borcBakiye: borcBakiye,
      alacakBakiye: alacakBakiye,
      mismatch: mismatch,
      note: note,
      hasDirectMovement: directBalances[code] !== undefined,
      voucherCount: voucherCount
    });
  });

  // 5. Kod sırasına göre sırala ve render et
  rows.sort((a, b) => a.code.localeCompare(b.code));

  const tb = document.querySelector('#mizanTable tbody');
  tb.innerHTML = '';

  rows.forEach(r => {
    const tr = document.createElement('tr');
    if (r.mismatch) tr.classList.add('warn');

    const isMainAccount = r.code.split('.').length === 1;
    const hasDirectMovement = r.hasDirectMovement;
    
    // Ana hesaplar için stil
    if (isMainAccount) {
      tr.style.backgroundColor = '#fff';
      tr.style.color = '#000';
      tr.style.fontWeight = '400';
      tr.style.fontStyle = 'normal';
      tr.style.fontSize = '13px';
    } else {
      tr.style.backgroundColor = '#fff';
      tr.style.color = '#2563eb';
    }

    // Doğrudan hareket olmayan hesaplar için farklı stil
    if (!hasDirectMovement && mizanType === 'detay' && !isMainAccount) {
      tr.style.fontStyle = 'italic';
      tr.style.opacity = '0.8';
    }

    if (r.mismatch) {
      tr.style.backgroundColor = '#fce7f3';
    }

    tr.dataset.code = r.code;
    tr.addEventListener('click', ()=>{
      CURRENT_MIZAN_SELECTED_CODE = r.code;
      highlightMizanSelection();
    });
    tr.addEventListener('dblclick', ()=>{
      CURRENT_MIZAN_SELECTED_CODE = r.code;
      highlightMizanSelection();
      openMizanAccount(r.code);
    });

    tr.innerHTML = `
      <td title="${escapeHTML(r.code)}">${escapeHTML(r.code)}</td>
      <td title="${escapeHTML(r.name)}">${escapeHTML(r.name)}</td>
      <td class="right">${fmtNoZero(r.debit)}</td>
      <td class="right">${fmtNoZero(r.credit)}</td>
      <td class="right">${fmtNoZero(r.borcBakiye)}</td>
      <td class="right">${fmtNoZero(r.alacakBakiye)}</td>
      <td data-mizan-detail hidden>${r.side}</td>
      <td class="right" data-mizan-detail hidden>${fmtNoZero(r.quantity)}</td>
      <td data-mizan-detail hidden>${escapeHTML(r.note)}</td>
      <td class="right" data-mizan-detail hidden>${fmtIntNoZero(r.voucherCount)}</td>
    `;
    tb.appendChild(tr);
  });

  // 6. Genel toplamları hesapla
  let totalDebit = 0, totalCredit = 0, totalBorcBakiye = 0, totalAlacakBakiye = 0, totalQuantity = 0;
  
  if (mizanType === 'ana') {
    // Ana hesap mizan için: ana hesapların toplamlarını kullan
    displayCodes.forEach(code => {
      const balance = hierarchicalBalances[code];
      if (balance) {
        totalDebit += balance.debit;
        totalCredit += balance.credit;
        const diff = balance.debit - balance.credit;
        if (diff >= 0) {
          totalBorcBakiye += diff;
        } else {
          totalAlacakBakiye -= diff;
        }
        totalQuantity += balance.quantity;
      }
    });
  } else {
    // Detay ve alt hesap mizan için: doğrudan hareket olan hesaplardan hesapla
    Object.values(directBalances).forEach(b => {
      totalDebit += b.debit;
      totalCredit += b.credit;
      const diff = b.debit - b.credit;
      if (diff >= 0) {
        totalBorcBakiye += diff;
      } else {
        totalAlacakBakiye -= diff;
      }
      totalQuantity += b.quantity;
    });
  }
  
  document.getElementById('tDB').textContent = fmtNoZero(totalDebit);
  document.getElementById('tCR').textContent = fmtNoZero(totalCredit);
  document.getElementById('tBorcBakiye').textContent = fmtNoZero(totalBorcBakiye);
  document.getElementById('tAlacakBakiye').textContent = fmtNoZero(totalAlacakBakiye);
  document.getElementById('tMiktar').textContent = fmtNoZero(totalQuantity);

  updateAlertsPanel({ directBalances, dateRange: { from, to } });

  highlightMizanSelection();
  updateMizanLayout();
}

function updateAlertsPanel({ directBalances = {}, dateRange = {} } = {}){
  const panel = document.getElementById('alertsList');
  const container = document.getElementById('alertsContent');
  const alertsFieldset = document.getElementById('alertsFieldset');
  if (!panel) return;

  const EPS = 1e-2;
  const messages = [];
  const aggregated = {};
  const fromDate = dateRange.from || null;
  const toDate = dateRange.to || null;
  const suffixes = ['01', '02', '03'];
  const qtyTotals = suffixes.reduce((acc, s) => {
    acc[s] = { invDebit: 0, salesCredit: 0 };
    return acc;
  }, {});

  Object.entries(directBalances).forEach(([code, bal]) => {
    if (!code) return;
    const safeDebit = toNum(bal?.debit);
    const safeCredit = toNum(bal?.credit);
    const chain = [code, ...splitAncestors(code)];
    chain.forEach(key => {
      if (!key) return;
      if (!aggregated[key]) aggregated[key] = { debit: 0, credit: 0 };
      aggregated[key].debit += safeDebit;
      aggregated[key].credit += safeCredit;
    });
  });

  Object.entries(aggregated).forEach(([code, bal]) => {
    const meta = getAccMeta(code);
    if (!meta || !meta.side) return;
    const diff = toNum(bal.debit) - toNum(bal.credit);
    if (Math.abs(diff) <= EPS) return;
    const actualSide = diff >= 0 ? 'B' : 'A';
    if (actualSide !== meta.side) {
      const label = meta.name ? `${code} ${meta.name}` : code;
      messages.push({ text:`${label} hesabı ters bakiye vermektedir.` });
    }
  });

  (DB.vouchers || []).forEach(voucher => {
    if (!voucher || !Array.isArray(voucher.lines)) return;
    const isoDate = ymd(voucher.date);
    const dt = parseDateInput(isoDate);
    if (fromDate && dt && dt < fromDate) return;
    if (toDate && dt && dt > toDate) return;

    voucher.lines.forEach(line => {
      if (!line) return;
      const code = String(line.account || '');
      const qty = toNum(line.quantity);
      const hasQty = qty > EPS;
      const isDebit = toNum(line.debit) > EPS;
      const isCredit = toNum(line.credit) > EPS;

      suffixes.forEach(suffix => {
        if (code === `153.${suffix}` && hasQty && isDebit) qtyTotals[suffix].invDebit += qty;
        if (code === `600.${suffix}` && hasQty && isCredit) qtyTotals[suffix].salesCredit += qty;
      });
    });

    const hasMissing = voucher.lines.some(line => {
      if (!line) return false;
      const code = String(line.account || '');
      if (!code.startsWith('153') && !code.startsWith('600')) return false;
      const hasValue = toNum(line.debit) > EPS || toNum(line.credit) > EPS;
      if (!hasValue) return false;
      const qty = Math.abs(toNum(line.quantity));
      return qty <= EPS;
    });

    if (hasMissing) {
      const niceDate = dmyFromISO(isoDate) || (isoDate || '-');
      const no = String(voucher.no ?? '');
      messages.push({
        text:`${niceDate} tarihli ve ${no || '(numarasız)'} nolu fişte miktar bilgisi girilmemiştir. Kontrol ediniz.`,
        voucherKey:dt && no.trim() ? `${isoDate}|${no}` : null
      });
    }
  });

  suffixes.forEach(suffix => {
    const { invDebit, salesCredit } = qtyTotals[suffix];
    if (salesCredit - invDebit > EPS) {
      messages.push({ text:`Satış miktarı alış miktarından fazla 153.${suffix} / 600.${suffix} hesaplardaki miktarları kontrol ediniz.` });
    }
  });

  panel.innerHTML = '';
  updateAlertsTabCount(messages.length);

  if (!messages.length) {
    container?.classList.remove('alerts-has-warning');
    alertsFieldset?.classList.remove('alerts-active');
    const ok = document.createElement('div');
    ok.className = 'muted';
    ok.textContent = 'Şu anda gösterilecek uyarı yok.';
    panel.appendChild(ok);
    return;
  }

  container?.classList.add('alerts-has-warning');
  alertsFieldset?.classList.add('alerts-active');
  messages.forEach(({ text, voucherKey }) => {
    const box = document.createElement(voucherKey ? 'a' : 'div');
    box.className = 'alert alert-error alert-enter';
    if (voucherKey) {
      box.classList.add('alert-voucher-link');
      box.href = '#voucherPanel';
      box.title = 'İlgili fişi aç';
      box.addEventListener('click', event => {
        event.preventDefault();
        openReferencedVoucher(voucherKey);
      });
    }
    const icon = document.createElement('i');
    icon.setAttribute('aria-hidden', 'true');
    icon.textContent = '⚠';
    const span = document.createElement('span');
    span.textContent = text;
    box.append(icon, span);
    panel.appendChild(box);
  });
}

// Genişlikler gösterilen sayılardan hesaplanır; uzun başlıklar satıra bölünür.
// Kullanılabilir alan daraldığında yatay kaydırma yalnızca tablo kutusunda kalır.
function updateMizanLayout(){
  const table = document.getElementById('mizanTable');
  if (!table) return;
  const showDetails = !!document.getElementById('mzShowDetails')?.checked;
  table.querySelectorAll('[data-mizan-detail]').forEach(cell => {
    cell.hidden = !showDetails;
  });
  if (!table.getClientRects().length) return; // Gizli sekme açıldığında ölçülür.

  const headers = Array.from(table.tHead.rows[0].cells);
  const columns = Array.from(table.querySelectorAll('col'));
  const rows = Array.from(table.tBodies[0].rows);
  const totals = table.tFoot.rows[0].cells;
  const context = document.createElement('canvas').getContext('2d');
  if (!context) return;
  const contentWidthOf = cell => {
    const range = document.createRange();
    range.selectNodeContents(cell);
    return range.getBoundingClientRect().width;
  };
  let minimumWidth = 120; // Hesap adı kalan alanı kullanır.

  headers.forEach((header, index) => {
    if (index === 1 || header.hidden) return;
    // Gerçek hücre yazısını ölç; canvas tabular rakam genişliğini farklı hesaplayabilir.
    let contentWidth = rows.reduce((width, row) => Math.max(width, contentWidthOf(row.cells[index])), 0);
    if (index >= 2) contentWidth = Math.max(contentWidth, contentWidthOf(totals[index - 1]));

    const headerStyle = getComputedStyle(header);
    context.font = `${headerStyle.fontStyle} ${headerStyle.fontWeight} ${headerStyle.fontSize} ${headerStyle.fontFamily}`;
    const headerWidth = Math.max(...header.textContent.trim().split(/\s+/).map(word => context.measureText(word).width));
    const padding = parseFloat(headerStyle.paddingLeft) + parseFloat(headerStyle.paddingRight);
    const width = Math.ceil(Math.max(contentWidth, headerWidth) + padding + 3);
    columns[index].style.width = `${width}px`;
    minimumWidth += width;
  });
  table.style.minWidth = `${minimumWidth}px`;
}

// Mizan yazdırma fonksiyonu
function printMizan(){
  const mizanType = document.getElementById('mizanType').value;
  const from = document.getElementById('mzFrom').value;
  const to = document.getElementById('mzTo').value;
  
  let title = '';
  switch(mizanType) {
    case 'detay':
      title = 'Detay Mizan';
      break;
    case 'ana':
      title = 'Ana Hesap Mizan';
      break;
    case 'alt':
      title = 'Alt Hesap Mizan';
      break;
    default:
      title = 'Mizan';
  }
  
  // Tarih aralığı ekle
  if (from || to) {
    const fromText = from ? dmyFromISO(from) : '';
    const toText = to ? dmyFromISO(to) : '';
    if (fromText && toText) {
      title += ` (${fromText} - ${toText})`;
    } else if (fromText) {
      title += ` (${fromText} tarihinden itibaren)`;
    } else if (toText) {
      title += ` (${toText} tarihine kadar)`;
    }
  }
  
  // Mevcut mizan tablosunu kopyala
  const mizanTable = document.getElementById('mizanTable');
  const tableHTML = mizanTable.outerHTML;
  
  openReportInNewTab(title, tableHTML);
}


