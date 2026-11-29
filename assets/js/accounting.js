
  // "Yansıtma Kaydı" şablonunun fiş satırlarını üretir
  function buildYansitmaTemplate(){
    const required = Array.from(new Set(
      YANSITMA_CONFIG.flatMap(p=>[p.expense, p.offset, p.result])
    ));
    const missing = required.filter(code=>!accountExistsInPlan(code));
    if (missing.length){
      alert('Yansıtma için gereken hesaplar bulunamadı: ' + missing.join(', '));
      return null;
    }

    const EPS = 0.005;
    const details = YANSITMA_CONFIG.map(pair=>{
      const expenseTotals = sumAccountFamilyTotals(pair.expense);
      const offsetTotals  = sumAccountFamilyTotals(pair.offset);
      const netExpense = expenseTotals.debit - expenseTotals.credit;
      const netOffset  = offsetTotals.credit - offsetTotals.debit;
      const diff = netExpense - netOffset;
      return { ...pair, netExpense, netOffset, diff };
    });

    const problematic = details.find(d => d.netExpense < -EPS);
    if (problematic){
      alert(`${problematic.expense} hesabı net borç vermiyor. Yansıtma yapılmadı.`);
      return null;
    }

    const actionable = details.filter(d => d.netExpense > EPS && d.diff > EPS);
    if (actionable.length === 0){
      alert('Yansıtma gerekmiyor: gider bulunamadı ya da zaten yansıtılmış.');
      return null;
    }

    const lines = [];
    const descParts = [];
    actionable.forEach(d=>{
      const amount = Math.round(d.diff * 100) / 100;
      descParts.push(`${d.expense}/${d.offset}→${d.result}`);
      lines.push({ account: d.result, debit: amount, credit: 0, quantity: 0, desc: `Yansıtma ${d.expense}→${d.result}` });
      lines.push({ account: d.offset, debit: 0, credit: amount, quantity: 0, desc: `Yansıtma ${d.expense}→${d.offset}` });
    });

    return {
      lines,
      description: 'Yansıtma – ' + descParts.join(', ')
    };
  }


  function fmt(n){
    return (Number(n)||0).toLocaleString('tr-TR',{minimumFractionDigits:2,maximumFractionDigits:2});
  }
// Başlıkları sağlam normalize et (TR harfleri sadeleştir + tüm boşlukları at)
function slugTR(s) {
  return String(s ?? '')
    .replace(/[\u00A0\u200B]/g, ' ')          // NBSP / zero-width
    .toLowerCase()
    .normalize('NFKD').replace(/[\u0300-\u036f]/g, '') // aksanları sil
    .replace(/[ş]/g,'s').replace(/[ı]/g,'i').replace(/[ğ]/g,'g')
    .replace(/[ç]/g,'c').replace(/[ö]/g,'o').replace(/[ü]/g,'u')
    .replace(/[^a-z0-9 ]+/g, ' ')   // noktalama vs.
    .replace(/\s+/g, ' ')           // çoklu boşluğu tek boşluk yap
    .trim();
}
function normHeader(s){
  // slug + tüm boşlukları tamamen kaldır -> "fis aciklamasi" => "fisaciklamasi"
  return slugTR(s).replace(/\s+/g,'');
}

  function fmtNoZero(n){
    const num = Number(n)||0;
    return num === 0 ? '' : fmt(num);
  }

  function fmtIntNoZero(n){
    const num = Math.trunc(Number(n)||0);
    return num === 0 ? '' : num.toLocaleString('tr-TR');
  }

  function toNum(v){
    if (v == null || v === '') return 0;
    if (typeof v === 'number') return isFinite(v) ? v : 0;

    // NBSP ve her türlü boşluğu temizle
    let s = String(v).trim().replace(/\u00A0/g,' ').replace(/\s+/g,'');

    const hasComma = s.includes(',');
    const hasDot = s.includes('.');

    // Avrupa formatı (1.234,56) -> 1234.56
    if (hasComma && (!hasDot || s.lastIndexOf(',') > s.lastIndexOf('.'))) {
        s = s.replace(/\./g, '').replace(',', '.');
    }
    // ABD formatı (1,234.56) -> 1234.56
    else if (hasDot && (!hasComma || s.lastIndexOf('.') > s.lastIndexOf(','))) {
        s = s.replace(/,/g, '');
    }
    // Sadece virgül varsa (1234,56) -> 1234.56
    else if (hasComma) {
        s = s.replace(',', '.');
    }

    const n = parseFloat(s);
    return isNaN(n) ? 0 : n;
  }

  function ymd(d){
    if(!d) return '';
    if (typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d)) return d;
    const t = (d instanceof Date) ? d : new Date(d);
    const y = t.getFullYear();
    const m = String(t.getMonth()+1).padStart(2,'0');
    const dd= String(t.getDate()).padStart(2,'0');
    return `${y}-${m}-${dd}`;
  }
  function parseDateInput(v){ if(!v) return null; const p=v.split('-'); if(p.length!==3) return null; return new Date(+p[0],+p[1]-1,+p[2]); }
  function dmyFromISO(iso){ const s=ymd(iso); const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(s); return m?`${m[3]}.${m[2]}.${m[1]}`:''; }
  function isoFromDMY(s){ if(!s)return''; const m=/^(\d{1,2})\.(\d{1,2})\.(\d{4})$/.exec(String(s).trim()); if(!m)return''; return `${m[3]}-${String(m[2]).padStart(2,'0')}-${String(m[1]).padStart(2,'0')}`; }

  // 10.000–50.000 arası, son üç hanesi 000 olan (1000'in katı) rastgele tutar
