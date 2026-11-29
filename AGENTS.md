# Proje çalışma kuralları

- Bu proje yalnızca `/Users/alihakan/CodexProjects/Uzman Muhasebe` altında geliştirilir. Mevcut kullanıcı dosyaları ve değişiklikleri korunur.
- Kullanıcı mevcut muhasebe davranışlarından memnun; arayüz değişikliklerinde hesaplama, kayıt biçimi, veri anahtarları ve klavye akışları korunur.
- Önce `README.md` ve `docs/DEVELOPMENT.md` okunur. Orijinal kaynak `baseline/original-4d58d74` etiketindedir.
- JavaScript dosyaları şimdilik ortak kapsamı paylaşan klasik scriptlerdir. Yükleme sırası `index.html` ve `scripts/source-manifest.json` ile uyumlu kalmalıdır.
- Yeni script eklerken veya dosya sırasını değiştirirken tek dosya üretimini de güncelleyin.
- Arayüz düzenlemesinde hücre sıralarına ve DOM metinlerine dayanan mevcut seçicileri kontrol edin.
- İlgili değişiklikten sonra `npm run verify` çalıştırın ve etkilenen ekranı tarayıcıda doğrulayın.
- `dist/` üretilen çıktıdır; elle düzenlemeyin. Gerçek muhasebe kayıtlarını ve kişisel yedekleri repoya eklemeyin.
- Uzak repoya gönderim ve canlı yayın, kullanıcının ilgili talimatı kapsamında yapılır.
