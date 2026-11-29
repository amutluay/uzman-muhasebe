  // ---------- Diğer sekmelerin ortak ekstre ve yazdırma yardımcıları ----------
  function escapeHTML(s){ return String(s)
   .replace(/&/g,'&amp;').replace(/</g,'&lt;')
   .replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;'); }

  function openReportInNewTab(title, innerHTML){
    const css = `
  :root{ --text:#111; --muted:#6b7280; --line:#e5e7eb;}
  body{font-family:system-ui,-apple-system,Segoe UI,Roboto,Arial; color:var(--text); margin:24px;}
  h1{font-size:20px; margin:0 0 12px}
  .meta{color:var(--muted); font-size:12px; margin-bottom:12px}
  table{width:100%; border-collapse:collapse; margin-top:6px; table-layout: fixed;} /* <— fixed */
  th,td{
    border:1px solid var(--line);
    padding:6px 8px;
    font-size:13px;
    text-align:left;
    white-space:nowrap;
    overflow:hidden;
    text-overflow:ellipsis;
  }
  th{background:#fafafa; font-weight:700}
  td.right, th.right{text-align:right}
  .resize-handle{display:none !important;}
  .toolbar{margin:8px 0 12px 0}
  .toolbar button{padding:8px 10px; border:1px solid var(--line); border-radius:8px; cursor:pointer; background:white}
  @media print {.toolbar{display:none}}
  .voucher-separator td { border: none; height: 10px; border-bottom: 1px solid #ccc; }
  .warn { background:#fff1f2; }
  .warn td { color:#991b1b; }
  tr.ledger-row{cursor:pointer;}
  tr.ledger-row:hover{background:#e0f2fe;}
  .ledger-tip{margin-top:8px; font-size:12px; color:var(--muted);}

  /* "Açıklama" sütunu: başlık ve hücreler class="desc-col" */
  th.desc-col, td.desc-col{
    width:220px;          /* ihtiyacına göre 200–280px arası oynatabilirsin */
    max-width:220px;
    white-space:nowrap;
    overflow:hidden;
    text-overflow:ellipsis;
  }
  .report-top{
    display:flex;
    align-items:flex-start;
    justify-content:space-between;
    gap:12px;
    flex-wrap:wrap;
  }
  .report-headings{flex:1 1 300px;}

`;

    const now = new Date();
    const meta = `Oluşturma: ${ymd(now)} ${String(now.getHours()).padStart(2,'0')}:${String(now.getMinutes()).padStart(2,'0')}`;
    const html = `<!DOCTYPE html><html lang="tr"><head><meta charset="utf-8"><title>${escapeHTML(title)}</title><style>${css}${businessPrintCSS()}</style></head>
    <body>
      <div class="toolbar"><button onclick="window.print()">Yazdır</button></div>
      <div class="report-top">
        <div class="report-headings">
          <h1>${escapeHTML(title)}</h1>
          <div class="meta">${escapeHTML(meta)}</div>
        </div>
      </div>
      ${innerHTML}
    </body></html>`;
    const url = URL.createObjectURL(new Blob([html], {type:'text/html'}));
    window.open(url, '_blank');
    setTimeout(()=>URL.revokeObjectURL(url), 60000);
  }

  function inRange(d, from, to){
    if(from && d<from) return false;
    if(to && d>to) return false;
    return true;
  }
  // ---------- Raporlar ----------
  function makeLedgerReportHTML(accountCode, { from = null, to = null, includeChildren = false } = {}){
    if(!accountCode) return `<p>Lütfen hesap seçin.</p>`;
    const accMeta = ACCOUNTS.find(a=>a.code===accountCode) || {name:'', side: 'B'};
    const items = [];
    DB.vouchers.forEach(v=>{
      const vd = parseDateInput(ymd(v.date));
      if(!inRange(vd, from, to)) return;
      (v.lines||[]).forEach(ln=>{
        if(String(ln.account)===accountCode || (includeChildren && String(ln.account).startsWith(accountCode + '.'))){
          items.push({
            tarih:dmyFromISO(v.date), isoDate: ymd(v.date), no:String(v.no||''), acik: ln.desc||v.desc||'',
            borc: toNum(ln.debit), alacak: toNum(ln.credit), miktar: toNum(ln.quantity)
          });
        }
      });
    });
    // Fiş numarasına göre sırala
    items.sort((a,b)=>Number(a.no) - Number(b.no) || a.isoDate.localeCompare(b.isoDate));
    
    let balance = 0; // borç (+), alacak (-)
    let qtyBalance = 0;
    const accSide = accMeta.side;

    const trs = items.map(it=>{
      balance += it.borc - it.alacak;
      const side = balance>=0 ? 'B' : 'A';
      const balAbs = Math.abs(balance);

      const voucherNo = it.no != null ? String(it.no) : '';
      const key = (it.isoDate && voucherNo.trim()) ? `${it.isoDate}|${voucherNo}` : '';
      const hasKey = Boolean(key);
      const rowClass = hasKey ? ' class="ledger-row"' : '';
      const rowDataAttr = hasKey ? ` data-voucher-key="${escapeHTML(key)}"` : '';
      const rowTitleAttr = hasKey ? ' title="Fişi ana ekranda açmak için çift tıklayın."' : '';

      // Miktar bakiyesini hesapla
      if (it.miktar !== 0) {
        if (accSide === 'B') {
          if (it.borc > 0) qtyBalance += it.miktar; else qtyBalance -= it.miktar;
        } else { // side === 'A'
          if (it.alacak > 0) qtyBalance += it.miktar; else qtyBalance -= it.miktar;
        }
      }

      return `<tr${rowClass}${rowDataAttr}${rowTitleAttr}>
        <td>${escapeHTML(it.tarih)}</td>
        <td>${escapeHTML(it.no)}</td>
        <td class="desc-col">${escapeHTML(it.acik)}</td>
        <td class="right">${fmtNoZero(it.borc)}</td>
        <td class="right">${fmtNoZero(it.alacak)}</td>
        <td class="right">${fmtNoZero(balAbs)}</td>
        <td>${side}</td>
        <td class="right">${fmtNoZero(it.miktar)}</td>
        <td class="right">${fmtNoZero(qtyBalance)}</td>
      </tr>`;
    }).join('');
    const totals = items.reduce((s,r)=>{s.d+=r.borc; s.c+=r.alacak; s.q+=r.miktar; return s;}, {d:0,c:0,q:0});
    const sideEnd = balance>=0 ? 'B' : 'A';
    return `
      <div><b>Hesap:</b> ${escapeHTML(accountCode + ' ' + (accMeta.name||''))}</div>
      <table>
        <thead>
          <tr>
            <th style="width:100px">Tarih</th>
            <th style="width:60px">Fiş No</th>
            <th class="desc-col">Açıklama</th>
            <th style="width:100px" class="right">Borç</th>
            <th style="width:100px" class="right">Alacak</th>
            <th style="width:120px" class="right">İşleyen Bakiye</th>
            <th style="width:50px">Taraf</th>
            <th style="width:100px" class="right">Miktar</th>
            <th style="width:120px" class="right">Miktar Bakiye</th>
          </tr>
        </thead>
        <tbody>${trs || '<tr><td colspan="9">Hareket bulunamadı.</td></tr>'}</tbody>
        <tfoot>
          <tr>
            <th colspan="3" class="right">TOPLAM</th>
            <th class="right">${fmtNoZero(totals.d)}</th>
            <th class="right">${fmtNoZero(totals.c)}</th>
            <th class="right">${fmtNoZero(Math.abs(balance))}</th>
            <th>${sideEnd}</th>
            <th class="right">${fmtNoZero(totals.q)}</th>
            <th class="right">${fmtNoZero(qtyBalance)}</th>
          </tr>
        </tfoot>
      </table>
      <p class="ledger-tip">İpucu: Satırı çift tıklayarak ilgili fişi ana ekranda görüntüleyebilirsiniz.</p>
      <script>
        (function(){
          const rows = document.querySelectorAll('tr[data-voucher-key]');
          function sendToMain(key){
            if (!key || !window.opener || window.opener.closed) return;
            try{
              window.opener.postMessage({ type: 'ledger-open-voucher', key: key }, '*');
              window.opener.focus();
              setTimeout(()=>{ try{ window.close(); }catch{} }, 30);
            }catch(err){
              console.error('Fiş isteği iletilemedi:', err);
            }
          }
          rows.forEach(function(row){
            row.style.cursor = 'pointer';
            row.addEventListener('dblclick', function(){
              const key = row.getAttribute('data-voucher-key');
              sendToMain(key);
            });
          });

          window.addEventListener('message', function(event){
            const data = event.data;
            if (!data || typeof data !== 'object') return;
            if (data.type === 'ledger-open-voucher-result' && data.status === 'error' && data.message){
              alert(data.message);
            }
          });
        })();
      <\/script>`;
  }

function makeIncomeReportHTML({ from = null, to = null } = {}){

  // 6 ile başlayan hesaplar için net bakiye (Alacak - Borç).
  // Pozitif = Alacak bakiye, Negatif = Borç bakiye.
  const allNet = {}; // Tüm hesaplar (ana + alt)
  const mainNet = {}; // Ana hesaplar (3 haneli)

  // Önce tüm 6xx hesaplarını topla (ana + alt hesaplar)
  DB.vouchers.forEach(v=>{
    const d = parseDateInput(ymd(v.date));
    if (!inRange(d, from, to)) return;
    (v.lines||[]).forEach(ln=>{
      const code = String(ln.account||'');
      if (!code.startsWith('6')) return;  // yalnız 6xx
      const dv = toNum(ln.debit);
      const cv = toNum(ln.credit);
      allNet[code] = (allNet[code]||0) + (cv - dv); // işaret kuralı burada
    });
  });

  // Ana hesapları sıfırla (6xx ana hesapları)
  ACCOUNTS.forEach(acc => {
    if(/^6\d{2}$/.test(acc.code)) {
      mainNet[acc.code] = 0;
    }
  });

  // Alt hesapların bakiyelerini ana hesaplara ekle
  Object.keys(allNet).forEach(code => {
    const rootCode = code.slice(0,3); // İlk 3 karakter = ana hesap
    if(/^6\d{2}$/.test(rootCode)) {
      if(!mainNet[rootCode]) mainNet[rootCode] = 0;
      mainNet[rootCode] += allNet[code];
    }
  });

  // Ana hesaplar için net değerleri kullan
  const net = mainNet;

  const getNet = (code)=> +(net[code] || 0);
  const accName = (code)=> getAccName(code) || '';

  // Yardımcı: verilen kod listesinden, hareketi olanları (net!=0) kod sırasına göre yaz
  function rowsFor(codes){
    return codes
      .filter(c => getNet(c) !== 0)
      .sort((a,b)=> a.localeCompare(b))
      .map(c=>{
        const label = `${escapeHTML(c)}. ${escapeHTML(accName(c))}`;
        return `<tr><td>${label}</td><td class="right">${fmt(getNet(c))}</td></tr>`;
      })
      .join('');
  }
  const sum = (codes)=> codes.reduce((s,c)=> s + getNet(c), 0);

  // Bölüm kod listeleri (sıralı)
  const NET_SALES_CODES = ['600','601','602','610','611','612'];
  const COST_CODES      = ['620','621','622','623'];
  const OPEX_CODES      = ['630','631','632'];
  const OTHER_INC_CODES = ['640','641','642','643','644','645','646','647','649'];
  const OTHER_EXP_CODES = ['653','654','655','656','657','659','660','661'];
  const EXTRA_INC_CODES = ['671','679'];
  const EXTRA_EXP_CODES = ['680','681','689'];
  const TAX_CODE        = '691';

  // 1) NET SATIŞLAR
  const netSalesRows = rowsFor(NET_SALES_CODES);
  const netSales = sum(NET_SALES_CODES);

  // 2) BRÜT KAR/ZARAR
  const costRows = rowsFor(COST_CODES);
  const costSum  = sum(COST_CODES);
  const grossProfit = netSales + costSum; // maliyetler genelde negatif

  // 3) FAALİYET KAR/ZARAR
  const opexRows = rowsFor(OPEX_CODES);
  const opexSum  = sum(OPEX_CODES);
  const operatingProfit = grossProfit + opexSum;

  // 4) OLAĞAN KAR/ZARAR
  const otherIncRows = rowsFor(OTHER_INC_CODES);
  const otherIncSum  = sum(OTHER_INC_CODES);
  const otherExpRows = rowsFor(OTHER_EXP_CODES);
  const otherExpSum  = sum(OTHER_EXP_CODES);
  const ordinaryProfit = operatingProfit + otherIncSum + otherExpSum;

  // 5) DÖNEM KAR/ZARAR
  const extraIncRows = rowsFor(EXTRA_INC_CODES);
  const extraIncSum  = sum(EXTRA_INC_CODES);
  const extraExpRows = rowsFor(EXTRA_EXP_CODES);
  const extraExpSum  = sum(EXTRA_EXP_CODES);
  const periodProfit = ordinaryProfit + extraIncSum + extraExpSum;

  // 6) 691 (Vergi ve yasal yük.) ve NET DÖNEM
  const taxVal = getNet(TAX_CODE); // genelde negatif
  const taxRow = (taxVal !== 0)
    ? `<tr><td>${escapeHTML(TAX_CODE)}. ${escapeHTML(accName(TAX_CODE))}</td><td class="right">${fmt(taxVal)}</td></tr>`
    : '';
  const netPeriodProfit = periodProfit + taxVal;

  // Not: Kullanılmayan hesaplar listelenmez.
  // Ara başlıklar ise her durumda görünür; değerleri 0 ise 0,00 basarız (fmt).
  return `
  <style>
    /* Sadece Kar/Zarar raporu için */
    table.income-report { 
      width: auto !important;      /* Genel 100% kuralını geçersiz kıl */
      table-layout: fixed; 
    }
    table.income-report th, 
    table.income-report td{
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    /* "Hesap Kodu ve Adı": 120 -> 40 gibi üçte birine indir */
    table.income-report th:first-child,
    table.income-report td:first-child{
      width: 40px !important;
    }
    /* "Tutar": yarıya indir (örn. 60 -> 30, 160 -> 80) */
    table.income-report th:last-child,
    table.income-report td:last-child{
      width: 80px !important; /* önce 160 yazdıysan yarısı 80; 60 idiysen 30 yap */
    }
  </style>

  <table class="income-report">
    <thead>
      <tr>
        <th>Hesap Kodu ve Adı</th>
        <th class="right">Tutar</th>
      </tr>
    </thead>
    <tbody>
      ${rowsFor(['600','601','602','610','611','612'])}
      <tr style="font-weight:700;background:#fafafa">
        <td>NET SATIŞLAR</td>
        <td class="right">${fmt(netSales)}</td>
      </tr>

      ${costRows}
      <tr style="font-weight:700;background:#fafafa">
        <td>BRÜT SATIŞ KARI VEYA ZARARI</td>
        <td class="right">${fmt(grossProfit)}</td>
      </tr>

      ${opexRows}
      <tr style="font-weight:700;background:#fafafa">
        <td>FAALİYET KARI VEYA ZARARI</td>
        <td class="right">${fmt(operatingProfit)}</td>
      </tr>

      ${otherIncRows}
      ${otherExpRows}
      <tr style="font-weight:700;background:#fafafa">
        <td>OLAĞAN KAR VEYA ZARAR</td>
        <td class="right">${fmt(ordinaryProfit)}</td>
      </tr>

      ${extraIncRows}
      ${extraExpRows}
      <tr style="font-weight:700;background:#fafafa">
        <td>DÖNEM KARI VEYA ZARARI</td>
        <td class="right">${fmt(periodProfit)}</td>
      </tr>

      ${taxRow}
      <tr style="font-weight:700;background:#eaf2ff">
        <td>DÖNEM NET KARI VEYA ZARARI</td>
        <td class="right">${fmt(netPeriodProfit)}</td>
      </tr>
    </tbody>
  </table>`;

}

function makeBalanceSheetReportHTML({ dataOnly = false } = {}){
  // Bilanço sekmesi ve toplu baskı tüm kayıtlı verileri kullanır.
  const from = null;
  const to = null;

  // Başlık adları
  const NAMES = {
    '1':'DÖNEN VARLIKLAR','2':'DURAN VARLIKLAR',
    '3':'KISA VADELİ YABANCI KAYNAKLAR','4':'UZUN VADELİ YABANCI KAYNAKLAR','5':'ÖZKAYNAKLAR',
    '10':'HAZIR DEĞERLER','11':'MENKUL KIYMETLER','12':'TICARI ALACAKLAR','13':'DIĞER ALACAKLAR',
    '15':'STOKLAR','17':'YILLARA YAY. İNŞ. VE ONARIM MALIYETLERI','18':'GELECEK AY. AIT GID. VE GELIR TAHAK.','19':'DIĞER DÖNEN VARLIKLAR',
    '22':'TICARI ALACAKLAR','23':'DIĞER ALACAKLAR','24':'MALI DURAN VARLIKLAR','25':'MADDI DURAN VARLIKLAR',
    '26':'MADDI OLMAYAN DURAN VARLIKLAR','27':'ÖZEL TÜKENMEYE TABI VARLIKLAR','28':'GEL. YIL. AIT GID. VE GELIR TAHAKKUKLARI','29':'DIĞER DURAN VARLIKLAR',
    '30':'MALI BORÇLAR','32':'TICARI BORÇLAR','33':'DIĞER BORÇLAR','34':'ALINAN AVANSLAR','35':'YIL. YAY. İNŞ. VE ONARIM HAK. BED.',
    '36':'ÖDENECEK VERGI VE DIĞER YÜKÜMLÜLÜKLER','37':'BORÇ VE GIDER KARŞILIKLARI','38':'GEL. AYLARA AIT GEL. VE GIDER TAHAK.','39':'DIĞER KISA VADELI YABANCI KAYNAKLAR',
    '40':'MALI BORÇLAR','42':'TICARI BORÇLAR','43':'DIĞER BORÇLAR','44':'ALINAN AVANSLAR','47':'BORÇ VE GIDER KARŞILIKLARI',
    '48':'GEL. YIL. AIT GELIRLER VE GIDER TAHAK.','49':'DIĞER UZUN VADELI YABANCI KAYNAKLAR',
    '50':'ÖDENMIŞ SERMAYE','52':'SERMAYE YEDEKLERI','54':'KAR YEDEKLERI','57':'GEÇMIŞ YILLAR KARLARI',
    '58':'GEÇMIŞ YILLAR ZARARLARI (-)','59':'DÖNEM NET KARI (ZARARI)'
  };

  const LEFT_MAINS  = [
    {code:'1', groups:['10','11','12','13','15','17','18','19']},
    {code:'2', groups:['22','23','24','25','26','27','28','29']}
  ];
  const RIGHT_MAINS = [
    {code:'3', groups:['30','32','33','34','35','36','37','38','39']},
    {code:'4', groups:['40','42','43','44','47','48','49']},
    {code:'5', groups:['50','52','54','57','58','59']}
  ];

  const inRangeVoucher = (v)=> inRange(parseDateInput(ymd(v.date)), from, to);

  // 1) Tüm hesapları topla (ana hesaplar + alt hesaplar)
  const allTotals = {}; // code -> {db, cr}
  DB.vouchers.forEach(v=>{
    if(!inRangeVoucher(v)) return;
    (v.lines||[]).forEach(ln=>{
      const code = String(ln.account||'').trim();
      // Ana hesap (3 haneli) veya alt hesap kontrolü
      const rootCode = code.slice(0,3);
      if(!/^[1-5]\d{2}$/.test(rootCode)) return;
      
      if(!allTotals[code]) allTotals[code] = {db:0, cr:0};
      allTotals[code].db += toNum(ln.debit);
      allTotals[code].cr += toNum(ln.credit);
    });
  });

  // 2) Ana hesapların bakiyelerini hesapla (alt hesapların toplamı dahil)
  const mainAccountTotals = {}; // ana hesap kodu -> {db, cr}
  
  // Önce tüm ana hesapları sıfırla
  ACCOUNTS.forEach(acc => {
    if(/^[1-5]\d{2}$/.test(acc.code)) {
      mainAccountTotals[acc.code] = {db:0, cr:0};
    }
  });
  
  // Alt hesapların bakiyelerini ana hesaplara ekle
  Object.keys(allTotals).forEach(code => {
    const rootCode = code.slice(0,3);
    if(/^[1-5]\d{2}$/.test(rootCode)) {
      if(!mainAccountTotals[rootCode]) mainAccountTotals[rootCode] = {db:0, cr:0};
      mainAccountTotals[rootCode].db += allTotals[code].db;
      mainAccountTotals[rootCode].cr += allTotals[code].cr;
    }
  });

  // 3) Bilanço tutarı (işaret) - sadece ana hesaplar için
  // 1-2: amount = (db - cr)
  // 3-4-5: amount = -(db - cr)
  const byGroup = {};
  Object.keys(mainAccountTotals).forEach(code=>{
    const diff = mainAccountTotals[code].db - mainAccountTotals[code].cr;
    const amount = (code[0]==='1' || code[0]==='2') ? diff : -diff;
    if(Math.abs(amount) < 0.005) return;
    const g = code.slice(0,2);
    if(!byGroup[g]) byGroup[g] = {sum:0, accounts:[]};
    byGroup[g].accounts.push({code, name:getAccName(code), amount});
    byGroup[g].sum += amount;
  });

  // 3) 6xx var mı? Varsa Kar/Zarar raporundaki MANTIKLA net kâr/zararı hesapla
  const net6 = {}; // 6xx için net = (alacak - borç)
  DB.vouchers.forEach(v=>{
    if(!inRangeVoucher(v)) return;
    (v.lines||[]).forEach(ln=>{
      const code = String(ln.account||'').trim();
      const rootCode = code.slice(0,3);
      if(!/^6\d{2}$/.test(rootCode)) return;
      if(!net6[rootCode]) net6[rootCode] = 0;
      net6[rootCode] += toNum(ln.credit) - toNum(ln.debit);
    });
  });

  const used6 = Object.keys(net6).some(k=> Math.abs(net6[k])>0.005);

  // Kar/Zarar raporundaki aynı gruplandırma
  const SUM = list => list.reduce((s,c)=> s + (net6[c]||0), 0);
  const NET_SALES = SUM(['600','601','602','610','611','612']);
  const COSTS     = SUM(['620','621','622','623']);
  const GROSS     = NET_SALES + COSTS;
  const OPEX      = SUM(['630','631','632']);
  const OPER      = GROSS + OPEX;
  const OTHER_INC = SUM(['640','641','642','643','644','645','646','647','649']);
  const OTHER_EXP = SUM(['653','654','655','656','657','659','660','661']);
  const ORDINARY  = OPER + OTHER_INC + OTHER_EXP;
  const EXTRA_INC = SUM(['671','679']);
  const EXTRA_EXP = SUM(['680','681','689']);
  const PERIOD    = ORDINARY + EXTRA_INC + EXTRA_EXP;
  const TAX_691   = net6['691'] || 0;
  const NET_PROFIT = PERIOD + TAX_691; // DÖNEM NET KARI/ ZARARI
  const computedNetProfit = (used6 && Math.abs(NET_PROFIT) > 0.005) ? NET_PROFIT : 0;

  const payload = {
    leftMains: LEFT_MAINS,
    rightMains: RIGHT_MAINS,
    names: NAMES,
    groups: byGroup,
    netProfit: computedNetProfit
  };

  if (dataOnly) return payload;
  return balanceSheetStaticHTML(payload);
}

function getSelectedVoucher(){
  const sel = document.getElementById('v_select');
  if (!sel || !sel.value) return null;
  const [d,no] = sel.value.split('|');
  if (!d || !no) return null;
  return DB.vouchers.find(x=>ymd(x.date)===d && String(x.no)===no) || null;
}

function makeVoucherDetailedHTML(voucher){
  if (!voucher) return '<p>Lütfen üstte "Kayıtlı Fişler"den bir fiş seçip "Yükle" deyin.</p>';
  const lines = Array.isArray(voucher.lines) ? voucher.lines : [];
  if (lines.length === 0) return '<p>Bu fişte satır bulunmuyor.</p>';

  const fmtVal = (n)=> (isFinite(n) && Math.abs(n) > 1e-9)
    ? new Intl.NumberFormat('tr-TR',{minimumFractionDigits:2,maximumFractionDigits:2}).format(n)
    : '';
  const fiveSpaces = '&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;';
  const indentIfCredit = (label, debit, credit)=> (credit>0 && debit===0) ? (fiveSpaces + label) : label;

  const groups = new Map();
  const parentOrder = [];
  const ensureParent = (parentCode)=>{
    if (!groups.has(parentCode)){
      groups.set(parentCode, {
        parentName: getAccName(parentCode) || '',
        parentAgg: { debit:0, credit:0, qty:0 },
        children: []
      });
      parentOrder.push(parentCode);
    }
    return groups.get(parentCode);
  };

  lines.forEach(ln=>{
    const codeRaw = String(ln.account || '').trim();
    if (!codeRaw) return;
    const debit = toNum(ln.debit);
    const credit = toNum(ln.credit);
    const qty = toNum(ln.quantity);
    const desc = (ln.desc || '').toString();

    const hasDot = codeRaw.includes('.');
    const parentCode = hasDot ? codeRaw.split('.')[0] : codeRaw;
    const group = ensureParent(parentCode);

    if (hasDot){
      group.children.push({
        code: codeRaw,
        name: getAccName(codeRaw) || '',
        desc,
        debit: debit > 0 ? debit : 0,
        credit: credit > 0 ? credit : 0,
        qty: isFinite(qty) ? qty : 0
      });
    } else {
      group.parentAgg.debit  += debit > 0 ? debit : 0;
      group.parentAgg.credit += credit > 0 ? credit : 0;
      group.parentAgg.qty    += isFinite(qty) ? qty : 0;
    }
  });

  if (groups.size === 0) return '<p>Bu fişte yazdırılacak hareket bulunamadı.</p>';

  let voucherSumDebit = 0;
  let voucherSumCredit = 0;

  let bodyHTML = '';
  parentOrder.forEach(parentCode=>{
    const group = groups.get(parentCode);
    const hasChildren = group.children.length > 0;

    if (hasChildren){
      const sumDebit = group.children.reduce((s,c)=> s + c.debit, 0);
      const sumCredit= group.children.reduce((s,c)=> s + c.credit, 0);
      voucherSumDebit  += sumDebit;
      voucherSumCredit += sumCredit;

      const parentLabelRaw = `${escapeHTML(parentCode)}.${escapeHTML((group.parentName || '').toUpperCase())}`;
      const parentLabel = indentIfCredit(parentLabelRaw, sumDebit, sumCredit);

      bodyHTML += `
        <tr>
          <td><strong>${parentLabel}</strong></td>
          <td></td>
          <td class="right"><strong>${fmtVal(sumDebit)}</strong></td>
          <td class="right"><strong>${fmtVal(sumCredit)}</strong></td>
          <td class="right"></td>
        </tr>
      `;

      group.children.forEach(child=>{
        const childLabelRaw = `${escapeHTML(child.code)} ${escapeHTML(child.name || '')}`;
        const childLabel = indentIfCredit(childLabelRaw, child.debit, child.credit);
        bodyHTML += `
          <tr>
            <td style="padding-left:18px">${childLabel}</td>
            <td>${escapeHTML(child.desc)}</td>
            <td class="right">${fmtVal(child.debit)}</td>
            <td class="right">${fmtVal(child.credit)}</td>
            <td class="right">${fmtVal(child.qty)}</td>
          </tr>
        `;
      });
    } else {
      const agg = group.parentAgg;
      voucherSumDebit  += agg.debit;
      voucherSumCredit += agg.credit;

      const parentLabelRaw = `${escapeHTML(parentCode)} ${escapeHTML(group.parentName || '')}`;
      const parentLabel = indentIfCredit(parentLabelRaw, agg.debit, agg.credit);

      bodyHTML += `
        <tr>
          <td>${parentLabel}</td>
          <td></td>
          <td class="right">${fmtVal(agg.debit)}</td>
          <td class="right">${fmtVal(agg.credit)}</td>
          <td class="right">${fmtVal(agg.qty)}</td>
        </tr>
      `;
    }
  });

  const vNo = escapeHTML(String(voucher.no || ''));
  const vDate = escapeHTML(dmyFromISO(ymd(voucher.date)) || '');
  const vDesc = escapeHTML(voucher.desc || '');

  return `
    <div style="margin-bottom:6px">
      <strong>Madde:</strong> ${vNo} &nbsp;&nbsp; <strong>Tarih:</strong> ${vDate}
    </div>
    ${vDesc ? `<div class="muted" style="margin-bottom:8px">${vDesc}</div>` : ''}
    <table style="max-width:60%; min-width:620px">
      <thead>
        <tr>
          <th style="min-width:260px">Hesap Kodu ve Adı</th>
          <th style="min-width:120px">Açıklama</th>
          <th class="right" style="width:100px">Borç</th>
          <th class="right" style="width:100px">Alacak</th>
          <th class="right" style="width:80px">Miktar</th>
        </tr>
      </thead>
      <tbody>${bodyHTML}</tbody>
      <tfoot>
        <tr>
          <th colspan="2" class="right">Madde Toplamı</th>
          <th class="right">${fmtVal(voucherSumDebit)}</th>
          <th class="right">${fmtVal(voucherSumCredit)}</th>
          <th></th>
        </tr>
      </tfoot>
    </table>
  `;
}

function makeVoucherMainHTML(voucher){
  if (!voucher) return '<p>Lütfen üstte "Kayıtlı Fişler"den bir fiş seçip "Yükle" deyin.</p>';
  const lines = Array.isArray(voucher.lines) ? voucher.lines : [];
  if (lines.length === 0) return '<p>Bu fişte satır bulunmuyor.</p>';

  const fmtVal = (n)=> (isFinite(n) && Math.abs(n) > 1e-9)
    ? new Intl.NumberFormat('tr-TR',{minimumFractionDigits:2,maximumFractionDigits:2}).format(n)
    : '';
  const fiveSpaces = '&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;';
  const agg = new Map();
  const order = [];

  lines.forEach(ln=>{
    const root = String(ln.account || '').split('.')[0];
    if (!root) return;
    if (!agg.has(root)){
      agg.set(root, { debit:0, credit:0, qty:0 });
      order.push(root);
    }
    const current = agg.get(root);
    current.debit  += toNum(ln.debit);
    current.credit += toNum(ln.credit);
    current.qty    += toNum(ln.quantity);
  });

  if (agg.size === 0) return '<p>Bu fişte yazdırılacak hareket bulunamadı.</p>';

  let rowsHTML = '';
  let totalDebit = 0;
  let totalCredit = 0;
  let totalQty = 0;

  order.forEach(root=>{
    const sums = agg.get(root);
    const name = getAccName(root) || '';
    totalDebit  += sums.debit;
    totalCredit += sums.credit;
    totalQty    += sums.qty;
    const label = (sums.credit > 0 && sums.debit === 0)
      ? `${fiveSpaces}${escapeHTML(root)}.${escapeHTML(name)}`
      : `${escapeHTML(root)}.${escapeHTML(name)}`;
    rowsHTML += `
      <tr>
        <td>${label}</td>
        <td class="right">${fmtVal(sums.debit)}</td>
        <td class="right">${fmtVal(sums.credit)}</td>
        <td class="right">${fmtVal(sums.qty)}</td>
      </tr>
    `;
  });

  const vNo = escapeHTML(String(voucher.no || ''));
  const vDate = escapeHTML(dmyFromISO(ymd(voucher.date)) || '');
  const vDesc = escapeHTML(voucher.desc || '');

  return `
    <div style="margin-bottom:6px">
      <strong>Madde:</strong> ${vNo} &nbsp;&nbsp; <strong>Tarih:</strong> ${vDate}
    </div>
    ${vDesc ? `<div class="muted" style="margin-bottom:8px">${vDesc}</div>` : ''}
    <table style="width:50%; min-width:520px">
      <thead>
        <tr>
          <th>Hesap Kodu ve Adı</th>
          <th class="right">Borç</th>
          <th class="right">Alacak</th>
          <th class="right">Miktar</th>
        </tr>
      </thead>
      <tbody>${rowsHTML}</tbody>
      <tfoot>
        <tr>
          <th class="right">Madde Toplamı</th>
          <th class="right">${fmtVal(totalDebit)}</th>
          <th class="right">${fmtVal(totalCredit)}</th>
          <th class="right">${fmtVal(totalQty)}</th>
        </tr>
      </tfoot>
    </table>
  `;
}


function bindVoucherPrintSelect(){
  // --- Fiş Baskısı ---
  const voucherPrintSelect = document.getElementById('voucherPrintSelect');
  if (voucherPrintSelect){
    voucherPrintSelect.addEventListener('change', (e)=>{
      const mode = e.target.value;
      if (!mode) return;
      e.target.value = '';

      const voucher = getSelectedVoucher();
      if (!voucher){
        alert('Lütfen üstte "Kayıtlı Fişler"den bir fiş seçip "Yükle" deyin.');
        return;
      }

      let html = '';
      let title = '';
      const voucherNo = voucher.no ? String(voucher.no) : '';
      if (mode === 'detailed'){
        html = makeVoucherDetailedHTML(voucher);
        title = voucherNo ? `Detaylı Fiş Yazdır (${voucherNo})` : 'Detaylı Fiş Yazdır';
      } else if (mode === 'main'){
        html = makeVoucherMainHTML(voucher);
        title = voucherNo ? `Ana Hesap Fiş Yazdır (${voucherNo})` : 'Ana Hesap Fiş Yazdır';
      } else {
        return;
      }

      openReportInNewTab(title, html);
    });
  }

}
