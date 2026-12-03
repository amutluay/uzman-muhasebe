# Geliştirme notları

## Sabit örnek hesap planı

3 Aralık 2026: Kullanıcının sağladığı `Hesap Planı 1.csv` dosyasındaki 286 benzersiz `XXX.XX` alt hesap, Türkçe adları ve sıraları korunarak `example-account-plan.js` içine sabit veri olarak alındı. Ana hesapların tamamı mevcut programda tanımlıdır. Veri SHA256 özeti (JSON.stringify biçiminde) `306af3862f5b13c35e45486f7d5122af1cb503f8a235769d7e6c75081d451367`; testler kaynak veri bütünlüğünü de kontrol eder. Liste ve satırlar dondurulur; yüklenen hesaplar ayrı kopyalardır. Kullanıcı kendi planını düzenlese de örnek şablon değişmez.

Hesap Planı’ndaki Örnek Hesap Planı Yükle yalnız eksik kodları ekler. Mevcut adlar/kodlar, ana plan, fişler ve fiş taslağı (tamamlanmamış hesap araması dahil) korunur. Eksik ana hesap, doğrudan ana hesap hareketi veya taslakta ilgili ana hesap seçimi varsa işlem tümüyle durur; kısmi plan yüklenmez. Aynı kod zaten varsa üzerine yazılmaz. Saklama tek mevcut alt hesap anahtarına, bellek değişikliğinden önce yazılır; hata halinde bellek ve eski saklama korunur. Başarıda seçenek önbelleği ve Hesap Planı seçimleri/listesi yenilenir; fiş alanları yeniden yazılmaz. Tekrar tıklamak veri yazmaz ve hesap çoğaltmaz.

Yeni klasik script `accounts-ui.js` sonrasında HTML/manifestte aynı sırada yer alır; 23 script ve tek HTML üretimi doğrulandı. 12 yeni testle toplam 330 test geçti. Chrome’da boş tek HTML örneğine 286 hesap ekleme (280→566 satır), tekrar yükleme, 153 alt hesap adları, tamamlanmamış fiş taslağının korunması ve bölünmüş sürümde çakışma halinde 284 satırın değişmemesi doğrulandı. 594 pikselde sayfa dışına taşma ve konsol hatası yok. Gerçek kullanıcı kayıtlarında yükleme yapılmadı.

## Hesap Ekstresi miktar ayrıntıları

Miktar (Ayrıntı) Göster kutucuğu Hesap Ekstresi’ndedir; Hesap Planı’na eklenen kutucuk/sütunlar ve bunlara özel hesaplama kodu kaldırılmış, önceki görünüm geri getirilmiştir. Ekstre başlangıçta yedi sütun gösterir; kutucuk işaretlenince Miktar ve Miktar Bakiye ile dokuz sütuna geçer. Miktar satırdaki kayıtlı değerdir; Miktar Bakiye tarih/fiş sırasında hesabın normal borç/alacak yönüne göre ilerler. Ana hesap ekstresi alt hesap hareketlerini de kapsar. Tarih aralığı varsa para ve miktar bakiyeleri aynı aralıkta sıfırdan hesaplanır. Toplam satırında miktar toplamı ve son miktar bakiyesi yer alır.

Seçim hesap/tarih/sekme geçişlerinde DOM içinde korunur, yedek ve veri anahtarları değişmez. Yazdırma seçilen görünümü kullanır; boş aralık ve hesap başlığı colspan değerleri 7/9 sütunla uyumludur. Geniş tablo kendi kaydırma kutusundadır. Yanlış konumdaki özelliğe ait dört test kaldırıldı; ekstreye ait altı yeni kontrol miktar yönleri, iadeler/negatif bakiye, çok seviyeli hesaplar, tarih aralığı, görünüm seçimi, baskı ve boş tabloyu doğrular. `npm run verify`: 318 test. Bölünmüş ve tek HTML sürümünde kutucuğun doğru sekmede bulunması, açma/kapatma, tarih ve sekme geçişi, 10→20→8 miktar bakiyesi ve 594 pikselde sayfa dışına taşmama doğrulandı; tarayıcı hatası yok.

## Program içi hesap ekstresi

`account-statement.js`, Mini Muhasebe referansındaki hesap seçimi, tarih/fiş sırası, borç/alacak, işleyen bakiye, taraf ve yazdırmayı program içindeki Hesap Ekstresi sekmesinde sunar. Ana/ara hesaplar nokta sınırıyla alt hesap hareketlerini kapsar; tutar ve bakiye kuruş cinsinden toplanır. Tarihler boşken tüm kayıtlar, doluyken kapsayıcı tarih aralığı kullanılır. Mizan kendi aralığını taşır; Bilanço/Gelir Tablosu aralığı temizleyerek tüm kayıtları açar. Sekme geçişi fiş taslağını değiştirmez. Satırdan fişe dönüş mevcut `openReferencedVoucher` üzerinden taslak onayı ve salt okunur ön izleme kullanır.

Eski `makeLedgerReportHTML`, açılır ekstre sayfası ve `ledger-open-voucher` pencere mesajlaşması kaldırıldı. Mizan yazdırması için ortak `openReportInNewTab` korunur. Ekstre baskısı mevcut baskı kilidini ve geçici baskı kökünü kullanır; kapanış, engellenme ve hata durumlarında temizlenir. Yeni script kaynak manifestine ve tek HTML üretimine dahildir.

Otomatik kontroller sıralama, açıklama yedeği, kuruş bakiyesi ve B/A değişimi, ana/ara/alt hesap kapsamı, tarih sınırları, boş/geçersiz aralık, kayıt/taslak koruması, ekranlar arası geçiş, fişe dönüş, HTML kaçışları ve baskı yaşam döngüsünü kapsar. `npm run verify`: 312 test. Tarayıcıda bölünmüş ve tek HTML sürümlerinde hesap seçimi, üç kaynak ekrandan geçiş ve ekstreden fiş ön izlemesine dönüş doğrulandı; pencere sayısı değişmedi.

## Mizan sekmesinin sırası

29 Kasım 2026: Mizan sekmesi Hesap Planı’nın hemen sonrasına taşındı. Kimlikler ve panel bağlantıları korunur; klavye geçişleri DOM sırasını kullandığından yeni görsel sırayı izler. Hesaplama ve veri işlevleri değiştirilmedi.

## Fiş Girişi yazdırma menüsünün kaldırılması

29 Kasım 2026: Fiş Yazdır menüsü, Detaylı Fiş/Ana Hesap Fiş seçenekleri, bunların HTML üreticileri, menü olay bağlayıcısı ve yalnız bu akışın kullandığı fiş seçim yardımcısı kaldırıldı. Başlatma çağrısı temizlendi; diğer sekmelerin ortak ekstre ve yazdırma yardımcıları korundu. Kaldırılan iki çıktının karşılaştırması ve iki menü işlevi testi çıkarıldı; muhasebe kayıtları ve veri biçimleri değişmedi. `npm run verify` ile 299 test, 21 script sırası ve tek HTML üretimi geçti. Örnek verili Chrome ekranında menünün bulunmadığı, diğer yedi yazdırma kontrolünün korunduğu ve konsol hatası olmadığı doğrulandı.

## GitHub ve GitHub Pages yayını

29 Kasım 2026: `amutluay/uzman-muhasebe` deposuna Git ile gönderim ve GitHub Pages yayını hazırlandı. Kaynak ve geçmiş Git deposunda korunur; orijinal `Hamuray/GMUH-Program-Alt-Hesapli` uzak bağlantısı `upstream` olarak saklanır. Pages iş akışı `main` gönderiminde Node.js 22 ile `npm run verify` çalıştırır; üretilen `dist/` içeriğini GitHub Pages’e gönderir. Kaynak dosya, yerel test kaydı veya kişisel yedek web yayın paketine eklenmez. Güncel resmî action sürümleri GitHub API üzerinden doğrulandı.

Depo: https://github.com/amutluay/uzman-muhasebe

Program: https://amutluay.github.io/uzman-muhasebe/

## Referansla uyumlu Ayarlar