function randomThousandBetween(min=10000, max=50000){
  const minK = Math.ceil(min/1000), maxK = Math.floor(max/1000);
  const k = Math.floor(Math.random() * (maxK - minK + 1)) + minK;
  return k * 1000;
}

function randomIntBetween(min, max){
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

  function getAccName(code){
  return getAccMeta(String(code)).name || '';
}

  function toVoucherNoNum(no){
    return parseInt(String(no ?? '').replace(/[^0-9]/g,''),10) || 0;
  }

  function ensureVoucherCreatedAt(){
    if (!Array.isArray(DB.vouchers) || DB.vouchers.length === 0) return false;
    let changed = false;
    const missingByDate = new Map();

    DB.vouchers.forEach((v, idx)=>{
      if (!v || typeof v !== 'object') return;
      const raw = v.createdAt;
      const parsed = Date.parse(String(raw || ''));
      if (!Number.isNaN(parsed)){
        const iso = new Date(parsed).toISOString();
        if (v.createdAt !== iso){
          v.createdAt = iso;
          changed = true;
        }
        return;
      }
      const d = ymd(v.date) || ymd(new Date());
      if (!missingByDate.has(d)) missingByDate.set(d, []);
      missingByDate.get(d).push({ v, idx, noNum: toVoucherNoNum(v.no) });
    });

    missingByDate.forEach((entries, dateIso)=>{
      entries.sort((a,b)=> a.noNum - b.noNum || a.idx - b.idx);
      const baseMs = Date.parse(`${dateIso}T00:00:00.000Z`);
      entries.forEach((entry, orderIdx)=>{
        const ts = Number.isNaN(baseMs) ? (Date.now() + entry.idx) : (baseMs + orderIdx);
        entry.v.createdAt = new Date(ts).toISOString();
        changed = true;
      });
    });

    return changed;
  }

  function loadDB(){
    try{
      const s=localStorage.getItem(STORE_KEY);
      if(s){
        const data=JSON.parse(s)||{};
        if(Array.isArray(data.vouchers)) DB.vouchers = data.vouchers;
        if (ensureVoucherCreatedAt()) saveDB();
      }
    }catch(e){}
  }
  function saveDB(){
    localStorage.setItem(STORE_KEY, JSON.stringify({vouchers: DB.vouchers}));
    if (typeof scheduleSMMRefresh === 'function') scheduleSMMRefresh();
  }

