// Hesap ekstresi program içinde kalır; kayıtları ve fiş taslağını değiştirmez.
const ACCOUNT_STATEMENT_STATE={code:'',from:'',to:''};

function getStatementAccounts(vouchers=DB.vouchers){
  const used=new Set();
  for(const voucher of vouchers)for(const line of voucher.lines || []){
    const code=String(line.account || '').trim();
    if(code && (toNum(line.debit) || toNum(line.credit)))used.add(code);
  }
  const accounts=new Map(getAllAccountsFlat().map(account=>[account.code,{code:account.code,name:account.name}]));
  for(const code of used)if(!accounts.has(code))accounts.set(code,{code,name:getAccName(code)});
  return [...accounts.values()].filter(account=>used.has(account.code) || [...used].some(code=>code.startsWith(account.code+'.')))
    .sort((a,b)=>a.code.localeCompare(b.code,'tr',{numeric:true}));
}
function statementDate(value){
  if(!value)return '';
  const iso=ymd(value);
  if(!/^\d{4}-\d{2}-\d{2}$/.test(iso) || ymd(parseDateInput(iso))!==iso)throw new Error('Geçerli bir tarih seçin.');
  return iso;
}
function getAccountStatement(code,{from='',to=''}={},vouchers=DB.vouchers){
  code=String(code || '').trim();from=statementDate(from);to=statementDate(to);
  if(from && to && from>to)throw new Error('Başlangıç tarihi bitiş tarihinden sonra olamaz.');
  let balance=0,debitTotal=0,creditTotal=0,quantityTotal=0,quantityBalance=0;
  const entries=[];
  const ordered=[...vouchers].sort((a,b)=>ymd(a.date).localeCompare(ymd(b.date)) || toVoucherNoNum(a.no)-toVoucherNoNum(b.no));
  for(const voucher of ordered){
    const date=ymd(voucher.date);
    if((from && date<from) || (to && date>to))continue;
    for(const line of voucher.lines || []){
      const account=String(line.account || '').trim();
      if(!code || (account!==code && !account.startsWith(code+'.')))continue;
      const debit=Math.round(toNum(line.debit)*100),credit=Math.round(toNum(line.credit)*100);
      if(!debit && !credit)continue;
      balance+=debit-credit;debitTotal+=debit;creditTotal+=credit;
      const quantity=toNum(line.quantity),side=getAccMeta(account).side;
      quantityTotal+=quantity;
      if(side==='B')quantityBalance+=debit>0?quantity:credit>0?-quantity:0;
      else if(side==='A')quantityBalance+=credit>0?quantity:debit>0?-quantity:0;
      entries.push({key:date+'|'+String(voucher.no),date,no:String(voucher.no),account,
        description:String(line.desc || '').trim() || String(voucher.desc || ''),debit,credit,balance,quantity,quantityBalance,
        side:balance>0?'B':balance<0?'A':'—'});
    }
  }
  return {code,name:getAccName(code),from,to,entries,debitTotal,creditTotal,balance,quantityTotal,quantityBalance,side:balance>0?'B':balance<0?'A':'—'};
}
function accountStatementHTML(report,{print=false,quantities=false}={}){
  const columns=quantities?9:7;
  const rows=report.entries.map(entry=>{
    const attributes=print?'':` data-statement-voucher="${escapeHTML(entry.key)}" tabindex="0" title="${escapeHTML(entry.no)} numaralı fişi aç. Kaynak hesap: ${escapeHTML(entry.account)}"`;
    const details=quantities?`<td class="statement-number">${fmtNoZero(entry.quantity)}</td><td class="statement-number">${fmt(entry.quantityBalance)}</td>`:'';
    return `<tr${attributes}><td>${escapeHTML(dmyFromISO(entry.date))}</td><td>${escapeHTML(entry.no)}</td><td class="statement-description">${escapeHTML(entry.description || '—')}</td><td class="statement-number">${fmtNoZero(entry.debit/100)}</td><td class="statement-number">${fmtNoZero(entry.credit/100)}</td><td class="statement-number">${fmt(Math.abs(entry.balance)/100)}</td><td class="statement-side">${entry.side}</td>${details}</tr>`;
  }).join('');
  const headers=quantities?'<th class="statement-number">Miktar</th><th class="statement-number">Miktar Bakiye</th>':'';
  const totals=quantities?`<td class="statement-number">${fmt(report.quantityTotal)}</td><td class="statement-number">${fmt(report.quantityBalance)}</td>`:'';
  const table=`<table class="account-statement-table${quantities?' statement-with-quantity':''}"><thead><tr><th colspan="${columns}" class="statement-account-title">Hesap: ${escapeHTML(report.code)} ${escapeHTML(report.name)}</th></tr><tr><th>Tarih</th><th>Fiş No</th><th>Açıklama</th><th class="statement-number">Borç</th><th class="statement-number">Alacak</th><th class="statement-number">İşleyen Bakiye</th><th>Taraf</th>${headers}</tr></thead><tbody>${rows || `<tr><td colspan="${columns}" class="muted">Seçilen tarih aralığında hareket bulunamadı.</td></tr>`}</tbody><tfoot><tr><th colspan="3">TOPLAM</th><td class="statement-number">${fmt(report.debitTotal/100)}</td><td class="statement-number">${fmt(report.creditTotal/100)}</td><td class="statement-number">${fmt(Math.abs(report.balance)/100)}</td><td class="statement-side">${report.side}</td>${totals}</tr></tfoot></table>`;
  return print?table:`<div class="account-statement-scroll" role="region" aria-label="Hesap hareketleri" tabindex="0">${table}</div>`;
}
function renderAccountStatementPanel(){
  const state=ACCOUNT_STATEMENT_STATE,accounts=getStatementAccounts(),select=document.getElementById('statementAccount');
  if(!accounts.some(account=>account.code===state.code))state.code=accounts[0]?.code || '';
  select.innerHTML=accounts.map(account=>`<option value="${escapeHTML(account.code)}">${escapeHTML(account.code)} · ${escapeHTML(account.name)}</option>`).join('') || '<option value="">Hareket gören hesap yok</option>';
  select.value=state.code;select.disabled=!accounts.length;
  document.getElementById('statementFrom').value=state.from;document.getElementById('statementTo').value=state.to;
  const content=document.getElementById('accountStatementContent'),message=document.getElementById('accountStatementMessage'),button=document.getElementById('accountStatementPrint');
  message.textContent='';button.disabled=true;
  if(!state.code){content.innerHTML='<div class="journal-empty"><span aria-hidden="true">∑</span><h3>Henüz kayıt yok</h3><p class="muted">İlk fişi kaydettiğinizde hesap hareketleri burada görünecek.</p><button type="button" data-statement-new-voucher>Fiş Girişine Git</button></div>';return;}
  try {
    const report=getAccountStatement(state.code,state);
    content.innerHTML=accountStatementHTML(report,{quantities:!!document.getElementById('statementShowDetails')?.checked});button.disabled=!report.entries.length;
  } catch(error){content.innerHTML='';message.textContent=error.message;}
}
function openAccountStatement(code,{from='',to=''}={}){
  if(!getStatementAccounts().some(account=>account.code===code))return false;
  Object.assign(ACCOUNT_STATEMENT_STATE,{code,from:statementDate(from),to:statementDate(to)});
  activateWorkspaceTab('tab-account-statement',{focus:true});
  return true;
}
function buildAccountStatementPrintHTML(report,{quantities=false}={}){
  const range=report.from || report.to?`<p class="statement-print-range">${escapeHTML(report.from?dmyFromISO(report.from):'Başlangıç')} – ${escapeHTML(report.to?dmyFromISO(report.to):'Son kayıt')}</p>`:'';
  return `<h1>Hesap Ekstresi</h1>${range}${accountStatementHTML(report,{print:true,quantities})}`;
}
async function printAccountStatement(){
  if(JOURNAL_PRINTING || GENERAL_LEDGER_PRINTING)return;
  const message=document.getElementById('accountStatementMessage');message.textContent='';
  let report;
  try {report=getAccountStatement(ACCOUNT_STATEMENT_STATE.code,ACCOUNT_STATEMENT_STATE);}catch(error){message.textContent=error.message;return;}
  if(!report.entries.length){message.textContent='Yazdırılacak hesap hareketi yok.';return;}
  JOURNAL_PRINTING=true;
  const button=document.getElementById('accountStatementPrint');button.disabled=true;
  const root=document.createElement('div');root.id='accountStatementPrintRoot';root.innerHTML=buildAccountStatementPrintHTML(report,{quantities:!!document.getElementById('statementShowDetails')?.checked});
  const style=document.createElement('style');style.textContent='@page { size:A4 portrait; margin:8mm; }';
  let started=false,timeout;
  const beforePrint=()=>{started=true;};
  const cleanup=()=>{
    clearTimeout(timeout);window.removeEventListener('beforeprint',beforePrint);window.removeEventListener('afterprint',cleanup);
    root.remove();style.remove();document.body.classList.remove('account-statement-printing');button.disabled=false;JOURNAL_PRINTING=false;
  };
  try {
    document.body.appendChild(root);document.head.appendChild(style);
    if(document.fonts?.ready)await document.fonts.ready;
    document.body.classList.add('account-statement-printing');window.addEventListener('beforeprint',beforePrint);window.addEventListener('afterprint',cleanup);
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
    window.print();
    if(JOURNAL_PRINTING && !started)timeout=setTimeout(()=>{
      if(started)return;cleanup();message.textContent='Yazdırma penceresi açılmadı. Programı ayrı bir tarayıcıda açıp tekrar deneyin.';
    },2000);
  } catch(error){cleanup();message.textContent=error.message || 'Hesap ekstresi yazdırılamadı.';}
}
function initAccountStatementPanel(){
  document.getElementById('statementShowDetails').addEventListener('change',renderAccountStatementPanel);
  document.getElementById('statementAccount').addEventListener('change',event=>{ACCOUNT_STATEMENT_STATE.code=event.target.value;renderAccountStatementPanel();});
  for(const [id,key] of [['statementFrom','from'],['statementTo','to']])document.getElementById(id).addEventListener('change',event=>{ACCOUNT_STATEMENT_STATE[key]=event.target.value;renderAccountStatementPanel();});
  document.getElementById('accountStatementPrint').addEventListener('click',printAccountStatement);
  const content=document.getElementById('accountStatementContent');
  content.addEventListener('click',event=>{if(event.target.closest('[data-statement-new-voucher]'))activateWorkspaceTab('tab-voucher',{focus:true});});
  const open=event=>{const row=event.target.closest('[data-statement-voucher]');if(row)openReferencedVoucher(row.dataset.statementVoucher);};
  content.addEventListener('dblclick',open);
  content.addEventListener('keydown',event=>{if((event.key==='Enter' || event.key===' ') && event.target.closest('[data-statement-voucher]')){event.preventDefault();open(event);}});
}