26 Kasım 2026: [Mini Muhasebe](https://amutluay.github.io/mini-muhasebe/) Ayarlar arayüzü ve herkese açık `standalone.js` içindeki `renderSettings`, `saveBusinessTitle`, `renumberVouchersByDate`, `validateBackup`, `exportBackup`, `uploadBackup`, `deleteAllVouchers` incelendi. İşletme ünvanı (100 karakter, boşken muhasebe.info), tam yedek/geri yükleme, tarih–eski fiş numarası sıralaması ve planı koruyan toplu silme mevcut Ayarlar paneline uyarlandı. Masaüstünde dört kompakt kart, dar görünümde tek sütun kullanılır; modal veya giriş ekranı eklenmez. Eski TSV aktarımı ayrıntılar bölümünde korunur.

`settings.js`, kaynak manifesti ve HTML’de veri aktarımından sonra eklendi; 21 klasik script yüklenir. Mevcut fiş/alt hesap anahtarları ve veri biçimleri korunur. Ünvan `bmuhasebe_v2_business_title`, ana plan `bmuhasebe_v2_mainaccounts` anahtarına yazılır. Ana plan DOMContentLoaded sırasında alt hesaplardan önce yüklenir; ana hesap adı değişikliği ve plan TSV ithali bu anahtarı günceller. Ünvan üst başlıkta metin olarak, ortak yeni pencere ve sayfa baskılarında kaçışlı CSS `@page @top-right` üst bilgisinde gösterilir.

Tam yedek `format:uzman-muhasebe`, `version:1`, `exportedAt`, `businessTitle`, `accounts`, `subaccounts`, `vouchers` içerir. Tüm tanımlı plan ve fiş metadatası korunur. Geri yükleme; biçim/sürüm, ünvan, kodlar, tekrarlar, kök hesap, gerçek tarih, fiş kimliği, hesap referansı, sayısal/tek taraflı satırlar, miktar, oluşturma zamanı ve dengeyi değişiklikten önce doğrular. Dört saklama anahtarı yazılır; hata olursa tamamlanan yazmalar geri alınır ve bellek değiştirilmez. Dosya okunurken kaynaklar değişirse yükleme reddedilir. SMM satır seçimleri yeni veriye uygulanmaması için temizlenir. Taslak kaybı onay metnine eklenir; geri yükleme/silme yeni fiş hazırlar.

Sıralama yalnız tarih, eski sayısal fiş numarası ve eşitlikte mevcut sıra kullanır; tutar, miktar, açıklama ve createdAt değişmez. Ekranda yüklü fiş eski tarih/numara anahtarıyla izlenir; aynı oluşturma zamanlı fişler karışmaz ve ön izleme yeniden hazırlanır. Mevcut Kayıtlı Fişler sıralama düğmesi de aynı işlevi kullanır. Sıralama/silmede saklama işlemi bellek değişiminden önce yapılır. Toplu silme ana/alt hesapları, ünvanı ve yedek zamanını silmez.

26 yeni bölünmüş/tek HTML kontrolü; ünvanı kaydetme/yükleme/boşaltma, HTML/CSS kaçışları, tam indirme içeriği, hareketsiz/çok seviyeli hesaplar, yeniden açılışta kalıcılık, hatalı dosyalar, onay iptali, kısmi yazmada geri alma, okuma sırasında değişiklik, sıralama/fiş izleme ve silme korumalarını kapsar. `npm run verify` ile 303 test, sözdizimi, script sırası ve tek HTML üretimi geçti.

Chrome’da iki sürümün Ayarlar ekranı, ünvan kaydı/üst başlık, tam yedek düğmesinin başarı mesajı ve son yedek zamanı doğrulandı. 594 piksel test çerçevesinde kartlar tek sütundaydı ve panel scrollWidth/clientWidth 560/560 ölçüldü. Boş örnekte sıralama/silme düğmeleri pasifti; konsol hatası yoktu. Dosya indirme olayını bekleyen tarayıcı bağlantısı sonuç vermedi; normal düğme tıklaması başarı mesajını gösterdi. Geri yükleme dosyasıyla tarayıcı denemesi, eklentide yerel dosya erişim izni bulunmadığı için tamamlanamadı; veri dönüşü ve hata durumları otomatik testlerde doğrulandı. Fiziksel baskı üst bilgisi ayrıca basılmadı. Gerçek kullanıcı verilerine dokunulmadı. Görsel: `.local/verification/settings-reference-parity.jpg`.


## Raporlar sekmesinin kaldırılması

26 Kasım 2026: Raporlar üst sekmesi ve paneli, tarih/hesap/stok eşleştirme seçimleri, Hesap Ekstresi–Stok–Kar/Zarar–Bilanço buton olayları, seçim doldurma ve yenileme çağrıları, panel stilleri ve kullanılmayan eski stok raporu kaldırıldı. Eski ayrı bilanço penceresinin aylık seçim/kâr ekleme kodu da çıkarıldı. Ortak ekstre, fiş baskısı ve finansal hesaplama yardımcıları `reports.js` içinde korunur; bilanço üreticisi yalnız veri veya statik baskı döndürür. Fiş baskısı bağımsız `bindVoucherPrintSelect` ile bağlanır. Mizan çift tıklaması kaldırılmış düğmeye basmak yerine `openMizanAccount` üzerinden kendi tarih filtreleriyle doğrudan ekstre açar. Gelir Tablosu/Bilanço ekstreleri ve Toplu Yazdır tüm verileri kullanır. Fişler, yedek biçimi ve veri anahtarları değişmez.

Kaldırılmış eski stok ve etkileşimli bilanço HTML eşdeğerlik testleri çıkarıldı; ortak bilanço verisinin orijinalle eşdeğerliği, Raporlar DOM alanları olmadan mizanın tarih/ay filtreli ekstresi ve iki fiş yazdırma seçeneği test edildi. `npm run verify` ile 277 test geçti, 20 script sırası ve tek HTML üretimi doğrulandı. Chrome örnek verisinde iki sürümde 11 sekme ve kaldırılan 9 kontrolün bulunmadığı görüldü. Mizan 3 Ocak filtresinden açılan ekstre yalnız 200,00 TL hareketini içerdi; Detaylı Fiş menüsü 4 numaralı fişi 700,00 TL dengeli çıktı olarak açtı. Gelir Tablosu 1.200,00 TL, Bilanço 1.500,00 TL aktif/pasif toplamı gösterdi; klavyeyle Hatalar sekmesinden Toplu Yazdır’a geçildi. Konsol hatası yoktu. Ekstre penceresindeki fişe dönüş tıklaması tarayıcının blob URL işlem politikasıyla engellendi; bu akışın mevcut otomatik testleri geçti. Gerçek kullanıcı verilerine dokunulmadı. Görsel: `.local/verification/reports-tab-removed.jpg`.

## Üst sekmelerin kompakt yerleşimi

26 Kasım 2026: Sekmeler arası boşluk sıfırlandı; şerit iç boşluğu 6 piksele, sekme yatay iç boşluğu 8 piksele ve yazı boyutu 12 piksele indirildi. Dar ekran kuralı da aynı kompakt görünüme uyarlandı. Sekmeler gerektiğinde alt satıra geçer; yatay kaydırma kaldırıldı. Sıra, adlar, uyarı sayacı ve klavye geçişleri korunur. Chrome örnek verisinde 1068 piksel program çerçevesinde 12 sekme tek sırada, 594 piksel dar görünümde iki sırada doğrulandı; iki görünümde sekme şeridinin kaydırma genişliği iç genişliğine eşitti. Home/End ile ilk ve son sekme geçişi ve konsol hatası olmadığı doğrulandı. Görsel: `.local/verification/compact-workspace-tabs.jpg`.

## SMM şablonunda ana maliyet hesabı

26 Kasım 2026: Stok 153 ve satış 600/601/602 ana hesaplarındaysa maliyet seçimi mevcut ve kayıt yapılabilir 620, 621, 622, 623 ana hesaplarını listeler. 621 önceliklidir; kullanılamıyorsa ilk uygun ana hesap seçilir. Stok hesabı değişince maliyet seçenekleri yeniden oluşturulur. Seçilen maliyet hesabına borç, 153 hesabına alacak ve çıkış miktarı aktarılır; şablon otomatik kaydetmez. Alt hesaplı stoklarda mevcut 621 ve yardımcı kod eşleşmesi korunur.

Ana hesap modunda yalnız tanımlı, hareket görmemiş alt hesaplar engel değildir; alt hesaplarında hareket bulunan ana hesaplar mevcut `canPostToAccount` kuralıyla hem listeden elenir hem aktarımda reddedilir. Bölünmüş/tek HTML için 10 yeni kontrol ana hesap seçimini, dört maliyet hesabına doğru borç aktarımını, alt hesap hareketi engelini, uygun hesap kalmamasını, geçersiz hesapları ve kayıtsız form aktarımını kapsar. `npm run verify` ile 274 test, sözdizimi ve 20 script sırası geçti; tek HTML yeniden üretildi. Chrome örnek verisinde 623/Borç 180,00 TL ve 153/Alacak 180,00 TL–12 birim aktarıldı; aktarımda dört kalan kayıt sayısı yalnız Kaydet ile beşe çıktı. Tek HTML sürümünde 620 seçimi ve aynı tutarların aktarımı doğrulandı; iki sürümün konsolunda hata yoktu. Gerçek kullanıcı verileri kullanılmadı. Görsel: `.local/verification/smm-main-cost-account.jpg`.

## Satılan Mal Maliyeti şablon penceresi

26 Kasım 2026: Eski dikey stok/yöntem radyo listesi, programla aynı kenarlık, renk, 30 piksel kontrol yüksekliği ve kompakt grid kullanan 700 piksel genişlikli bir pencereyle değiştirildi. Envanter ve değerleme, stok/satış hesapları, tarihler ve maliyet hesabı üç sırada gösterilir. Miktarlı 153/Borç stok hesapları ile aynı yardımcı kodlu 600/601/602/Alacak satış hesapları kullanılır. Seçeneklerde ad, miktar ve tutar vardır; tarih değişince toplamlar yenilenir. 621 hesabı mevcut, kayıt yapılabilir seçeneklerden açıkça seçilir; eşleşen alt hesap varsa önceliklidir, yoksa uygun 621 ana hesabı seçilir. Çok seviyeli yardımcı kodun tamamı korunur; tanımsız hesap üretilmez.

Pencere SMM sayfasındaki güncel envanter, değerleme ve tarihleri alır; başlangıçta Aralıklı Envanter/AOM'dur. Yeni şablon `calculateSMM` çekirdeğini kullanır; sürekli/aralıklı ve FIFO/LIFO/AOM sonuçları stok kartıyla aynıdır. Çıkış miktarı, SMM ve kalan stok değeri aktarım öncesi gösterilir; LIFO eğitim notu ve kaydi değerleme açıklaması görünür. Eski `calculateSMMFromAllVouchers` karşılaştırma işlevi varsayılan çıktısıyla korunur; şablon artık onu çağırmaz.

Şablon seçimi form satırlarını artık hemen boşaltmaz. İptal, dış alana tıklama veya Escape taslağı korur. Odak pencereye alınır, Tab dolaşımı içeride tutulur ve kapanışta geri verilir. Fişe Aktar kaydedilmiş kaynakları yeniden hesaplar, 621/Borç ve stok/Alacak–miktar satırlarını forma getirir; otomatik kaydetmez. Salt okunur fiş koruması devam eder. Açık pencere sırasında kaynak fişler, mevcut taslak veya düzenleme durumu değiştiyse aktarım reddedilir; yeni durum ezilmez.

16 yeni kontrol bölünmüş/tek HTML sürümünde altı kombinasyonun aynı maliyetleri vermesini, varsayılan/aktarılan ayarları, tarih aralığını, miktarlı ve eşleşen hesapları, çok seviyeli kodları, geçersiz/eksik maliyet hesabını, güvenilmez kaynakları, iptalde korumayı, onaylı aktarımı, kayıt yapılmamasını ve değişen/kilitli taslağın korunmasını kapsar. `npm run verify` ile 264 test geçti, 20 script sırası ve tek HTML üretimi doğrulandı.

Chrome'da pencere 700 × 452 piksel ölçüldü; yatay taşma ve konsol hatası görülmedi. Varsayılan Aralıklı/AOM ön izlemesi 12 birim, 180,00 TL SMM ve 120,00 TL stok gösterdi. Başlangıç 3 Ocak olduğunda 7 birim/116,67 TL; aralıklı LIFO 220,00 TL ve sürekli LIFO 190,00 TL doğrulandı. İptal mevcut açıklamayı ve iki boş satırı korudu; Escape kapandı. Fişe Aktar 621/Borç 180,00 TL ve 153.01/Alacak 180,00 TL–12 birim getirdi; kayıtlı fiş sayısı dört kaldı. Gerçek kullanıcı kayıtlarına dokunulmadı. Ekran kaydı `.local/verification/smm-template-compact.jpg` dosyasındadır.

## SMM modülü

26 Kasım 2026: SMM açılışında Aralıklı Envanter ve AOM ön tanımlı seçildi. HTML seçenek sırası ve hesaplama mantığı korunur; kullanıcı yöntemleri değiştirebilir. 248 test geçti ve tek HTML yenilendi. Chrome'da ilk sekme açılışındaki iki seçim doğrulandı; görsel `.local/verification/smm-default-methods.jpg` dosyasındadır.

26 Kasım 2026: SMM muhasebe fişindeki 153.01/Alacak satırı, giriş 153.01/Borç seçilmiş olsa da eski okuyucuda hatalı ters yönlü kayıt sayılıp güvenilirlik bayrağını düşürüyordu; maliyetler boşaltılıyordu. Hata kayıt eksilmesi değil, seçilmeyen yöndeki hareketin doğrulamaya girmesiydi. Önce bu durumu üreten regresyon testleri eklendi ve hatanın yeniden oluştuğu görüldü.

Okuyucu artık seçili yönü sıfır/boş olup yalnız karşı tarafta tutarı bulunan satırı miktar, açıklama, mükerrerlik ve hareket kontrollerinden önce dışlar. Böylece 153/Borç ve 600/Alacak kaynaklarından hesaplanan çıkış, 621/Borç–153/Alacak maliyet fişiyle ikinci kez etkilenmez. Aynı filtre giriş/çıkış ve Borç/Alacak seçimlerinin her ikisinde geçerlidir. Seçili tarafta tutarı bulunan çift taraflı, geçersiz miktarlı/tutarlı, negatif veya belirsiz iade kayıtlarının kontrolleri sürer. Fişler ve saklama biçimi değişmez.

8 yeni kontrol bölünmüş/tek HTML sürümünde altı yöntemin maliyet fişinden önce/sonra aynı sonucu vermesini, otomatik açılış katmanlarının korunmasını, iki yönün simetrisini, seçilmeyen yöndeki miktar hatasının kapsam dışında kalmasını, geçersiz/çift taraflı seçili kayıtların reddini ve veri değişmezliğini kapsar. `npm run verify` ile 248 test geçti. Chrome örneğinde kaydedilmiş 621/Borç 140,00 TL ve 153.01/Alacak 140,00 TL–12 birim fişi ön izlemede doğrulandı. Kartta SMM 140,00 TL, giriş 20, çıkış 12, kalan 8 birim/160,00 TL ve yalnız 4 gerçek hareket bulundu; ters yön uyarısı oluşmadı. AOM 166,67 TL/133,33 TL, 6 Ocak başlangıcında 8 birim/160,00 TL açılış doğrulandı. Gerçek kullanıcı kayıtlarına dokunulmadı, konsol hatası görülmedi. Görsel `.local/verification/smm-direction-filter.jpg` dosyasındadır.

26 Kasım 2026: Kullanıcının isteğiyle Dönem Başı Stok ve Sayım form alanı, elle açılış/sayım girişleri, önceki karta aktarım düğmesi, bunlara bağlı çizim/okuma olayları ve kullanılmayan stiller kaldırıldı. Ekran başlangıç öncesi fişlerden otomatik açılış ve aralıklı yöntemde kaydi dönem sonu miktarı kullanır. Hesaplama çekirdeğinin alternatif açılış/sayım parametreleri korunur; formda bu seçimler bulunmaz. Kaydi değerleme açıklaması artık kaldırılan sayım girişine yönlendirmez; fiili sayım yokken fark satırı gösterilmez. 240 test geçti. Chrome örneğinde formdaki ek bölümlerin kalmadığı, tüm veride 140,00 TL SMM / 160,00 TL stok ve 3 Ocak başlangıcında 5 birim / 50,00 TL otomatik açılış, 90,00 TL SMM / 160,00 TL kapanış doğrulandı. Konsol hatası görülmedi. Görsel `.local/verification/smm-without-opening-controls.jpg` dosyasındadır.

26 Kasım 2026: Kullanıcının isteğiyle Mal Eşleştirmesi ve Çıkış Türü bölümü, ilgili form okuma/çizim olayları, oturum tercihleri ve kullanılmayan stil kaldırıldı. Ekran aynı yardımcı kodlarla otomatik eşleştirme ve hesaba göre satış tanımını kullanır. Farklı yardımcı kod hatası kaldırılan bölüme yönlendirmez. Satır bazındaki Hareket Kontrolleri korunur. 240 test geçti; Chrome örnek kartta yalnız Dönem Başı Stok ve Sayım bölümünün kaldığı, otomatik kart adı ve 140,00 TL SMM / 160,00 TL kalan stok doğrulandı. Görsel `.local/verification/smm-without-mapping.jpg` dosyasındadır.

26 Kasım 2026: Giriş ve çıkış seçim listeleri Hesap / Miktar / Tutar (TL) sütunlarına dönüştürüldü. Seçili yönde, iptal edilmemiş fişlerde geçerli ve sıfırdan farklı miktar kaydı bulunan hesaplar listelenir. Toplamlar seçili tarih aralığındaki aynı yönlü hesap hareketlerinden alınır; miktarsız tutar kayıtları da tutara dahildir. Tarih dışında miktarlı hareketi olan hesaplar açılış seçimi için görünür kalır; dönem toplamı sıfır olabilir. Ana/alt hesaplar tam kodlarıyla ayrı tutulur. Liste araması, çoklu seçim ve hesaplama akışı korunur.

İlk seçili giriş hesabının adı stok kartına otomatik atanır. Çoklu seçimde ilk hesabın adı kullanılır; ilk hesap kaldırılırsa sıradaki hesap adı gelir. Kullanıcının elle düzenlediği ad sonraki seçimlerde ve sekme geçişlerinde korunur. Boş bırakılmış ad yeni seçimle tekrar otomatik doldurulabilir. Kaynak plan değişikliklerinde otomatik ad güncellenir.

8 ek kontrol; miktarsız hesapların dışlanmasını, miktarsız tutarların toplamını, iptal fişlerini, tarih/yön filtrelerini, açılış hesabının seçilebilir kalmasını, sıfır net miktarı, otomatik ve özel adı kapsar. `npm run verify` ile 240 test geçti. Chrome'da seçim öncesi 20 / 300,00 TL giriş ve 12 / 1.200,00 TL çıkış toplamları, tarih değişiminde 10 / 200,00 TL ve 7 / 700,00 TL, otomatik ad, özel adın korunması ve 140,00 TL SMM / 160,00 TL kalan stok doğrulandı. Konsol hatası görülmedi. Görsel `.local/verification/smm-account-totals.jpg` dosyasındadır.

26 Kasım 2026: Kullanıcının ekli SMM talebine göre `smm-engine.js` ve `smm.js` eklendi. Yeni sekme Mizan'dan sonra açılır. Hesaplar mevcut plandan tam kodlarıyla, çoklu ve bağımsız giriş/çıkış yönleriyle seçilir. Mevcut veri modelinde ürün kodu yoktur; varsayılan mal kimliği yardımcı kodun ana hesaptan sonraki kısmıdır. Farklı mal anahtarları birleştirilmez; aynı mala ait farklı kodlar kullanıcı tarafından açıkça eşleştirilebilir. Ana hesap seçimi alt hesapları kendiliğinden toplamaz.

Hesaplama salt okunurdur. Miktarlar 1/1.000.000 birim, tutarlar tam sayı kuruştur. Oransal kuruş paylaştırması BigInt ile yarım yukarı yuvarlanır; kalan katmanda kuruş artığı korunur. Görüntüde para ve birim maliyet iki ondalık basamaktır; miktar ve hesaplama hassasiyeti korunur. Giriş maliyetine yalnız seçili satır tutarı alınır; ayrı KDV, fiş toplamı ve satış gelirleri maliyet değildir. Hareketler tarih, oluşturulma zamanı, fiş no, kayıt ve satır sırasıyla sıralanır.

Sürekli FIFO/LIFO o anda bulunan katmanlardan çıkar; sürekli AOM her girişte hareketli ortalama oluşturur. Aralıklı FIFO dönem sonunu son girişlerden, LIFO ilk girişlerden, AOM dönemsel ortalamadan değerler. Aralıklı satırlarda çıkış ve kalan maliyetler boş kalır; dönem sonu değerlemesi ayrıca gösterilir. Kapanış katmanları eskiden yeniye saklanır; FIFO dönem sonu seçiminin ters yönde yapılması sonraki dönem katman sırasını tersine çevirmez.

Açılış kaynakları: başlangıç öncesi fişlerin seçilen yöntemle sürekli değerlemesinden kalan katmanlar, açıkça seçilmiş açılış fişleri, elle girilen birden fazla katman veya önceki kart kapanışı. Seçilen açılış fişleri dönem hareketinden çıkarılır. Elle açılışta fiş kaynağı seçimi veya fişlerde ayrıca bulunmadığına ilişkin doğrulama gerekir. Katman aktarımında aynı mal/hesap/yön ve ardışık tarih şartı aranır; aradaki hareketlerin atlanması engellenir. Kaynak kayıt/plan değişince eski satır onayları ve önceki kart aktarımı geçersizleşir.

Satış niteliği 600/601/602 hesaplarından veya açık kullanıcı seçiminden belirlenir. Diğer çıkışlar belirsizdir; satış dışı çıkışlar sürekli yöntemde SMM'ye eklenmez. Aralıklı yöntemde satış dışı çıkış veya sayım farkı varsa toplam çıkış maliyeti ayrıca gösterilir, tamamı SMM olarak adlandırılmaz. Fiili miktar boşsa kaydi miktar kullanıldığı belirtilir. İptal bayrakları (`cancelled`, `canceled`, `isCancelled`, `iptal`) ve bilinen iptal durumları olan fişler dışlanır; mevcut uygulamada ayrıca bir iptal alanı eklenmez.

Miktarsız, sıfır, geçersiz, negatif, çift/ters yönlü ve olası iade/iskonto/düzeltme satırları otomatik normal hareket sayılmaz. Kullanıcı fişe gider veya yalnız bu hesaplamada normal/satış/satış dışı/hariç sınıflandırması yapabilir. Negatif stok ve hatalı kaynakta kesin maliyet kaldırılır. Fiziksel stok hareketi kimliği varsa aynı hareket bir kez alınır; çelişki hata verir. Böyle bir kimlik bulunmayan mevcut modelde aynı fişte farklı hesaplarda aynı miktar olası mükerrer sayılır; kullanıcı satırları hariç tutmalı veya bağımsız hareket olduklarını doğrulamalıdır. Ayrı fişlerde aynı fiziksel hareketin tekrar kaydedildiği mevcut veriden kesin belirlenemez.

Stok kartı 3 genel + 3 giriş + 3 çıkış + 3 kalan sütunu, katman ayrıntıları, fiş bağlantıları ve sonuç kartları içerir. Satır/katman maliyetleri, açılış, dönem giriş/çıkışları, toplam çıkış maliyeti, kalan değer ve sayım farkı ayrıdır. SMM girişleri ve hesaplama tercihleri sayfa belleğindedir; yeni veri anahtarı, kayıt biçimi, otomatik muhasebe fişi, kart kaydetme veya yedek kapsamı değişikliği yoktur. `saveDB`/`saveSubaccounts` sonrası yeniden hesaplama zamanlanır; yöntem/hesap/tarih/tutar seçimlerinde de görünüm yenilenir. Diğer ekranlar ve muhasebe davranışları korunur.

46 yeni kontrol, bölünmüş ve tek HTML sürümlerinde altı kombinasyonu bağımsız beklenen sonuçlarla; KDV/satış tutarının dışlanmasını, çoklu/ters yönlü hesapları, mal ayrımını, üç açılış kaynağını, katman aktarımını, fiili farkı, belirsiz/satış dışı çıkışları, hatalı kayıtları, iptali, mükerrer hareketi, sıralamayı, kuruş korumasını, HTML güvenliğini ve değişiklik sonrası yeniden hesabı kapsar. `npm run verify` ile 232 test geçti; 20 scriptin sırası ve tek HTML üretimi doğrulandı.

Chrome'da tek HTML ve bölünmüş sürüm örnek verilerle doğrulandı. Sürekli FIFO/LIFO/AOM çıkış maliyetleri 140,00/190,00/166,67 TL; aralıklı maliyetler 140,00/220,00/180,00 TL oldu. Açılış fişi, elle açılış, sonraki dönem aktarımı, fiili fark, farklı malın reddi, fiş bağlantısı ve örnek alış miktarı değişince 60,00 TL SMM/240,00 TL kalan stok güncellemesi kontrol edildi. Ana tablo 1.028 piksel iç çerçevede kaldı, konsol hatası görülmedi. Gerçek kayıtlar kullanılmadı. Dar ekran stilleri eklendi; 594 piksel test iframe'inde otomasyon sekme etkileşimini gerçekleştiremediği için SMM'nin dar ekran görsel doğrulaması tamamlanamadı. Ekran kaydı `.local/verification/smm-stock-card.jpg` dosyasındadır.

## Gelir Tablosu sekmesi

26 Kasım 2026: Başlığa Borç/Alacak Detay Göster kutusu eklendi. Başlangıçta kapalıdır; kapalıyken Hesap ve TL Tutar, açıkken dört sütun gösterilir. Ara toplamların sütun birleşimi görünümle birlikte değişir. Seçim sekme geçişinde korunur ve A4 baskıya taşınır. Mevcut testler her iki görünümü, aynı toplamları ve seçilen baskı sütunlarını kapsayacak şekilde genişletildi; 186 test geçti. Chrome'da açma/kapatma ve Bilanço sekmesine gidip dönünce seçimin korunması doğrulandı. Ekran kaydı `.local/verification/income-details-hidden.jpg` dosyasındadır.

26 Kasım 2026: Mini Muhasebe'nin Gelir Tablosu ekranı ve `app.js`/`accounting.js` kaynakları incelendi. Mizan ile Bilanço arasına ayrı sekme eklendi. Hesap, Borç, Alacak ve TL Tutar sütunları ile net satış, brüt satış, faaliyet, dönem ve dönem net sonucu kademeleri referansa göre uygulanır. Net satış ara toplamı referanstaki gibi 600 ile 601–612 aralığından başka bir hesap birlikte hareket gördüğünde görünür. Sıfır netli ama hareketli hesaplar da listelenir.

Hareketler tam sayı kuruşla, çok seviyeli alt hesaplar ana hesapta bir kez toplanarak hesaplanır. Referanstaki 60/61, 62, 63, 64–68 ve 69 önek grupları kullanılır. Böylece tüm hareketli 6xx hesapları kapsanır; 7xx otomatik aktarılmaz. Eski Raporlar/Kar-Zarar, Bilanço ve Toplu Yazdır üreticileri ve hesap listeleri değiştirilmedi. Bu eski raporların açık kod listeleri ile yeni referansın tüm 6xx öneklerini kapsaması özellikle 648/690/692 gibi hesaplarda farklı sonuç verebilir. Veri modeli, saklama anahtarları ve fişler değişmez.

Hesap satırında çift tıklama/Enter ana hesabı ve alt hesaplarını kapsayan tüm tarihli ekstreyi açar. Diğer raporların tarih filtreleri ve fiş taslağı korunur. A4 dikey baskı ayrı geçici kökte hazırlanır; ortak baskı kilidi, afterprint temizliği ve hata durumunda kilit açma uygulanır. Yeni script manifest ve tek HTML üretimine eklendi.

14 yeni kontrol alt hesap toplamlarını, beş kademeyi, iadeleri, giderleri, vergiyi, negatif/kuruşlu sonuçları, sıfır netli hareketleri, boş veriyi, filtre/ekstreyi, HTML güvenliğini ve baskı kapanışı/hatalarını kapsar. `npm run verify` ile 186 kontrol geçti. Chrome'da bölünmüş sürümün boş görünümü ve tek HTML sürümünün bellek içi örnek kayıtları doğrulandı. Beş kademe ve 385,00 TL net sonuç, Enter ile 600/alt hesap ekstresi, çift tıklamayla 610 ekstresi ve sekmeler arası fiş taslağının korunması kontrol edildi. Veri satırları beyaz ve sayılar normal kalınlıktadır; tablo kendi çerçevesi içinde kaldı ve tarayıcı hatası görülmedi. Ekran kaydı `.local/verification/income-statement.jpg` dosyasındadır. Gerçek kayıtlar kullanılmadı; gerçek yazıcı çıktısı doğrulanmadı.

## Bilanço sekmesi

26 Kasım 2026: Mini Muhasebe'nin Bilanço ekranı ile `app.js`/`accounting.js` kaynakları incelendi. Hesap Sınıfları, Sınıflar ve Hesaplar, Sınıflar, Gruplar ve Hesaplar kutuları referans gibi birbirini dışlar; seçili kutunun kaldırılması düz hesap görünümüne döndürür. Sınıf özetinde ve sınıf/hesap görünümünde beş sınıf sıfır bakiyeyle de gösterilir; grup görünümünde yalnız kullanılan sınıflar/gruplar listelenir. Aktif ve pasif yan yana, dar ekran için tek sütun stiliyle sunulur.

Mevcut bilanço üreticisine varsayılan çıktıyı değiştirmeyen `dataOnly` seçeneği eklendi. Yeni sekme buradaki ana hesap toplamlarını ve aynı 6xx dönem sonucu hesabını kullanır. Dönem sonucu referanstaki gibi bu sekmenin özkaynak toplamına yalnızca görüntü olarak eklenir. Alt hesaplar ana hesapta bir kez toplanır; kayıtlı fişler değişmez. Eski Raporlar/Bilanço ve Toplu Yazdır hesap davranışı korunur.

Hesap satırında çift tıklama/Enter mevcut ekstre üreticisini açar. Bu akışta ana hesabın alt hesapları ve tüm tarihler kapsanır; diğer rapor filtreleri değiştirilmez. Seçilen görünüm ayrı A4 baskıya aktarılır; ortak baskı kilidi, afterprint temizliği ve hata durumunda kilit açma uygulanır. Yeni script manifest ve tek HTML üretimine eklendi.

18 yeni kontrol; üç görünümün aynı toplamları koruması, alt hesaplar, pozitif/negatif dönem sonucu, birbirini dışlayan seçimler, boş veri, tarih filtrelerinin korunması, ekstre, güvenli HTML ve baskı kapanışı/hatalarını kapsar. Toplam 172 kontrol geçti. Chrome'da tek HTML sürümünde üç seçenek, kaldırınca düz görünüme dönüş, fiş taslağının/seçimin korunması ve Enter ile doğru ekstre açılması doğrulandı. Ekran kayıtları `.local/verification/balance-sheet-*.jpg` altındadır. Chrome görünüm boyutu ayarı yerel sekmeye uygulanmadığı için dar ekranın görsel doğrulaması tamamlanamadı. Gerçek yazıcı çıktısı doğrulanmadı.

## Girişsiz açılış

26 Kasım 2026: Kullanıcı giriş penceresi, üstteki kullanıcı rozeti, kullanıcı kodu doğrulaması, kullanıcı bilgisi okuma/yazma işlevleri ve raporlardaki kullanıcı kutusu kaldırıldı. Kaynakta ayrı bir yönetici parolası veya rol sistemi yoktu; girişe bağlı tüm kontroller kaldırıldı. Açılış doğrudan düzenlenebilir yeni fiş hazırlar; muhasebe kayıtları ve alt hesapların veri biçimi değişmedi. Eski `bmuhasebe_user_info` değeri kullanılmaz ve mevcut tarayıcı verisinden silinmez.

Yedek hatırlatma zamanlayıcısı giriş yerine `initBackupUI` içinde bir kez başlar. Manuel yedek ve hatırlatma bağlantısı kullanıcı kodu istemez; dosya adı `Yedek_YYYYMMDD_HHMMSS.tsv` olur. Sayfadan ayrılma uyarısı kullanıcı giriş durumuna bağlı olmadan korunur.

8 yeni yedek kontrolü; girişsiz zamanlayıcı başlatma, tek zamanlayıcı, eski kullanıcı bilgisinin göz ardı edilmesi, dosya adı, yedek içeriği, hatırlatma bağlantısı ve yedek zamanı güncellemesini bölünmüş/tek HTML sürümlerinde kapsar. Toplam 154 kontrol geçti. Temiz yerel Chrome oturumunda açılış, Enter ile hesap seçimi, ⌘+Enter ile dengeleme ve ⌘+S ile 123,45 tutarlı örnek fiş kaydı doğrulandı; tek HTML sürümü aynı kaydı giriş istemeden yükledi. Gerçek kullanıcı kayıtlarına dokunulmadı.

## Raporlar bölümünün sadeleştirilmesi

26 Kasım 2026: Raporlar bölümündeki Yevmiye Dökümü menüsü ve dört seçenek (Sade, Klasik, Detaylı, Ana Hesap), olay bağlantıları ve kullanılmayan üretici/yardımcı kodları kaldırıldı. Yevmiye Defteri sekmesi ve Toplu Yazdır'daki yevmiye çıktısı korunur. Kalan altı rapor üreticisinin orijinal çıktı karşılaştırmaları ve diğer davranış testleriyle toplam 146 kontrol geçti; kaldırılan dört raporun eşdeğerlik testleri çıkarıldı. Tek HTML sürümünde Raporlar ekranı ve Yevmiye Defteri tarayıcıda doğrulandı.

## Fiş silme koruması

26 Kasım 2026: Yeni fiş girişinde ve düzenleme modunda Sil düğmesi pasiftir. Yalnızca yüklenmesi tamamlanmış, salt okunur ön izlemesi Fiş Girişi panelinde görünen kayıt silinebilir. Ön izleme için bellek içinde yükleme anahtarı, kayıt ve form görüntüsü tutulur; saklama biçimi değişmez. Ekrandaki form/kayıt değişirse, panel gizliyse veya yeni/düzenleme moduna geçilirse silme engellenir.

Silme hedefi açılır listenin seçiminden veya formdaki numaradan türetilmez; yalnızca doğrulanmış yükleme kaydı kullanılır. Mevcut silme onayı tarih ve fiş numarasını gösterir; onay dönüşünde aynı kayıt ve ön izleme tekrar doğrulanır. Kaydetme sonrası yeni fişe geçildiğinde listede eski kayıt seçili kalsa da silinemez.

16 yeni kontrol bölünmüş ve tek HTML sürümünde boş/yeni fişi, düzenlemeyi, iptali, seçim/görüntü ayrışmasını, değişen formu/kaydı, gizli paneli, onay sırasında hedef değişimini ve aynı numaralı farklı tarihli kayıtları kapsar. `npm run verify` ile 150 kontrol geçti. Örnek verilerle boş fişte pasif ve ön izlemede aktif düğme, Fişi Güncelle/Yeni ile tekrar pasifleşme ve sekmeler arası dönüş Chrome'da tek HTML sürümünde doğrulandı. Gerçek kullanıcı kaydı silinmedi. Uygulama içi tarayıcı yerel silme onayında yanıt vermediğinden onay/iptal işlemlerinin veri sonuçları bellek içi testlerle doğrulandı.

## Toplu Yazdır

26 Kasım 2026: Mini Muhasebe'nin Toplu Yazdır ekranı ve `bulk-print.js`/`app.js` kaynakları incelendi. Beş rapor seçim kutusu, sabit rapor sırası, seçim yokken pasif düğme, A4 dikey çıktı ve uygun boyuttaki Gelir Tablosu/Bilanço çiftinin tek sayfaya yerleşmesi uyarlandı. Yevmiye, mevcut Yazdır2 sayfalamasını, devreden toplamlarını ve görünüm seçeneklerini kullanır; büyük defter aynı T kartlarını kullanır.

Toplu çıktı tüm kayıtlı fişleri okur, filtreleri ve fiş taslağını değiştirmez. Mizan gerçek hareket hesaplarını bir kez toplar; alt hesap toplamı üst hesapta tekrar sayılmaz. Gelir Tablosu üreticisinin tüm veriler seçeneği ve Bilanço üreticisinin aynı hesaplanmış veriden statik çıktı seçeneği eklendi; varsayılan rapor çıktıları aynı kaldı. Bilançoya otomatik kâr/zarar eklenmez; eşitsizlik varsa fark baskıda belirtilir.

Baskı içeriği `afterprint` gelene kadar saklanır; hata/engelleme halinde geçici DOM ve kilit temizlenir. Paylaşılan baskı kilidi eşzamanlı yevmiye/büyük defter/toplu baskıyı önler. Yeni script yükleme sırası ve tek dosya üretimine eklendi.

18 yeni kontrol; 32 seçim birleşimi, rapor sırası, alt hesap toplamları, tüm veriler/filtrelerin korunması, bilanço toplamları, çift rapor ölçümü, yevmiye görünümü, önizleme kapanışı ve hata/boş veri durumlarını bölünmüş ve tek HTML sürümünde kapsar. Toplam 134 kontrol geçti. Sekme seçimleri, taslağın korunması ve 320 pikselde taşmama tarayıcıda doğrulandı. Ayrı örnek veri test sayfasında yalnızca `window.print()` yerine `beforeprint` olayı kullanılarak gerçek DOM ölçümleri ve hazırlanan beş rapor görsel olarak kontrol edildi: yevmiye/mizan toplamları 9.050,00; finansal çift yaklaşık 562 piksel ve baskı genişliği 194 mm; tablolarda taşma görülmedi. Bu test sayfası `.local/verification/` altında, dağıtımın dışındadır. Uygulama içi tarayıcı yerel baskı önizlemesini göstermedi; gerçek yazıcı/PDF sayfa çıktısı doğrulanmadı.

## Büyük Defter

25 Kasım 2026: Mini Muhasebe'nin Yevmiye Defteri ve Büyük Defter sekmeleri ile kaynak kodları incelendi. Büyük Defter sekmesi, referanstaki borç/alacak T hesap kartlarına uyarlandı. Gerçek hareketler tarih ve fiş numarasına göre sıralanır; alt hesaplar ayrı tutulur ve ana hesap toplamına tekrar eklenmez. Hareketsiz hesaplar gösterilmez. Hesap toplamları ve bakiye tam sayı kuruş üzerinden hesaplanır; sıfır bakiye borç tarafında görünür.

Fiş numarası bağlantısı salt okunur fişi açar; ortak fişe geçiş işlevi kaydedilmemiş taslağı korur. Sekmeler arasında geçerken fiş alanları yeniden oluşturulmaz. A4 baskıda kartlar iki sütuna yerleştirilir; baskı kartlarında etkileşimli bağlantı bulunmaz.

14 yeni test toplam/bakiye, fiş sırası, alt hesaplar, kuruş hesabı, boş durum, güvenli HTML ve baskı kapanışı akışını kapsar. Toplam 116 kontrol geçti. Örnek kayıtlarla fare/Enter üzerinden doğru fişe geçiş, taslağın korunması, 594/320 pikselde taşmama ve tek HTML sürümünün aynı tutarları göstermesi tarayıcıda doğrulandı. Gerçek yazıcı çıktısı bu ortamda doğrulanmadı.

## Kompakt Fiş Girişi

Fiş alanlarının, düğmelerin ve tablo sütunlarının sırası korunur. Tarih ve numara içeriklerine göre daraltıldı; fiş açıklaması kalan genişliği kullanır. Kayıtlı Fişler bağlantısı ve seçim menüsü aynı sırada kalır; dar ekranda işlem düğmeleri grup halinde alt sıraya geçebilir. Tablo çerçevesi kendi içinde kayar. Hesap seçim listesi tablo taşmasından etkilenmemesi için alanın yanında, ekran sınırları içinde konumlandırılır.

## Yevmiye Defteri

Ana Hesap Göster seçeneği alt hesapları ana hesap ve borç/alacak tarafına göre gruplar. Miktar Göster yalnızca hareket satırlarının miktarını gösterir. Seçenekler bağımsızdır ve iki baskı düzenine de aktarılır. Herhangi biri açıksa kartta Madde Toplamı görünür; fiş ve devreden toplamlar yalnızca gerçek hareketlerden hesaplanır.

Yevmiye sekmesi mevcut kayıtları tarih ve fiş numarasına göre listeler. Çift tıklama veya Enter ilgili fişi salt okunur açar; kaydedilmemiş taslak varsa önce onay istenir. Satır açıklaması seçeneği baskıda da uygulanır. Tek ve çift sütun A4 düzenleri fişleri bölmeden sayfalar ve devreden borç/alacak toplamlarını her sayfada gösterir.

Kaydetme sonrası gecikmeli sıfırlama, bu sırada açılan fişi veya değiştirilen taslağı kapatmaz. Baskı içeriği önizleme bitene kadar kalır; tarayıcı baskıyı başlatmadan çağrıdan dönerse düğmeler yeniden etkinleşir.

Boş durum, kayıt kartı, açıklama seçeneği, çift tıklama ve Enter ile salt okunur açma yerel tarayıcıda doğrulandı. Sayfalama, devreden toplamlar ve baskı içeriğinin temizlenmesi otomatik testlerden geçti. Uygulama içi tarayıcı yerel baskı önizlemesini göstermedi; gerçek çıktı bu ortamda doğrulanmadı.

## Fiş satırı işlem ikonları

Satırlardaki Sil ve Ekle metinleri, arayüz renklerinde çizgisel çöp kutusu ve artı SVG ikonlarıyla değiştirildi. Düğmeler 28 piksel, işlem sütunları 44 piksel genişliğindedir. Açıklama ipuçları ve erişilebilir adlar korunur; Enter ve fareyle ekleme/silme tarayıcıda doğrulandı. Sütun indeksleri ve hesaplama akışı korunur. 82 mevcut kontrol geçti ve tek HTML çıktısı yenilendi.

## Satır bazında KDV ekleme

Fiş girişindeki Kopyala sütunu ve işlevi kaldırıldı; aynı hücrede yan yana %1, %10 ve %20 KDV düğmeleri yer alır. Kaynak satır yalnızca borç içeriyorsa 191/borç, yalnızca alacak içeriyorsa 391/alacak satırı hemen altına eklenir. Satır açıklaması aynen kopyalanır; miktar boş kalır. Fiş toplamları ve değişiklik durumu yenilenir; otomatik kayıt yapılmaz. Veri modeli ve sütun indeksleri korunur.

191 veya 391 ailesinde alt hesap tanımlıysa seçilen orana göre `.01`, `.10` veya `.20` hesabı kullanılır. Bu seçim hareket görmüş olma koşuluna bağlı değildir ve her hesap ailesi için ayrı yapılır. Alt hesap yoksa ana hesap seçilir. Ailede alt hesap bulunduğu halde ilgili oran hesabı yoksa gereken hesap koduyla hata gösterilir; hesap otomatik oluşturulmaz. Seçilen hesabın mevcut hareket kısıtları korunur. Altı eşleşme tarayıcıda doğrulandı; hareketli/hareketsiz hesaplar, eksik oran hesabı ve ailelerin bağımsız seçimiyle toplam 82 kontrol geçti.

Para metni iki kuruş haneli tam sayı kuruşa dönüştürülür; oran ve yarım kuruş yukarı yuvarlama BigInt ile hesaplanır. Geçersiz/negatif/sıfır, çift taraflı veya boş giriş, desteklenmeyen oran ve yuvarlanmadan önce 0,01 TL altındaki KDV reddedilir. Para maskesinin temizlediği geçersiz giriş de KDV için kabul edilmez. 191/391 yoksa veya mevcut ana/alt hesap hareket kuralı izin vermiyorsa satır eklenmez. Pasif fişlerde düğmeler devre dışıdır; işlem ayrıca kilidi kontrol eder. Enter odaktaki KDV düğmesini çalıştırır.

16 Kasım 2026: Bölünmüş ve tek HTML sürümünde 24 yeni test; altı oran/yön senaryosu, kaynak satırın korunması, doğru konuma ekleme, açıklama/miktar, toplamlar, kuruş yuvarlama, para biçimleri, hata durumları, eksik hesap ve kilit kontrolünü kapsar. Toplam 62 kontrol geçti. Ayrı yerel test adresinde altı senaryo, boş/geçersiz/kuruş altı hata mesajları, kayıtta kilitlenme ve düzenlemede açılma, Enter ile KDV, ⌘+Enter ve elle ⌘+S doğrulandı. 594 pikselde düğmeler aynı satırda kaldı; mevcut yerel adresteki kullanıcı kayıtlarına dokunulmadı.

## Mizan toplamlarının tek satırda kalması

Toplam satırında başlıkların satır bölme kuralı kaldırıldı; kuruş kısmı aynı satırda kalır. Sayı sütunları, tabular rakamları farklı ölçebilen canvas yerine gerçek hücre metninin genişliğiyle hesaplanır. Gizli Mizan sekmesi açıldığında genişlikler yeniden ölçülür.

45.379.000,00 örnek toplamıyla masaüstünde ve 594 pikselde, ayrıntılar kapalı/açıkken kuruşların tam görünmesi ve sayfa dışına taşmama doğrulandı. Test ayrı yerel adreste yapıldı; mevcut yerel kayıtlar korunmuştur. 38 mevcut kontrol geçti ve tek HTML çıktısı yenilendi.

## Kompakt Hesap Planı

Alt hesap ekleme sonrasındaki başarı uyarısı kaldırıldı. Yeni hesap yeşil seçim bandıyla işaretlenir ve görünür alana getirilir; arama yeni hesabı gizliyorsa temizlenir. Aynı üst hesaba art arda ekleme için üst hesap seçimi korunur. Ardışık iki ekleme, seçim bandının taşınması ve arama filtresiyle gizlenen yeni hesabın görünmesi tarayıcıda doğrulandı; 82 mevcut kontrol geçti.

Sekme içindeki tekrar eden Hesap Planı başlığı kaldırıldı. Aktarım araçları ve arama geniş ekranda tek sırada; ekleme ve güncelleme alanları iki kompakt sırada yer alır. Kontroller 30 piksel, düğmeler 28 piksel yüksekliğindedir. Alan etiketleri ID'lerle ilişkilidir. Listeye kadar olan bölüm masaüstü tarayıcı kontrolünde 198 piksel ölçüldü.

Liste başlığı mizanla aynı `#e9eff6` rengini ve koyu yazıyı kullanır. Normal veri satırları beyaz, kod ve bakiye rakamları normal kalınlıkta ve tabular hizalıdır. Seçim/üzerine gelme rengi mizanla aynı yeşildir. Kod ve bakiye sütunları içeriklerine göre ölçülür; uzun hesap adları tam metin ipucuyla kısaltılır. Sayı ölçümünde font bileşenleri açıkça kullanılır; `font-variant-numeric` nedeniyle boş dönebilen font kısayoluna dayanılmaz.

Arama, Alt Kod alanından Enter ile hesap adına geçiş ve 320/594/1280 pikselde sayfa taşmaması kontrol edildi; bakiyelerde kesilme görülmedi. 38 mevcut kontrol geçti ve tek HTML çıktısı yenilendi.

## Hesap Planı sekmesi

Hesap Planı, Fiş Girişinden sonraki gerçek bir sekmedir. Eski diyalog içeriği `accountsPanel` içine taşındı; kapatma düğmesi kaldırıldı. Hesap seçimi, arama, ekleme/güncelleme/silme, yapıştırma ve TSV araçları aynı alan kimlikleriyle çalışır. Eksik hesap açma akışı da Hesap Planı sekmesine geçer. Sekme tekrar açıldığında bakiyeler yenilenir; arama ve yazılan taslaklar korunur. Liste kendi içinde kayar.

Fiş taslağının korunması, hesap araması, hesap adı taslağının sekme değişiminde korunması ve sağ okla Hesap Planına geçiş tarayıcıda doğrulandı. 594 piksel görünümde program çerçevesinin dışına taşma görülmedi. Mevcut 38 kontrol geçti; tek HTML çıktısı yenilendi.

## Mizan sütunları ve ayrıntılar

Hesap Kodu başlığı Kod olarak kısaltıldı. Sabit sütun genişlikleri ve elle genişletme tutamaçları kaldırıldı. Kod ve sayı sütunları görünen içeriklerden, sayısal toplamlar da dahil edilerek ölçülür; başlıkların okunması için gerekli kelime genişliği korunur. Hesap adı kalan alanı kullanır; kısaltılan adın tamamı hücre üzerinde görülebilir. Veri satırları beyaz, sayılar normal kalınlıktadır; başlıkların arka planı ve koyuluğu korunur.

B/A, Miktar, Not ve FS sütunları başlangıçta gizlidir. Miktar (Ayrıntı) Göster kutucuğu başlıkları, veri hücrelerini ve toplam hücrelerini birlikte açar/kapatır. Filtreyle yeniden hesaplama kutucuğun durumunu korur; yazdırma için kopyalanan tabloda da gizli hücrelerin `hidden` işaretleri bulunur.

Tablo bir yatay kaydırma kutusuyla sınırlandırılır. Çok uzun sayılar veya dar ekran nedeniyle gereken genişlik fazla olduğunda kaydırma bu kutunun içinde kalır; sayılar kısaltılmaz. 320, 594 ve 1280 piksel genişliklerde hem normal hem ayrıntılı görünümde sayfa taşması ve kesilen sayı olmadığı doğrulandı. Filtre değişiminde ayrıntılar ve 1.100,00 toplamı korundu; tarayıcı hata kaydı yoktu. 38 mevcut kontrol geçti ve tek HTML çıktısı yenilendi.

## Kompakt mizan filtreleri

Mizan seçenekleri ayrı bir grid düzenine alındı; 30 piksel yüksekliğinde kontroller ve daha küçük etiket/boşluklar kullanılıyor. Geniş ekranda tek sıra, 594 piksel genişlikte iki sıra oluşur; daha küçük ekranlarda iki sütuna geçilir. 594 piksel tarayıcı kontrolünde filtre alanı 105 piksel ölçüldü. Mizan türü değiştirilip toplamlar doğrulandı; 38 kontrol geçti ve tek HTML çıktısı yenilendi. Filtrelerin ID'leri ve hesaplama kodları korunur.

## Üst sekmeler

Fiş Girişi, Mizan, Hatalar ve Uyarılar, Raporlar ve Veri Yönetimi alanları tek bir üst sekme çubuğunda toplandı. Önceki açılır/kapanır başlıklar kaldırıldı. Her alan DOM içinde korunur; yalnızca aktif panel görünür. Böylece kaydedilmemiş fiş satırları ve filtreler sekme geçişinde sıfırlanmaz.

- Sekmeler `tablist`, `tab`, `tabpanel`, `aria-controls` ve `aria-selected` ilişkilerini kullanır. Sağ/sol ok, Home ve End ile seçim ve odak birlikte ilerler.
- Uyarılar sekmesinde mevcut uyarı sayısı görünür; sekme seçili olmasa da güncellenir.
- Pasif fiş görünümü artık ilk `legend` metnine değil, sabit `voucherPanel` kimliğine bağlıdır.
- Rapordan fişe dönüş mesajı alındığında Fiş Girişi sekmesi seçilir.
- Tek HTML çıktısı aynı sekme kodunu içerir. İlk taşımanın orijinalle bayt düzeyinde eşitlik kontrolü, bu bilinçli arayüz değişikliğinden sonra farklılık bildirir.

Doğrulama: 38 mevcut test geçti ve tek dosyalı çıktı üretildi. Beş sekmenin içeriği, sağ okla son sekmeden ilkine dönüş, fiş taslağının korunması, Enter ile satıra geçiş, ⌘+Enter ile dengeleme, ⌘+S ile kaydetme ve uyarı sayacının güncellenmesi yerel tarayıcıda kontrol edildi. Rapor penceresine açılan bağlantı tarayıcının erişim kuralına takıldı; rapordan fişe dönüşün uçtan uca tarayıcı kontrolü bu çalışmada tamamlanamadı. Rapor üreticilerinin çıktı eşdeğerliği otomatik testlerde doğrulandı.

## İlk aşamanın sınırı

13 Kasım 2026 tarihinde orijinal kaynak dosyası, ekran görünümü ve uygulama davranışları değiştirilmeden bölümlere ayrıldı.
Ana HTML 8.630 satırdan 482 satıra indi. CSS ve JavaScript içerikleri olduğu gibi taşındı; raporların içinde üretilen HTML/CSS/JavaScript şablonları da korunuyor.

Bu aşamadaki JavaScript dosyaları **klasik, ortak kapsamı paylaşan scriptlerdir**; henüz bağımsız ES modülleri değildir.
Bu tercih, mevcut global fonksiyonları, inline olayları ve başlatma sırasını korumak içindir.
`type="module"`, `async`, `defer` veya yeni bir kapsayıcı fonksiyon eklemek ayrıca bağımlılık çözümlemesi gerektirir.

## Kaynak haritası

| Dosya | Sorumluluk |
| --- | --- |
| `assets/js/session.js` | Form durumu, TSV yedeği ve hatırlatmalar |
| `assets/js/accounts.js` | Ana hesap verisi, çok seviyeli alt hesaplar, hesap seçimi, kayıt durumu ve hesap ailesi yardımcıları |
| `assets/js/accounting.js` | Yansıtma hesabı, tutar/tarih dönüşümleri ve fiş saklama yardımcıları |
| `assets/js/vouchers.js` | Para maskesi, fiş satırları, doğrulama, dengeleme durumu, kaydetme/yükleme ve rapordan fişe dönüş |
| `assets/js/mizan.js` | Mizan, filtreler, uyarılar ve sütun genişlikleri |
| `assets/js/reports.js` | Diğer sekmelerin ortak finansal hesaplama ve yazdırma yardımcıları |
| `assets/js/journal.js` | Yevmiye kayıt kartları, fişe geçiş ve A4 baskı sayfalaması |
| `assets/js/account-statement.js` | Program içi hesap ekstresi, tarih filtreleri, fişe geçiş ve A4 baskı |
| `assets/js/general-ledger.js` | Büyük Defter T hesapları, hareket bağlantıları ve baskı düzeni |
| `assets/js/smm-engine.js` | Salt okunur stok hareketleri, açılış katmanları, altı maliyet kombinasyonu ve kontroller |
| `assets/js/smm.js` | SMM hesap seçimi, mal eşleştirmesi, stok kartı, katman ayrıntıları ve fişe geçiş |
| `assets/js/income-statement.js` | Beş kademeli gelir tablosu, ana hesap toplamları, ekstre ve A4 baskı |
| `assets/js/balance-sheet.js` | Bilanço sınıf/grup/hesap görünümleri, ekstre ve A4 baskı |
| `assets/js/bulk-print.js` | Toplu rapor seçimi, rapor sırası, statik bilanço ve ortak A4 baskı |
| `assets/js/settings.js` | İşletme ünvanı, tam JSON yedek/geri yükleme, kalıcı ana plan, sıralama ve toplu silme |
| `assets/js/data-transfer.js` | Fiş/hesap planı TSV aktarımı ve fiş temizleme |
| `assets/js/templates.js` | Fiş dengeleme, işlem şablonları ve stok maliyet hesabı |
| `assets/js/voucher-list.js` | Kayıtlı fiş listesi, sıralama ve fişe gitme |
| `assets/js/example-account-plan.js` | Sabit 286 alt hesap şablonu, çakışma kontrolü ve koruyarak yükleme |
| `assets/js/accounts-ui.js` | Hesap planı penceresi, arama, ekleme/güncelleme/silme ve yapıştırma |
| `assets/js/navigation.js` | Klavye, odak, sayfadan ayrılma ve açılır bölümler |
| `assets/js/bootstrap.js` | Ana ekran olaylarının bağlanması ve başlangıç |
| `assets/js/compatibility.js` | Eski alt hesap anahtarları, temizleme ve sekmeler arası bildirimler |

Dosya sırası `index.html` ve `scripts/source-manifest.json` içinde tutulur.
Tek dosya üretimi orijinal iki script grubunun sınırlarını korur.

## Arayüz düzenlemeden önce

1. İlgili ekranın kullandığı ID, `data-*`, sınıf ve sütun indekslerini bulun. Özellikle `children[n]`, `nth-child`, `closest('fieldset')` ve `legend` metnine dayanan seçimleri birlikte değerlendirin.
2. Görsel düzenlemeyi küçük bir bölümle sınırlayın. Muhasebe davranışını aynı değişiklikte yeniden tasarlamayın.
3. `npm run verify` çalıştırın; değişen ekranı tarayıcıda kontrol edin.
4. Fiş girişini etkileyen değişiklikte Enter/Tab, ok tuşları, Ctrl/⌘+S ve Ctrl/⌘+Enter akışlarını kontrol edin.
5. Veri biçimi veya saklama anahtarı değişecekse önce örnek verili geçiş ve geri dönüş senaryosu hazırlayın.

Sütunların anlamını açık `data-field` işaretlerine bağlamak, ekran seçimlerini sabit ID'lere geçirmek ve hesaplamaları DOM'dan bağımsızlaştırmak sonraki aşamalarda küçük adımlarla yapılabilir.
Bu hazırlıkta mevcut hesaplama koduna ve DOM sözleşmelerine dokunulmadı.

## Veri sözleşmeleri

| Anahtar | İçerik |
| --- | --- |
| `bmuhasebe_v2_vouchers_only` | `{ vouchers: [...] }` |
| `bmuhasebe_v2_subaccounts` | `[{ code, name }, ...]` |
| `bmuhasebe_user_info` | Eski `{ code, name }` bilgisi; artık kullanılmaz, var olan değer korunur |
| `last_backup_at` | Son manuel fiş yedeği zamanı |

Fişlerde tarih, numara, açıklama, oluşturulma zamanı ve satırlar korunur. Satırlarda hesap, borç, alacak, miktar ve açıklama bulunur.
Ana/alt hesaplar arasında hareket açma kısıtları, para yuvarlama eşikleri ve fiş tarih/numara kimliği korunmuştur.

TSV'de tanımsız alt hesaplar varsa mevcut program onay sonrasında fişleri temizleyip alt hesapları yeniden oluşturabilir.
Bu davranış değiştirilmedi; gelecekte aktarımın tümü doğrulandıktan sonra tek işlemde uygulanması ayrı bir iyileştirme olarak ele alınmalı.
Fiş TSV yedeği bütün uygulama durumunun tam yedeği değildir. Tüm hesap planını ve meta verileri kapsayan sürümlü JSON yedeği henüz eklenmedi.

## Doğrulama kaydı

`npm run verify` içinde 330 test bulunur. İlk 30 kontrol orijinal, bölünmüş ve yeniden üretilmiş tek HTML sürümlerini karşılaştırır. Ayrıca 44 KDV, 20 yevmiye/fişe geçiş, 14 Büyük Defter, 18 Toplu Yazdır, 16 fiş silme, 8 girişsiz yedek, 18 Bilanço 14 Gelir Tablosu 62 SMM ve 26 SMM şablon kontrolü vardır. Ayrıca 12 sabit örnek hesap planı, 20 Hesap Ekstresi, 2 mizan–ekstre geçişi ve 26 Ayarlar kontrolü bulunur.

- Türkçe/ABD tutar girişi ve tarih dönüşümü.
- Hesap ailesi toplamları, bakiye, ana/alt hesap hareket kısıtları.
- FIFO, LIFO ve ağırlıklı ortalama maliyet.
- Yansıtma satırları ve tekrar yansıtmayı önleme.
- Dengesiz/çift taraflı fiş reddi, tarih değiştirerek güncelleme ve kayıt kimliği.
- Var olan fiş/alt hesapların yüklenmesi, eski oluşturulma zamanlarının tamamlanması.
- Alt hesaplı TSV fiş dışa/içe aktarımında veri eşdeğerliği.
- Ortak gelir çıktısının orijinalle aynı HTML çıktısı, bilanço kaynak tutarlarının eşdeğerliği ve açık tarih aralığı.

Bu testler Node.js içinde bellek içi saklama ve sınırlı DOM sınırları kullanır; ekran başlatma olaylarını çalıştırmaz.
Tarayıcı kontrolleri ayrıca yapılır. Örnek fişler, test kullanıcısı ve tutarlar yerel test verisidir.

13 Kasım 2026 tarayıcı kontrolü:

- Yerel sürümde giriş ve boş fiş ekranı açıldı.
- `100` borç / `500` alacak ile 1.000,00 tutarlı fiş girildi; Fişi Dengele ve Kaydet çalıştı.
- Kayıt tekrar yüklendi; pasif görünüm ve Fişi Güncelle geçişi doğrulandı.
- Açıklama değiştirilip ⌘+S ile kaydedildi; listede tek güncellenmiş fiş görüldü.
- Mizan borç/alacak toplamları 1.000,00 olarak doğrulandı.
- Aynı yerel kayıt orijinal referans ve tek HTML çıktısında yüklendi.
- Yerel sürümün hesap planı penceresi ayrıca açılıp kapatıldı.

Kontrol kapsamı tüm şablon kombinasyonlarını, tüm yazıcıları veya bütün tarayıcıları kapsamaz.

## Geri dönüş ve karşılaştırma

Referans sürüm `baseline/original-4d58d74` etiketinde ve `main` geçmişinde korunur.
`npm run dev:compare` ile orijinali mevcut çalışma ağacını değiştirmeden açabilirsiniz.
Yerel çalışma ağacındaki düzenlemeleri korumak için geri dönüş gerektiğinde etiketten dosyayı ayrı bir konuma çıkartmayı veya ayrı bir Git dalı kullanmayı tercih edin.

`npm run verify:baseline` sadece ilk ayrıştırmanın bayt düzeyinde eşdeğerliğini ölçer. Bilinçli arayüz değişikliklerinde geçmemesi beklenir.
