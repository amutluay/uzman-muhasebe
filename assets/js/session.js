
  // =====================
  // BASİT MUHASEBE - Tek Dosya (Hesap Planı SABİT)
  // =====================

  // --- Kaydet mesajı kontrolü ve "dirty" takibi ---
  let FORM_DIRTY = false;
  let READONLY_MODE = false; // pasif fişte true
  const BACKUP_LAST_AT_KEY = 'last_backup_at';
  const BACKUP_MANUAL_REMINDER_MS = 30 * 60 * 1000;
  const BACKUP_STATE = {
    lastBackupAt: '',
    manualReminderActive: false,
    manualReminderTimer: null
  };
  function setSavedMessage(visible){
    const msg = document.getElementById('v_msg');
    msg.textContent = visible ? '✔ Kaydedildi' : '';
    if(visible){
      const ticket = Symbol(); setSavedMessage._t = ticket;
      setTimeout(()=>{ if(setSavedMessage._t===ticket && !FORM_DIRTY) msg.textContent=''; }, 1000);
    }
  }
  function markDirty(){
    FORM_DIRTY = true;
    setSavedMessage(false);
  }

  function pad2(n){ return String(n).padStart(2, '0'); }
  function buildBackupFileName(now = new Date()){
    const dateStr = `${now.getFullYear()}${pad2(now.getMonth()+1)}${pad2(now.getDate())}`;
    const timeStr = `${pad2(now.getHours())}${pad2(now.getMinutes())}${pad2(now.getSeconds())}`;
    return `Yedek_${dateStr}_${timeStr}.tsv`;
  }
  function formatBackupTime(iso){
    if (!iso) return '-';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '-';
    return d.toLocaleString('tr-TR', {
      year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', second: '2-digit'
    });
  }
  function buildBackupPromptState(){
    if (BACKUP_STATE.manualReminderActive){
      return { visible:true, blink:true, ok:false, text:'Manuel yedek almayı unutmayınız (tıklayın).' };
    }
    return { visible:false, blink:false, ok:false, text:'Manuel yedek almak için tıklayın' };
  }
  function buildBackupDataStatusText(){
    return `Son yedek: ${formatBackupTime(BACKUP_STATE.lastBackupAt)}`;
  }
  function updateBackupStatusUI(){
    const dataStatus = document.getElementById('backupDataStatus');
    const prompt = document.getElementById('backupPrompt');
    if (dataStatus){
      dataStatus.textContent = buildBackupDataStatusText();
    }
    if (!prompt) return;
    const view = buildBackupPromptState();
    prompt.textContent = view.text;
    prompt.classList.toggle('active', !!view.visible);
    prompt.classList.toggle('blink', !!view.blink);
    prompt.classList.toggle('status-ok', !!view.ok);
  }
  function buildVouchersTSVContent(){
    const headers = ['Tarih','FişNo','FişAçıklaması','HesapKodu','HesapAdı','Borç','Alacak','Miktar','Açıklama'];
    const rows = [headers.join('\t')];
    DB.vouchers.forEach(v=>{
      const tarih = dmyFromISO(v.date);
      const fisNo = v.no ?? '';
      const fisAc = v.desc ?? '';
      (v.lines||[]).forEach(ln=>{
        const accMeta = getAccMeta(ln.account || '');
        const accName = accMeta?.name || '';
        rows.push([
          tarih,
          fisNo,
          fisAc,
          ln.account||'',
          accName,
          fmt(toNum(ln.debit)),
          fmt(toNum(ln.credit)),
          fmt(toNum(ln.quantity)),
          ln.desc||''
        ].join('\t'));
      });
    });
    return '\uFEFF' + rows.join('\n');
  }
  function downloadTSV(tsvContent, fileName){
    const blob = new Blob([tsvContent], {type:'text/tab-separated-values;charset=utf-8'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    a.click();
    setTimeout(()=>URL.revokeObjectURL(url), 1000);
  }
  function saveBackupMetadataAfterSuccess(){
    BACKUP_STATE.lastBackupAt = new Date().toISOString();
    localStorage.setItem(BACKUP_LAST_AT_KEY, BACKUP_STATE.lastBackupAt);
    updateBackupStatusUI();
  }
  function manualBackupDownload(){
    const tsv = buildVouchersTSVContent();
    const fileName = buildBackupFileName(new Date());
    downloadTSV(tsv, fileName);
    BACKUP_STATE.manualReminderActive = false;
    saveBackupMetadataAfterSuccess();
    return true;
  }
  function startManualBackupReminder(){
    if (BACKUP_STATE.manualReminderTimer) return;
    BACKUP_STATE.manualReminderTimer = setInterval(()=>{
      BACKUP_STATE.manualReminderActive = true;
      updateBackupStatusUI();
    }, BACKUP_MANUAL_REMINDER_MS);
  }
  async function handleBackupPromptClick(){
    manualBackupDownload();
    alert('Manuel yedek indirildi.');
  }
  function initBackupUI(){
    BACKUP_STATE.lastBackupAt = localStorage.getItem(BACKUP_LAST_AT_KEY) || '';
    const prompt = document.getElementById('backupPrompt');
    if (prompt){
      prompt.addEventListener('click', handleBackupPromptClick);
    }
    startManualBackupReminder();
    updateBackupStatusUI();
  }

  // --- Son kullanılan/odaklanan hesap ve odak satırı ---
  let LAST_USED_ACCOUNT = '';
  let CURRENT_COA_SELECTED_CODE = '';
  let CURRENT_VOUCHER_ROW = null; // imlecin (focus) olduğu tr
  let CURRENT_VOUCHER_ORIGINAL_KEY = null; // yüklü fişin tarih|no anahtarı
  let CURRENT_MIZAN_SELECTED_CODE = null; // mizan tablosu seçimi

