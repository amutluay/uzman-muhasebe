const SMM_STATE = {ready:false,calculated:false,input:new Set(),output:new Set(),overrides:{},timer:null,autoName:'',nameEdited:false};
function smmQuantity(q){return (q/SMM_SCALE).toLocaleString('tr-TR',{maximumFractionDigits:6});}
function smmUnit(value,q){return q>0 && value!=null ? (value*10000/q).toLocaleString('tr-TR',{minimumFractionDigits:2,maximumFractionDigits:2}) : '';}
function smmMoney(value){return value == null ? '—' : fmt(value/100);}
function smmSelectedCodes(){return [...new Set([...SMM_STATE.input,...SMM_STATE.output])];}
function getSMMAccountChoices({side,from='',to=''}={}, {vouchers=DB.vouchers,accounts=getAllAccountsFlat()}={}){
  const totals=new Map();
  for(const voucher of vouchers){
    if(smmCancelled(voucher)) continue;
    const date=ymd(voucher.date);
    if(!smmDate(date)) continue;
    const inPeriod=(!from || date>=from) && (!to || date<=to);
    for(const line of voucher.lines || []){
      const code=String(line.account || ''),amount=smmNumber(line[side]),quantity=smmNumber(line.quantity);
      if(!Number.isFinite(amount) || !amount) continue;
      if(!totals.has(code)) totals.set(code,{hasQuantity:false,q:0,value:0});
      const entry=totals.get(code);
      // Tarih dışında miktarlı hareketi olan hesap açılış stoku için seçilebilir.
      if(Number.isFinite(quantity) && quantity!==0) entry.hasQuantity=true;
      if(!inPeriod) continue;
      if(Number.isFinite(quantity)) entry.q+=Math.round(quantity*SMM_SCALE);
      entry.value+=Math.round(amount*100);
    }
  }
  return accounts.filter(account=>totals.get(account.code)?.hasQuantity)
    .map(account=>({...account,q:totals.get(account.code).q,value:totals.get(account.code).value}));
}
function smmUpdateAutomaticName(){
  const field=document.getElementById('smmName');
  if(SMM_STATE.nameEdited && field.value.trim()) return;
  const code=[...SMM_STATE.input][0];
  const name=code ? getAccName(code) : '';
  field.value=name;SMM_STATE.autoName=name;SMM_STATE.nameEdited=false;
}
function smmRenderAccounts(){
  const from=document.getElementById('smmFrom').value,to=document.getElementById('smmTo').value;
  for(const [kind,title] of [['input','Input'],['output','Output']]){
    const search=document.getElementById('smm'+title+'Search').value.toLocaleLowerCase('tr');
    const selected=SMM_STATE[kind];
    const accounts=getSMMAccountChoices({side:document.getElementById('smm'+title+'Side').value,from,to});
    const rows=accounts.filter(account=>(account.code+' '+account.name).toLocaleLowerCase('tr').includes(search))
      .map(account=>`<tr><td><label><input type="checkbox" data-smm-account="${escapeHTML(account.code)}" data-smm-kind="${kind}"${selected.has(account.code)?' checked':''} /> <span>${escapeHTML(account.code)} · ${escapeHTML(account.name)}</span></label></td><td class="smm-account-number">${smmQuantity(account.q)}</td><td class="smm-account-number">${smmMoney(account.value)}</td></tr>`).join('');
    document.getElementById('smm'+title+'Accounts').innerHTML=`<table class="smm-account-table" aria-label="${kind==='input'?'Stok giriş':'Stok çıkış'} hesap toplamları"><thead><tr><th scope="col">Hesap</th><th scope="col" class="smm-account-number">Miktar</th><th scope="col" class="smm-account-number">Tutar (TL)</th></tr></thead><tbody>${rows || '<tr><td colspan="3" class="muted">Miktar bilgisi olan hesap bulunamadı.</td></tr>'}</tbody></table>`;
  }
  document.getElementById('smmSelectedAccounts').textContent='Giriş: '+([...SMM_STATE.input].join(', ') || 'Seçilmedi')+' · Çıkış: '+([...SMM_STATE.output].join(', ') || 'Seçilmedi');
}
function smmReadConfig(){
  const value=id=>document.getElementById(id).value;
  return {
    name:value('smmName'),inputAccounts:[...SMM_STATE.input],outputAccounts:[...SMM_STATE.output],inputSide:value('smmInputSide'),outputSide:value('smmOutputSide'),
    from:value('smmFrom'),to:value('smmTo'),inventory:value('smmInventory'),valuation:value('smmValuation'),outputNature:'auto',
    overrides:{...SMM_STATE.overrides},openingMode:'history',physicalQuantity:null,
  };
}
function smmUpdateFields(){
  document.getElementById('smmLifoNote').hidden=document.getElementById('smmValuation').value!=='LIFO';
}
function smmVoucherLink(row){
  return `<a href="#voucherPanel" data-smm-voucher="${escapeHTML(row.key)}" title="İlgili fişi aç">${escapeHTML(row.no)}</a>`;
}
function smmLayersHTML(layers,label){
  if(!layers.length) return '';
  return `<h4>${label}</h4><table class="smm-layer-table"><thead><tr><th>Kaynak</th><th>Miktar</th><th>Birim Maliyet</th><th>Tutar</th></tr></thead><tbody>${layers.map(layer=>`<tr><td>${escapeHTML(layer.source || 'Stok katmanı')}</td><td>${smmQuantity(layer.q)}</td><td>${smmUnit(layer.value,layer.q)}</td><td>${smmMoney(layer.value)}</td></tr>`).join('')}</tbody></table>`;
}
function smmStockRowHTML(row,index,periodic){
  const incoming=row.kind==='in';
  const details=smmLayersHTML(row.usedLayers,'Çıkışı karşılayan katmanlar')+smmLayersHTML(row.balanceLayers,'Kalan stok katmanları');
  const info=!incoming?`<details class="smm-line-info"><summary>Satır tutarı</summary><p>${row.nature==='sale'?'Satış tutarı':'Fişteki tutar'}: ${smmMoney(row.amount)} TL<br>${row.nature==='sale'?'Satış fiyatı':'Satır birim tutarı'}: ${smmUnit(row.amount,row.q)} TL<br>Maliyet hesabında kullanılmaz.</p></details>`:'';
  return `<tr><td>${index+1}</td><td>${smmVoucherLink(row)}<small>${escapeHTML(row.code)}</small>${info}</td><td>${escapeHTML(dmyFromISO(row.date))}</td><td>${incoming?smmQuantity(row.q):''}</td><td>${incoming?smmUnit(row.amount,row.q):''}</td><td>${incoming?smmMoney(row.amount):''}</td><td>${!incoming?smmQuantity(row.q):''}</td><td>${!incoming && !periodic?smmUnit(row.cost,row.q):''}</td><td>${!incoming && !periodic?smmMoney(row.cost):''}</td><td>${smmQuantity(row.balanceQ)}</td><td>${!periodic?smmUnit(row.balanceValue,row.balanceQ):''}</td><td>${!periodic?smmMoney(row.balanceValue):''}</td></tr>${details?`<tr class="smm-layer-row"><td colspan="12"><details><summary>Maliyet katmanlarını göster</summary>${details}</details></td></tr>`:''}`;
}
function smmControlsHTML(report){
  if(!report.controls.length) return '';
  const options=[['auto','Otomatik'],['regular','Normal hareket olarak doğrula'],['sale','Satış çıkışı'],['other','Satış dışı çıkış'],['distinct','Bağımsız hareket olarak doğrula'],['ignore','Hariç tut']];
  return `<details class="smm-controls"${report.issues.some(issue=>issue.severity!=='info')?' open':''}><summary>Hareket Kontrolleri (${report.controls.length})</summary><p class="muted">Kaydı değiştirmeden bu hesaplama için sınıflandırın. İade/iskonto/düzeltmenin maliyet kaynağı doğrulanamıyorsa hariç tutulması sonucu eksik bırakabilir; bu hareketleri muhasebede kontrol edin.</p><div class="smm-scroll"><table class="smm-control-table"><thead><tr><th>Fiş / Tarih</th><th>Hesap</th><th>Miktar</th><th>Fiş Satırındaki Tutar</th><th>Bu Hesaplamada</th></tr></thead><tbody>${report.controls.map(row=>`<tr><td>${smmVoucherLink(row)} · ${escapeHTML(dmyFromISO(row.date))}</td><td>${escapeHTML(row.code)}</td><td>${escapeHTML(String(row.rawQuantity ?? ''))}</td><td>${escapeHTML(String(row.rawAmount ?? ''))}</td><td><select data-smm-override="${escapeHTML(row.id)}" aria-label="Fiş ${escapeHTML(row.no)}, ${escapeHTML(row.code)}, satır ${row.lineIndex+1} değerlendirmesi">${options.filter(([value])=>row.kind==='out' || !['sale','other'].includes(value)).map(([value,label])=>`<option value="${value}"${row.override===value?' selected':''}>${label}</option>`).join('')}</select></td></tr>`).join('')}</tbody></table></div></details>`;
}
function smmReportHTML(report){
  const periodic=report.config.inventory==='periodic';
  const heading=`<div class="smm-result-heading"><h3>${escapeHTML(report.config.name)}</h3><span>${periodic?'Aralıklı':'Sürekli'} Envanter · ${escapeHTML(report.config.valuation)} · Mal: ${escapeHTML(report.product)}</span></div>`;
  const warnings=report.issues.length?`<ul class="smm-issues">${report.issues.map(issue=>`<li class="smm-issue-${issue.severity}">${escapeHTML(issue.message)}${issue.key?` <a href="#voucherPanel" data-smm-voucher="${escapeHTML(issue.key)}">Fişe git</a>`:''}</li>`).join('')}</ul>`:'';
  const opening=report.openingQ?`<tr class="smm-opening-total"><th colspan="3" scope="row">Dönem Başı Stok</th><td>${smmQuantity(report.openingQ)}</td><td>${smmUnit(report.openingValue,report.openingQ)}</td><td>${smmMoney(report.openingValue)}</td><td></td><td></td><td></td><td>${smmQuantity(report.openingQ)}</td><td>${periodic?'':smmUnit(report.openingValue,report.openingQ)}</td><td>${periodic?'':smmMoney(report.openingValue)}</td></tr>`:'';
  const closing=periodic?`<tr class="smm-period-end"><th colspan="6" scope="row">Dönem Sonu Değerleme${report.physical?' · Fiili sayım':' · Kaydi miktar (tahmini)'}</th><td>${smmQuantity(report.openingQ+report.inputQ-report.q)}</td><td></td><td>${smmMoney(report.totalOutCost)}</td><td>${smmQuantity(report.q)}</td><td>${smmUnit(report.value,report.q)}</td><td>${smmMoney(report.value)}</td></tr>`:'';
  const summary=[['Dönem Başı Miktar',smmQuantity(report.openingQ)],['Dönem Başı Stok Tutarı',smmMoney(report.openingValue)+' TL'],['Dönem İçi Giriş Miktarı',smmQuantity(report.inputQ)],['Dönem İçi Giriş Tutarı',smmMoney(report.inputValue)+' TL'],['Dönem İçi Çıkış Miktarı',smmQuantity(report.outputQ)],['Toplam Stok Çıkış Maliyeti',smmMoney(report.totalOutCost)+' TL'],['Kaydi Kalan Stok',smmQuantity(report.bookQ)],['Dönem Sonu Stok Miktarı',smmQuantity(report.q)],...(report.physical?[['Fiili / Kaydi Miktar Farkı',smmQuantity(report.difference)]]:[])];
  return heading+warnings+(report.hasMovements?`<div class="smm-scroll"><table class="smm-table" aria-label="SMM stok kartı"><thead><tr><th colspan="3" scope="colgroup">Genel Bilgiler</th><th colspan="3" scope="colgroup">GİREN</th><th colspan="3" scope="colgroup">ÇIKAN</th><th colspan="3" scope="colgroup">KALAN</th></tr><tr>${['Sıra No','Fiş No','Tarih','Miktar','Birim Maliyet','Tutar','Miktar','Birim Maliyet','Tutar','Miktar','Birim Maliyet','Tutar'].map(label=>`<th scope="col">${label}</th>`).join('')}</tr></thead><tbody>${opening}${report.rows.map((row,index)=>smmStockRowHTML(row,index,periodic)).join('')}${closing}</tbody><tfoot><tr><th colspan="3" scope="row">TOPLAM / SON BAKİYE</th><td>${smmQuantity(report.inputQ)}</td><td></td><td>${smmMoney(report.inputValue)}</td><td>${smmQuantity(report.outputQ)}</td><td></td><td>${smmMoney(report.totalOutCost)}</td><td>${smmQuantity(report.q)}</td><td></td><td>${smmMoney(report.value)}</td></tr></tfoot></table></div><p class="smm-note muted">Birim maliyetler toplanmaz. Birden fazla katmanda gösterilen birim tutar ağırlıklı ortalamadır; gerçek katmanlar satır altında açılır.</p>`:'<p class="journal-empty">Seçilen hesap ve tarihlerde değerlendirilebilir stok hareketi yok.</p>')+`<div class="smm-summary">${summary.map(([label,value])=>`<div><span>${label}</span><strong>${value}</strong></div>`).join('')}</div><div class="smm-results"><div><span>Satılan Malın Maliyeti (SMM)</span><strong>${report.saleCost==null?'Kesinleştirilemedi':smmMoney(report.saleCost)+' TL'}</strong></div><div><span>Dönem Sonu Stok Değeri</span><strong>${smmMoney(report.value)}${report.value==null?'':' TL'}</strong></div></div>${smmLayersHTML(report.opening,'Dönem başı maliyet katmanları')}${smmLayersHTML(report.layers,'Dönem sonu maliyet katmanları')}${smmControlsHTML(report)}`;
}
function smmCalculate(){
  SMM_STATE.calculated=true;
  const message=document.getElementById('smmMessage'),content=document.getElementById('smmContent');
  message.textContent='';
  try {
    const report=calculateSMM(smmReadConfig());
    content.innerHTML=smmReportHTML(report);
  } catch(error){content.innerHTML='';message.textContent=error.message || 'Stok kartı hesaplanamadı.';}
}
function refreshSMMPanel(){
  if(!SMM_STATE.ready) return;
  smmRenderAccounts();smmUpdateAutomaticName();smmUpdateFields();
  if(SMM_STATE.calculated) smmCalculate();
}
function scheduleSMMRefresh(){
  if(!SMM_STATE.ready) return;
  // Kaynak kayıt değiştiğinde eski satır onayları yeni verilere uygulanamaz.
  SMM_STATE.overrides={};
  clearTimeout(SMM_STATE.timer);
  SMM_STATE.timer=setTimeout(()=>refreshSMMPanel(),0);
}
function initSMMPanel(){
  SMM_STATE.ready=true;refreshSMMPanel();
  const form=document.getElementById('smmForm');
  form.addEventListener('submit',event=>{event.preventDefault();smmCalculate();});
  form.addEventListener('change',event=>{
    const target=event.target;
    if(target.dataset.smmAccount){
      const set=SMM_STATE[target.dataset.smmKind];target.checked?set.add(target.dataset.smmAccount):set.delete(target.dataset.smmAccount);
      smmRenderAccounts();smmUpdateAutomaticName();
    }
    if(['smmInputSide','smmOutputSide','smmFrom','smmTo'].includes(target.id)) smmRenderAccounts();
    smmUpdateFields();if(SMM_STATE.calculated) smmCalculate();
  });
  form.addEventListener('input',event=>{
    const target=event.target;
    if(target.type==='search' || target.type==='checkbox' || target.tagName==='SELECT') return;
    if(target.id==='smmName') SMM_STATE.nameEdited=!!target.value.trim() && target.value!==SMM_STATE.autoName;
    if(['smmFrom','smmTo'].includes(target.id)) smmRenderAccounts();
    if(SMM_STATE.calculated) smmCalculate();
  });
  for(const title of ['Input','Output']) document.getElementById('smm'+title+'Search').addEventListener('input',smmRenderAccounts);
  document.getElementById('smmContent').addEventListener('change',event=>{
    if(!event.target.dataset.smmOverride)return;
    SMM_STATE.overrides[event.target.dataset.smmOverride]=event.target.value;smmCalculate();
  });
  document.getElementById('smmContent').addEventListener('click',event=>{
    const link=event.target.closest('[data-smm-voucher]');if(!link)return;
    event.preventDefault();openReferencedVoucher(link.dataset.smmVoucher);
  });
  document.addEventListener('subaccounts:changed',scheduleSMMRefresh);
  window.addEventListener('storage',event=>{
    if(event.key===STORE_KEY){loadDB();scheduleSMMRefresh();}
    if(event.key===SUBACC_KEY){loadSubaccounts();scheduleSMMRefresh();}
  });
}
