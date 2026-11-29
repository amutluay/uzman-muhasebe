// ===================================
// YENİ: FİŞ LİSTESİ RAPORU MODAL İŞLEVLERİ
// ===================================

function sortVouchersChronologicallyAndRenumber(){
  return sortSettingsVouchers({showList:true});
}

/** Fiş listesi raporunu gösterir */
function showVoucherListModal() {
  const modal = document.getElementById('voucherListModal');
  const tbody = modal.querySelector('tbody');
  tbody.innerHTML = ''; // Önceki listeyi temizle

  // Fişleri fiş numarasına göre (sayısal olarak) artan sırada sırala
  const sortedVouchers = [...DB.vouchers].sort((a, b) => {
    const numA = parseInt(String(a.no).replace(/[^0-9]/g, ''), 10) || 0;
    const numB = parseInt(String(b.no).replace(/[^0-9]/g, ''), 10) || 0;
    return numA - numB;
  });

  if (sortedVouchers.length === 0) {
    tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;">Kayıtlı fiş bulunamadı.</td></tr>';
  } else {
    const rowsHTML = sortedVouchers.map(v => {
      // Fişin anahtarını oluştur (ana dropdown ile aynı format)
      const key = ymd(v.date) + '|' + v.no;
      
      // Fiş toplamını hesapla (borç veya alacak toplamı)
      const total = (v.lines || []).reduce((sum, line) => sum + toNum(line.debit), 0);

      return `
        <tr data-voucher-key="${key}">
          <td style="text-align:center;">
            <input type="radio" name="selectedVoucher" value="${key}" />
          </td>
          <td>${escapeHTML(v.no)}</td>
          <td>${dmyFromISO(v.date)}</td>
          <td>${escapeHTML(v.desc || '')}</td>
          <td class="right">${fmt(total)}</td>
        </tr>
      `;
    }).join('');
    tbody.innerHTML = rowsHTML;

    tbody.querySelectorAll('tr[data-voucher-key]').forEach(tr=>{
      tr.addEventListener('click', (e)=>{
        if (e.target.closest('input[type="radio"]')) return;
        const radio = tr.querySelector('input[name="selectedVoucher"]');
        if (radio) radio.checked = true;
      });
      tr.addEventListener('dblclick', ()=>{
        const key = tr.dataset.voucherKey || '';
        if (!key) return;
        document.getElementById('v_select').value = key;
        loadSelectedVoucher();
        hideVoucherListModal();
      });
    });
  }

  modal.classList.add('show');
  modal.setAttribute('aria-hidden', 'false');
}

/** Fiş listesi raporunu gizler */
function hideVoucherListModal() {
  const modal = document.getElementById('voucherListModal');
  modal.classList.remove('show');
  modal.setAttribute('aria-hidden', 'true');
}

/** Rapordan seçilen fişi ana forma yükler */
function selectVoucherFromList() {
  const selectedRadio = document.querySelector('#voucherListModal input[name="selectedVoucher"]:checked');
  
  if (!selectedRadio) {
    alert('Lütfen listeden bir fiş seçin.');
    return;
  }

  // Ana dropdown'ın değerini seçilen fişin değeriyle güncelle
  document.getElementById('v_select').value = selectedRadio.value;
  
  // Mevcut yükleme fonksiyonunu çağır
  loadSelectedVoucher();
  
  // Modal'ı kapat
  hideVoucherListModal();
}

