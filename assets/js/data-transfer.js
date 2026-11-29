  // ---------- Veri Yönetimi ----------
  function exportTSV(){
    const tsv = buildVouchersTSVContent();
    const fileName = buildBackupFileName(new Date());
    downloadTSV(tsv, fileName);
    BACKUP_STATE.manualReminderActive = false;
    saveBackupMetadataAfterSuccess();
  }

  function importVouchersTSV(file){
  const r = new FileReader();
  r.onload = ()=>{
    try{
      const text = String(r.result).replace(/\r/g,'').trim();
      if(!text) throw new Error('Boş dosya.');
      const lines = text.split('\n').filter(x=>x.trim().length>0);
      if(lines.length < 2) throw new Error('Veri satırı bulunamadı.');

      const headerLine = lines[0];
      // Önce TAB; yoksa ; (eski davranış korunur)
      const delim = headerLine.includes('\t') ? '\t' : (headerLine.includes(';') ? ';' : '\t');

      const norm = s => String(s).toLowerCase()
        .replace(/ı/g,'i').replace(/İ/g,'i')
        .replace(/ş/g,'s').replace(/Ş/g,'s')
        .replace(/ç/g,'c').replace(/Ç/g,'c')
        .replace(/ğ/g,'g').replace(/Ğ/g,'g')
        .replace(/ö/g,'o').replace(/Ö/g,'o')
        .replace(/ü/g,'u').replace(/Ü/g,'u').trim();

      const unquote = s => String(s ?? '').replace(/^"(.*)"$/, '$1').trim();
      const isSubAccountCode = code => /\d{3}\./.test(code);
      const hasSubAccount = code =>
        Array.isArray(SUBACCOUNTS) && SUBACCOUNTS.some(s => s.code === code);
      const accountNamesFromFile = new Map(); // code -> ad

      // Başlık indeksleri (sende var olan esnek kurallarla aynı)
      const headers = headerLine.split(delim).map(h=>norm(h));
      const idx = {
        tarih:  headers.findIndex(h=>h.startsWith('tarih')),
        fisno:  headers.findIndex(h=>h.includes('fis') && h.includes('no')),
        fisac:  headers.findIndex(h=>h.includes('fis') && h.includes('acik')),
        hesap:  headers.findIndex(h=>h.includes('hesap') && h.includes('kodu')),
        hesapad: headers.findIndex(h=>h.includes('hesap') && (h.includes('adi') || h.endsWith('ad')) && !h.includes('kod')),
        borc:   headers.findIndex(h=>h.startsWith('borc')),
        alacak: headers.findIndex(h=>h.startsWith('alacak')),
        miktar: headers.findIndex(h=>h.startsWith('miktar')),
        acik:   headers.findIndex(h=>h==='aciklama' || h.endsWith('aciklama')),
      };
      ['tarih','fisno','hesap','borc','alacak'].forEach(k=>{
        if(idx[k]===-1) throw new Error(`Başlık eksik veya farklı: ${k}`);
      });

      // --- Fişleri gruplama hazırlığı (mevcut davranış) ---
      const groups = new Map(); // key = ISO|No

      // >>> YENİ: Dosyada geçen TÜM hesap kodlarını toplayacağız
      const seenAccounts = new Set();
      const subAccountsInFile = new Set();

      for(let i=1;i<lines.length;i++){
        const parts = lines[i].split(delim);
        if(parts.every(p=>!String(p).trim())) continue;

        const dmy = unquote(parts[idx.tarih] ?? '');
        const iso = isoFromDMY(dmy);
        if(!iso) throw new Error(`Geçersiz tarih (${dmy}) satır ${i+1}`);

        const no   = unquote(parts[idx.fisno] ?? '').toString().trim();
        const fAc  = idx.fisac>-1 ? unquote(parts[idx.fisac] ?? '').toString().trim() : '';
        const hesap= unquote(parts[idx.hesap] ?? '').toString().trim();
        const hesapAd = idx.hesapad>-1 ? unquote(parts[idx.hesapad] ?? '').toString().trim() : '';
        const borc = toNum(unquote(parts[idx.borc]));
        const alac = toNum(unquote(parts[idx.alacak]));
        const miktar = idx.miktar > -1 ? toNum(unquote(parts[idx.miktar])) : 0;
        const satA = idx.acik>-1 ? unquote(parts[idx.acik] ?? '').toString().trim() : '';

        // Hesap boş veya her iki taraf da 0/boşsa satırı atla (mevcut davranış)
        if(!hesap || !(borc>0 || alac>0)) continue;

        // >>> YENİ: görülen hesap kodlarını topla
        seenAccounts.add(hesap);
        if (isSubAccountCode(hesap)) subAccountsInFile.add(hesap);
        if (hesap && hesapAd && !accountNamesFromFile.has(hesap)) {
          accountNamesFromFile.set(hesap, hesapAd);
        }

        const key = `${iso}|${no}`;
        if(!groups.has(key)) groups.set(key, {date: iso, no: no, desc: fAc, lines: []});
        const obj = groups.get(key);
        if(!obj.desc && fAc) obj.desc = fAc;
        obj.lines.push({ account:hesap, debit: borc>0?borc:0, credit: alac>0?alac:0, quantity: miktar, desc:satA });
      }

      // >>> YENİ: Alt hesap var mı ve tanımlı mı kontrolü
      // Alt hesap: içinde nokta (.) bulunan kodlar (örn: 100.01, 153.02.05)
      // Kural: Bu tip kodlar SUBACCOUNTS içinde tanımlı değilse import iptal.
      const missingSubs = [];
      if (seenAccounts.size > 0) {
        for (const code of subAccountsInFile) {
          if (!hasSubAccount(code)) missingSubs.push(code);
        }
      }

      let autoOpenedSubCount = 0;
      if (missingSubs.length > 0) {
        const shouldCreate = confirm('TSV içe aktarma hatası: bazı alt hesaplar programda yok. Alt hesaplar açılsın mı? (Mevcut fişler silinecek ve yeni alt hesaplar açılarak yeni fişler kaydedilecektir.)');
        if (!shouldCreate) {
          throw new Error("bazı alt hesaplar programda yok, işlem iptal edildi.");
        }

        // Eski veriyi temizle, eksik olan tüm alt hesapları (dosyada geçenlerin tamamı) aç
        const previousNames = new Map(SUBACCOUNTS.map(sa => [sa.code, sa.name]));
        const subList = Array.from(subAccountsInFile).sort((a, b) => a.localeCompare(b));

        DB.vouchers = [];
        saveDB();

        SUBACCOUNTS.splice(0, SUBACCOUNTS.length);

        const makeAutoName = (code) => {
          const parts = code.split('.');
          const suffix = parts.slice(1).join('.');
          const main = ACCOUNTS.find(a => a.code === code.slice(0,3));
          const rootName = main ? main.name : 'Alt Hesap';
          return `${rootName} (${suffix})`;
        };

        subList.forEach(code => {
          const name = accountNamesFromFile.get(code) || previousNames.get(code) || makeAutoName(code);
          SUBACCOUNTS.push({ code, name });
          autoOpenedSubCount++;
        });

        saveSubaccounts();
        refreshAllAccountSelectElements();
        try{ renderCoaList(); }catch(_){}
        newVoucher();
      }

      // --- Buradan sonrası aynı: fişleri kaydet, özet mesajı ver ---
      let ok=0, fail=0, errs=[];
      groups.forEach(v=>{
        try{ upsertVoucher(v); ok++; }
        catch(e){ fail++; errs.push(e.message); }
      });

      refreshVoucherList();
      renderMizan();

      const msg = `TSV içe aktarma tamamlandı. Başarılı fiş: ${ok}${fail?`, Hatalı: ${fail}`:''}${autoOpenedSubCount ? `, Açılan alt hesap: ${autoOpenedSubCount}` : ''}`;
      if(fail) alert(msg + '\nİlk hata: ' + (errs[0]||'')); else alert(msg);

    }catch(e){
      alert('TSV içe aktarma hatası: ' + e.message);
    }
  };
  r.readAsText(file, 'utf-8');
}

  function showAccountExportDialog(){
    return new Promise(resolve=>{
      const existing = document.getElementById('accountExportModal');
      if (existing) existing.remove();

      const backdrop = document.createElement('div');
      backdrop.id = 'accountExportModal';
      backdrop.className = 'modal-backdrop show';
      backdrop.setAttribute('aria-hidden','false');

      const card = document.createElement('div');
      card.className = 'modal-card';
      card.style.maxWidth = '520px';
      card.style.padding = '16px';
      card.style.gap = '10px';

      const title = document.createElement('h3');
      title.textContent = 'Hesap Planı İndir';
      title.style.margin = '0';

      const info = document.createElement('div');
      info.textContent = 'Dışa aktarılacak kapsamı seçiniz.';
      info.className = 'muted';

      const choices = document.createElement('div');
      choices.className = 'option-choices';

      const options = [
        { value:'all',  title:'Tüm hesap planı',     hint:'Ana hesaplar ve alt hesaplar birlikte' },
        { value:'subs', title:'Sadece alt hesaplar', hint:'Ana hesaplar olmadan alt hesap satırları' }
      ];

      let selected = 'all';
      const tiles = [];
      const setSelected = (val)=>{
        selected = val;
        tiles.forEach(t=>{
          const active = t.value === val;
          t.tile.classList.toggle('selected', active);
          t.input.checked = active;
        });
      };

      options.forEach(opt=>{
        const tile = document.createElement('label');
        tile.className = 'option-tile';
        tile.setAttribute('tabindex','0');

        const radio = document.createElement('input');
        radio.type = 'radio';
        radio.name = 'accountExportScope';
        radio.value = opt.value;

        const textWrap = document.createElement('div');
        const t = document.createElement('div');
        t.className = 'option-title';
        t.textContent = opt.title;
        const h = document.createElement('div');
        h.className = 'option-hint';
        h.textContent = opt.hint;
        textWrap.append(t,h);

        tile.append(radio, textWrap);
        tiles.push({ tile, input: radio, value: opt.value });

        const activate = (e)=>{ e.preventDefault(); setSelected(opt.value); };
        tile.addEventListener('click', activate);
        tile.addEventListener('keydown', e=>{
          if (e.key === 'Enter' || e.key === ' ') activate(e);
        });
        choices.appendChild(tile);
      });
      setSelected(selected);

      const actions = document.createElement('div');
      actions.style.display = 'flex';
      actions.style.justifyContent = 'flex-end';
      actions.style.gap = '8px';

      const cancelBtn = document.createElement('button');
      cancelBtn.textContent = 'İptal';

      const confirmBtn = document.createElement('button');
      confirmBtn.textContent = 'Hesap Planı İndir';
      confirmBtn.className = 'primary';

      const cleanup = (val)=>{
        backdrop.removeEventListener('click', onBackdrop);
        document.removeEventListener('keydown', onKey);
        backdrop.remove();
        resolve(val);
      };
      const onBackdrop = (ev)=>{ if (ev.target === backdrop) cleanup(null); };
      const onKey = (ev)=>{ if (ev.key === 'Escape') cleanup(null); };

      cancelBtn.addEventListener('click', ()=> cleanup(null));
      confirmBtn.addEventListener('click', ()=> cleanup(selected));
      backdrop.addEventListener('click', onBackdrop);
      document.addEventListener('keydown', onKey);

      actions.append(cancelBtn, confirmBtn);
      card.append(title, info, choices, actions);
      backdrop.appendChild(card);
      document.body.appendChild(backdrop);
      setTimeout(()=> confirmBtn.focus(), 50);
    });
  }

  async function exportAccountsTSV(){
    const scope = await showAccountExportDialog();
    if (!scope) return;

    const headers = ['Hesap Kodu', 'Hesap Adı', 'Taraf'];
    const rows = [headers.join('\t')];

    const accounts = scope === 'subs'
      ? (SUBACCOUNTS || []).map(sa=>{
          const meta = getAccMeta(sa.code);
          return { code: sa.code, name: sa.name, side: meta?.side || '' };
        }).sort((a,b)=> a.code.localeCompare(b.code))
      : getAllAccountsFlat();

    accounts.forEach(acc => {
      rows.push([acc.code, acc.name, acc.side || ''].join('\t'));
    });

    const tsv = '\uFEFF' + rows.join('\n');
    const blob = new Blob([tsv], { type: 'text/tab-separated-values;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'hesap-plani.tsv';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
function importAccountsTSV(file){
  const r = new FileReader();
  r.onload = ()=>{
    try {
      const text = String(r.result).replace(/\r/g,'').trim();
      if (!text) throw new Error('Boş dosya.');
      const lines = text.split('\n').filter(x => x.trim().length > 0);
      if (lines.length < 2) throw new Error('Hesap satırı bulunamadı.');

      const headerLine = lines[0];

      // Ayraç tespiti (TSV öncelikli)
      const delim = headerLine.includes('\t') ? '\t' : (headerLine.includes(';') ? ';' : '\t');

      // Türkçe karakter normalize
      const norm = s => String(s).toLowerCase()
        .replace(/ı/g,'i').replace(/İ/g,'i')
        .replace(/ş/g,'s').replace(/Ş/g,'s')
        .replace(/ç/g,'c').replace(/Ç/g,'c')
        .replace(/ğ/g,'g').replace(/Ğ/g,'g')
        .replace(/ö/g,'o').replace(/Ö/g,'o')
        .replace(/ü/g,'u').replace(/Ü/g,'u').trim();

      // Çift tırnakları temizle
      const unquote = s => String(s ?? '').replace(/^"(.*)"$/, '$1').trim();

      // Başlık indeksleri (Taraf opsiyonel!)
      const headers = headerLine.split(delim).map(h => norm(h));
      const idx = {
        code: headers.findIndex(h => h === 'hesap kodu' || h === 'hesap_kodu' || h === 'kod' || h === 'code'),
        name: headers.findIndex(h => h === 'hesap adi' || h === 'hesap_adi' || h === 'ad' || h === 'name'),
        side: headers.findIndex(h => h === 'taraf' || h === 'side') // opsiyonel
      };

      // Artık "Taraf" zorunlu değil
      if (idx.code === -1 || idx.name === -1) {
        throw new Error('Gerekli başlıklar eksik: "Hesap Kodu" ve "Hesap Adı" bulunmalıdır. (Taraf opsiyoneldir)');
      }

      const newMainAccounts = [];
      const newSubAccounts = [];
      const validationErrors = [];
      let okCount = 0;
      let inheritedMainSideCount = 0;

      for (let i = 1; i < lines.length; i++) {
        const parts = lines[i].split(delim);

        // Zorunlu indeksler mevcut mu?
        if (parts[idx.code] == null || parts[idx.name] == null) {
          validationErrors.push(`Satır ${i + 1}: Zorunlu sütunlar (Hesap Kodu / Hesap Adı) eksik.`);
          continue;
        }

        const code = unquote(parts[idx.code]);
        const name = unquote(parts[idx.name]);
        const sideRaw = (idx.side >= 0 && parts[idx.side] != null) ? unquote(parts[idx.side]) : '';
        let side = sideRaw.toUpperCase();

        // Zorunlu alanlar: KOD + AD (Taraf zorunlu değil)
        if (!code || !name) {
          validationErrors.push(`Satır ${i + 1}: "Hesap Kodu" ve "Hesap Adı" boş olamaz.`);
          continue;
        }

        // Hesap kodu formatı
        const isMainAccount = /^\d{3}$/.test(code);
        const isSubAccount  = /^\d{3}(?:\.\d{2})+$/.test(code);

        if (!isMainAccount && !isSubAccount) {
          validationErrors.push(`Satır ${i + 1}: Hesap Kodu geçersiz format. Ana hesap: XXX, Alt hesap: XXX.XX ...`);
          continue;
        }

        // Taraf verildiyse geçerli mi?
        if (side && side !== 'B' && side !== 'A') {
          validationErrors.push(`Satır ${i + 1}: "Taraf" yalnızca B veya A olabilir. (Gelen: "${sideRaw}")`);
          continue;
        }

        // Mükerrer kontrol
        const allCodes = [...newMainAccounts.map(a => a.code), ...newSubAccounts.map(a => a.code)];
        if (allCodes.includes(code)) {
          validationErrors.push(`Satır ${i + 1}: '${code}' kodlu hesap mükerrer.`);
          continue;
        }

        if (isMainAccount) {
          // Ana hesap tarafı boşsa var olan ACCOUNTS'tan miras al
          if (!side && Array.isArray(ACCOUNTS)) {
            const found = ACCOUNTS.find(a => a.code === code && a.side);
            if (found) {
              side = String(found.side).toUpperCase();
              inheritedMainSideCount++;
            }
          }
          // Ana hesabı kaydet (taraf boş kalabilir – istenen davranış bu)
          newMainAccounts.push({ code, name, side: side || '' });

        } else {
          // Alt hesap: üst (kök) hesap var mı?
          const rootCode = code.slice(0, 3);
          const parentExists = newMainAccounts.some(a => a.code === rootCode) ||
                               (Array.isArray(ACCOUNTS) && ACCOUNTS.some(a => a.code === rootCode));
          if (!parentExists) {
            validationErrors.push(`Satır ${i + 1}: Alt hesap '${code}' için üst hesap '${rootCode}' bulunamadı.`);
            continue;
          }

          // Alt hesaplarda taraf zorunlu değil; üst hesaptan zaten kullanılabilir.
          newSubAccounts.push({ code, name });
        }

        okCount++;
      }

      if (validationErrors.length > 0) {
        throw new Error(`Dosyada hatalar var. İlk 5 hata:\n${validationErrors.slice(0, 5).join('\n')}`);
      }

      // Ana hesapları güncelle (önceki ACCOUNTS'u bu set ile değiştiriyoruz)
      ACCOUNTS.splice(0, ACCOUNTS.length, ...newMainAccounts);
      saveMainAccounts();

      // Alt hesapları güncelle
      SUBACCOUNTS.splice(0, SUBACCOUNTS.length, ...newSubAccounts);
      saveSubaccounts();

      // UI güncellemeleri
      refreshAllAccountSelectElements();
      // Hesap planı sekmesi açıksa listeyi anında tazele
      const coaPanel = document.getElementById('accountsPanel');
      if (coaPanel && !coaPanel.hidden) {
        showCoaPanel();
      }
      newVoucher();
      refreshVoucherList();
      renderMizan();

      const inheritedMsg = inheritedMainSideCount
        ? ` ${inheritedMainSideCount} ana hesap için "Taraf" mevcut planınızdan miras alındı.`
        : '';

      alert(`Hesap planı başarıyla yüklendi. ${newMainAccounts.length} ana hesap, ${newSubAccounts.length} alt hesap; toplam ${okCount} kayıt eklendi.${inheritedMsg}`);

    } catch(e) {
      alert('Hesap planı yükleme hatası: ' + e.message);
    }
  };
  r.readAsText(file, 'utf-8');
}

    function clearAll(){return clearSettingsVouchers();}
