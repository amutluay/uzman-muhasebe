// Ayarlar: işletme bilgisi, tam yedek ve kayıt yönetimi.
const BUSINESS_TITLE_KEY = 'bmuhasebe_v2_business_title';
const MAIN_ACCOUNTS_KEY = 'bmuhasebe_v2_mainaccounts';
let BUSINESS_TITLE = '';

function normalizeBusinessTitle(value){
  if (typeof value !== 'string') throw new Error('İşletme ünvanı metin olmalıdır.');
  const title=value.trim().replace(/\s+/g,' ');
  if (title.length>100) throw new Error('İşletme ünvanı en fazla 100 karakter olabilir.');
  return title;
}
function displayBusinessTitle(){return BUSINESS_TITLE || 'muhasebe.info';}
function loadBusinessTitle(){
  try {BUSINESS_TITLE=normalizeBusinessTitle(localStorage.getItem(BUSINESS_TITLE_KEY) || '');}catch {BUSINESS_TITLE='';}
}
function businessPrintCSS(){
  const title=displayBusinessTitle().replace(/[\\"]/g,'\\$&').replace(/</g,'\\3c ').replace(/>/g,'\\3e ');
  return `@page { @top-right { content: "${title}"; color:#344a68; font:8pt Arial,sans-serif; } }`;
}
function updateBusinessTitleUI(){
  const label=document.getElementById('businessTitleDisplay');
  if (label){label.textContent=displayBusinessTitle();label.title=displayBusinessTitle();}
  let style=document.getElementById('businessPrintStyle');
  if (!style && document.head){style=document.createElement('style');style.id='businessPrintStyle';document.head.appendChild(style);}
  if (style) style.textContent=businessPrintCSS();
}
function settingsMessage(text,error=false){
  const node=document.getElementById('settingsMessage');
  if (node){node.textContent=text;node.classList.toggle('settings-error',error);}
}
function saveBusinessTitle(){
  try {
    const title=normalizeBusinessTitle(document.getElementById('businessTitle').value);
    localStorage.setItem(BUSINESS_TITLE_KEY,title);
    BUSINESS_TITLE=title;document.getElementById('businessTitle').value=title;
    updateBusinessTitleUI();settingsMessage(title?'İşletme ünvanı kaydedildi.':'İşletme ünvanı temizlendi; muhasebe.info gösteriliyor.');
    return true;
  } catch(error){settingsMessage(error.message,true);return false;}
}
function validateMainAccounts(accounts){
  if (!Array.isArray(accounts) || !accounts.length) throw new Error('Yedekte hesap planı bulunamadı.');
  const codes=new Set();
  return accounts.map(account=>{
    if (!account || !/^\d{3}$/.test(account.code) || typeof account.code!=='string' || typeof account.name!=='string' || !account.name.trim() || !['A','B'].includes(account.side) || codes.has(account.code)) throw new Error('Hesap planında geçersiz veya yinelenen ana hesap var.');
    codes.add(account.code);return {code:account.code,name:account.name,side:account.side};
  });
}
function loadMainAccounts(){
  try {
    const saved=localStorage.getItem(MAIN_ACCOUNTS_KEY);
    if (saved) ACCOUNTS.splice(0,ACCOUNTS.length,...validateMainAccounts(JSON.parse(saved)));
  } catch(error){console.warn('Kaydedilmiş ana hesap planı okunamadı:',error.message);}
}
function saveMainAccounts(){localStorage.setItem(MAIN_ACCOUNTS_KEY,JSON.stringify(ACCOUNTS));}

function buildFullBackup(){
  return {format:'uzman-muhasebe',version:1,exportedAt:new Date().toISOString(),businessTitle:BUSINESS_TITLE,
    accounts:JSON.parse(JSON.stringify(ACCOUNTS)),subaccounts:JSON.parse(JSON.stringify(SUBACCOUNTS)),vouchers:JSON.parse(JSON.stringify(DB.vouchers))};
}
function validateFullBackup(data){
  if (!data || data.format!=='uzman-muhasebe' || data.version!==1 || !Array.isArray(data.subaccounts) || !Array.isArray(data.vouchers)) throw new Error('Dosya, Uzman Muhasebe tam yedek biçiminde değil. Eski TSV yedeği için aşağıdaki TSV alanını kullanın.');
  const businessTitle=normalizeBusinessTitle(data.businessTitle ?? '');
  const accounts=validateMainAccounts(data.accounts),codes=new Set(accounts.map(account=>account.code));
  const subaccounts=data.subaccounts.map(account=>{
    if (!account || typeof account.code!=='string' || !/^\d{3}(?:\.\d+)+$/.test(account.code) || !codes.has(account.code.slice(0,3)) || codes.has(account.code) || typeof account.name!=='string' || !account.name.trim()) throw new Error('Yedekte geçersiz veya yinelenen alt hesap var.');
    codes.add(account.code);return {code:account.code,name:account.name};
  });
  const keys=new Set();
  const vouchers=data.vouchers.map(voucher=>{
    if (!voucher || typeof voucher.date!=='string' || !/^\d{4}-\d{2}-\d{2}$/.test(voucher.date) || ymd(parseDateInput(voucher.date))!==voucher.date || !['string','number'].includes(typeof voucher.no) || (typeof voucher.no==='number' && !Number.isFinite(voucher.no)) || !String(voucher.no).trim() || String(voucher.no).includes('|') || !Array.isArray(voucher.lines) || voucher.lines.length<2) throw new Error('Yedekte geçersiz fiş bilgisi var.');
    const key=voucher.date+'|'+String(voucher.no);
    if (keys.has(key)) throw new Error('Yedekte aynı tarih ve numarayla birden fazla fiş var.');
    keys.add(key);
    if (voucher.desc!=null && typeof voucher.desc!=='string') throw new Error('Yedekte geçersiz fiş açıklaması var.');
    if (voucher.createdAt!=null && (typeof voucher.createdAt!=='string' || Number.isNaN(Date.parse(voucher.createdAt)))) throw new Error('Yedekte geçersiz fiş oluşturma zamanı var.');
    let debitTotal=0,creditTotal=0;
    const lines=voucher.lines.map(line=>{
      if (!line || !codes.has(line.account)) throw new Error(`${key}: Hesap planında bulunmayan hesap var.`);
      const debit=line.debit ?? 0,credit=line.credit ?? 0,quantity=line.quantity ?? 0;
      if (![debit,credit,quantity].every(Number.isFinite) || debit<0 || credit<0 || !((debit>0 && credit===0) || (credit>0 && debit===0)) || !Number.isSafeInteger(Math.round(debit*100)) || !Number.isSafeInteger(Math.round(credit*100)) || (line.desc!=null && typeof line.desc!=='string')) throw new Error(`${key}: Geçersiz fiş satırı veya tutar var.`);
      debitTotal+=debit;creditTotal+=credit;
      return {...line,debit,credit,quantity};
    });
    if (!Number.isFinite(debitTotal) || !Number.isFinite(creditTotal) || Math.abs(debitTotal-creditTotal)>0.005) throw new Error(`${key}: Fiş dengede değil.`);
    return {...voucher,lines};
  });
  return {accounts,subaccounts,vouchers,businessTitle};
}
function downloadFullBackup(){
  try {
    const content=JSON.stringify(buildFullBackup(),null,2);
    const blob=new Blob([content],{type:'application/json;charset=utf-8'}),url=URL.createObjectURL(blob),link=document.createElement('a');
    try {link.href=url;link.download=buildBackupFileName().replace(/\.tsv$/,'.json');link.click();}
    finally {setTimeout(()=>URL.revokeObjectURL(url),1000);}
    BACKUP_STATE.manualReminderActive=false;saveBackupMetadataAfterSuccess();
    settingsMessage('Fişler, hesap planı ve işletme ünvanı birlikte yedeklendi.');return true;
  } catch(error){settingsMessage('Yedek indirilemedi: '+error.message,true);return false;}
}

// Ayrı saklama anahtarları korunur; yazma hatasında tamamlanan adımlar geri alınır.
function persistFullBackup(data){
  const entries=[[STORE_KEY,JSON.stringify({vouchers:data.vouchers})],[SUBACC_KEY,JSON.stringify(data.subaccounts)],[MAIN_ACCOUNTS_KEY,JSON.stringify(data.accounts)],[BUSINESS_TITLE_KEY,data.businessTitle]];
  const previous=new Map(entries.map(([key])=>[key,localStorage.getItem(key)])),written=[];
  try {for (const [key,value] of entries){localStorage.setItem(key,value);written.push(key);}}
  catch(error){
    let rollbackFailed=false;
    for (const key of written.reverse()){
      try {const value=previous.get(key);if(value==null)localStorage.removeItem(key);else localStorage.setItem(key,value);}
      catch {rollbackFailed=true;}
    }
    throw new Error(rollbackFailed?'Yedek kaydedilemedi ve önceki saklama durumu tamamen geri alınamadı. Sayfayı kapatmadan mevcut verileri yedekleyin.':'Yedek kaydedilemedi. Önceki veriler korundu. '+error.message);
  }
}
function settingsChangePrompt(text){
  return confirm(text+(FORM_DIRTY?'\nKaydedilmemiş fiş değişiklikleri de kaldırılacak.':''));
}
function refreshAfterSettingsChange(selectedKey=''){
  refreshAllAccountSelectElements();refreshVoucherList();
  if (!selectedKey || !loadVoucherByKey(selectedKey)) newVoucher();
  renderMizan();renderSettingsPanel();
  const panel=document.getElementById('accountsPanel');if (panel && !panel.hidden)renderCoaList();
  if (typeof scheduleSMMRefresh==='function') scheduleSMMRefresh();
}
async function restoreFullBackup(file){
  const source=JSON.stringify(buildFullBackup(),(key,value)=>key==='exportedAt'?undefined:value);
  try {
    const raw=await file.text(),data=validateFullBackup(JSON.parse(raw.replace(/^\uFEFF/,'')));
    if (source!==JSON.stringify(buildFullBackup(),(key,value)=>key==='exportedAt'?undefined:value)) throw new Error('Dosya okunurken kayıtlar veya hesap planı değişti. Dosyayı yeniden seçin.');
    if (!settingsChangePrompt(`${data.vouchers.length} fiş, ${data.accounts.length} ana hesap ve ${data.subaccounts.length} alt hesap geri yüklenecek. Mevcut fişler, hesap planı ve işletme ünvanı yedektekilerle değiştirilecek. Devam edilsin mi?`)) return false;
    persistFullBackup(data);
    ACCOUNTS.splice(0,ACCOUNTS.length,...data.accounts);SUBACCOUNTS=data.subaccounts;DB.vouchers=data.vouchers;BUSINESS_TITLE=data.businessTitle;
    CURRENT_COA_SELECTED_CODE='';LAST_USED_ACCOUNT='';CURRENT_MIZAN_SELECTED_CODE=null;
    SMM_STATE.overrides={};SMM_STATE.input.clear();SMM_STATE.output.clear();
    document.getElementById('businessTitle').value=BUSINESS_TITLE;updateBusinessTitleUI();
    refreshAfterSettingsChange();settingsMessage(`${data.vouchers.length} fiş ve hesap planı geri yüklendi.`);return true;
  } catch(error){settingsMessage('Yedek geri yüklenemedi: '+error.message,true);return false;}
}
function chronologicalSettingsVouchers(vouchers){
  return vouchers.map((voucher,index)=>({voucher,index})).sort((a,b)=>ymd(a.voucher.date).localeCompare(ymd(b.voucher.date)) || toVoucherNoNum(a.voucher.no)-toVoucherNoNum(b.voucher.no) || a.index-b.index)
    .map(({voucher})=>({...voucher}));
}
function sortSettingsVouchers({showList=false}={}){
  if (!DB.vouchers.length){settingsMessage('Sıralanacak fiş bulunamadı.');return false;}
  if (!settingsChangePrompt(`${DB.vouchers.length} fiş tarihe göre, aynı tarihte eski fiş numarasına göre sıralanıp 1’den başlayarak yeniden numaralandırılacak. Devam edilsin mi?`))return false;
  try {
    const ordered=chronologicalSettingsVouchers(DB.vouchers);
    // Anahtar, eski tarih ve numarayla bulunur; aynı createdAt değerleri karışmaz.
    let selectedKey='';
    const vouchers=ordered.map((voucher,index)=>{
      const originalKey=ymd(voucher.date)+'|'+String(voucher.no);
      voucher.no=String(index+1);
      if (originalKey===CURRENT_VOUCHER_ORIGINAL_KEY && !FORM_DIRTY)selectedKey=ymd(voucher.date)+'|'+voucher.no;
      return voucher;
    });
    localStorage.setItem(STORE_KEY,JSON.stringify({vouchers}));DB.vouchers=vouchers;
    refreshAfterSettingsChange(selectedKey);settingsMessage(`${vouchers.length} fiş tarihe göre sıralandı ve yeniden numaralandırıldı.`);
    if (showList)showVoucherListModal();return true;
  } catch(error){settingsMessage('Fişler sıralanamadı: '+error.message,true);return false;}
}
function clearSettingsVouchers(){
  if (!DB.vouchers.length)return false;
  if (!settingsChangePrompt(`${DB.vouchers.length} fişin tamamı silinecek. Hesap planı ve işletme ünvanı korunacak, fiş numarası 1’den başlayacak. Bu işlem geri alınamaz. Devam edilsin mi?`))return false;
  try {
    localStorage.setItem(STORE_KEY,JSON.stringify({vouchers:[]}));DB.vouchers=[];SMM_STATE.overrides={};
    refreshAfterSettingsChange();settingsMessage('Tüm fişler silindi. Hesap planı ve işletme ünvanı korundu.');return true;
  } catch(error){settingsMessage('Fişler silinemedi: '+error.message,true);return false;}
}
function renderSettingsPanel(){
  const count=DB.vouchers.length;
  const info=document.getElementById('settingsDeleteInfo');
  if (info)info.textContent=`${count} kayıtlı fiş silinir. Hesap planı ve işletme ünvanı korunur; fiş numarası yeniden 1’den başlar.`;
  for (const id of ['settingsSort','btnClear']){const button=document.getElementById(id);if (button)button.disabled=!count;}
  updateBackupStatusUI();
}
function initSettingsPanel(){
  loadBusinessTitle();
  document.getElementById('businessTitle').value=BUSINESS_TITLE;updateBusinessTitleUI();renderSettingsPanel();
  document.getElementById('businessTitleForm').addEventListener('submit',event=>{event.preventDefault();saveBusinessTitle();});
  document.getElementById('settingsExport').addEventListener('click',downloadFullBackup);
  const input=document.getElementById('settingsImport');
  document.getElementById('settingsRestore').addEventListener('click',()=>input.click());
  input.addEventListener('change',async()=>{const file=input.files[0];input.value='';if(file)await restoreFullBackup(file);});
  document.getElementById('settingsSort').addEventListener('click',()=>sortSettingsVouchers());
  document.getElementById('settingsLegacyRestore').addEventListener('click',()=>document.getElementById('fileImportTSV').click());
}
