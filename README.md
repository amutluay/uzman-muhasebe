# Uzman Muhasebe

Genel muhasebe kayıtları, mali tablolar ve SMM stok kartı için tarayıcıda çalışan muhasebe programı.

[Programı aç](https://amutluay.github.io/uzman-muhasebe/) · [GitHub deposu](https://github.com/amutluay/uzman-muhasebe)

Program kullanıcı girişi istemeden doğrudan yeni fiş ekranıyla açılır. Tarih, fiş numarası ve iki boş satır hazırdır; yedek hatırlatıcısı açılışta otomatik başlar.

Üstteki Fiş Girişi, Hesap Planı, Mizan, Yevmiye Defteri, Büyük Defter, Hesap Ekstresi, SMM, Gelir Tablosu, Bilanço, Hatalar ve Uyarılar, Toplu Yazdır ve Ayarlar sekmeleri ilgili çalışma alanını açar. Sekme değiştirirken fiş taslağı ve filtreler korunur. Sekmeler arasında sağ/sol ok, Home ve End tuşlarıyla da gezilebilir.

Fiş Girişi ekranında ayrı bir fiş yazdırma menüsü bulunmaz.

Hesap Planı’ndaki **Örnek Hesap Planı Yükle** düğmesi, programda sabit tutulan 286 örnek alt hesabı ekler. Dosya seçmek veya internete bağlanmak gerekmez. Mevcut kodlar/adlar ve fişler korunur; tekrar yükleme hesapları çoğaltmaz. Gerekli bir ana hesap eksikse, o ana hesapta doğrudan kayıt varsa veya fiş girişinde seçiliyse hiçbir hesap eklenmeden açıklama gösterilir. Açılışta otomatik yüklenmez.

Yevmiye Defteri kayıtlı fişleri tarih ve fiş numarasına göre listeler. Kayda çift tıklayarak veya Enter ile fişi salt okunur açabilirsiniz. Yazdır1 ve Yazdır2, A4 üzerinde tek ve çift sütun düzenlerini hazırlar.

Büyük Defter hareket gören her hesap için borç/alacak hareketlerini, toplamları ve bakiyeyi T hesabı kartında gösterir. Alt hesaplar ayrı kartlardadır. M ile başlayan fiş numarasına tıklayarak kaydı açabilir, Yazdır ile A4 çift sütun çıktısı alabilirsiniz.

Hesap Ekstresi sekmesinde hareket gören hesap seçilir; tarih sıralı hareketler, borç/alacak, işleyen bakiye, taraf ve toplamlar gösterilir. Ana hesaplarda alt hesap hareketleri de kapsanır. Tarihler boşken tüm kayıtlar kullanılır. Mizan, Bilanço ve Gelir Tablosu hesaplarına çift tıklamak veya Enter ile açmak bu sekmeye geçer; yeni pencere açılmaz. Mizan tarih aralığı ekstreye taşınır; Bilanço ve Gelir Tablosu tüm kayıtları açar. Ekstre satırına çift tıklamak veya Enter ile açmak ilgili fişin ön izlemesine gider; kaydedilmemiş taslak varsa önce onay istenir. Yazdır, seçili hesabın ve tarih aralığının A4 çıktısını hazırlar. Miktar (Ayrıntı) Göster kutucuğu, her satırın Miktar ve işleyen Miktar Bakiye sütunlarını açar; başlangıçta gizlidir. Miktar Bakiye hesabın normal borç/alacak yönüne göre hesaplanır. Alt hesaplar ana hesap ekstresinde birlikte izlenir; toplam satırı hareket miktarlarının toplamını ve son miktar bakiyesini gösterir. Yazdırma da kutucuğun seçimini kullanır.

Gelir Tablosu sekmesi, tüm kayıtlı 6xx hareketlerini ana hesaplarda toplayarak başlangıçta Hesap ve TL Tutar sütunlarını gösterir. Borç/Alacak Detay Göster kutucuğu Borç ve Alacak sütunlarını açar; yazdırma seçilen görünümü kullanır. Referanstaki beş kademeli kâr/zarar düzeni kullanılır. Hesap satırında çift tıklama/Enter ekstreyi açar; Yazdır A4 çıktı hazırlar. 7xx hesapları otomatik aktarılmaz.

Bilanço sekmesinde Hesap Sınıfları, Sınıflar ve Hesaplar veya Sınıflar, Gruplar ve Hesaplar görünümü seçilebilir. Seçili kutuyu kaldırmak düz hesap görünümüne döndürür. Hesap satırında çift tıklama/Enter ekstreyi açar; Yazdır seçilen görünümü A4 olarak hazırlar. Hesaplanan dönem sonucu bu sekmede özkaynaklara eklenir; fiş oluşturulmaz.

## Ayarlar

Ayarlar sekmesinde işletme ünvanını kaydedebilir, fişleri tarih ve aynı tarihte eski fiş numarasına göre sıralayıp 1’den başlayarak yeniden numaralandırabilirsiniz. Ünvan üst alanda ve baskı sayfalarının üst bilgisinde gösterilir; boşken muhasebe.info kullanılır.

Yedek İndir; fişleri, ana/alt hesap planının tamamını (hareketsiz alt hesaplar dahil) ve ünvanı tek JSON dosyasında saklar. Yedekten Geri Yükle önce dosyayı doğrular, ardından mevcut verilerin değiştirileceği onayını ister. Hatalı dosya yüklenmez; saklama hatasında tamamlanan yazmalar geri alınır. Bu tam yedek Uzman Muhasebe biçimindedir. Eski fiş yedekleri (TSV) alanında önceki Fişleri Yedekle/Yedekten Geri Yükle işlevleri korunur.

Tüm Fişleri Sil, onaydan sonra yalnız fişleri kaldırır; hesap planı ve ünvan korunur, yeni fiş numarası 1 olur. Sıralama, silme ve tam geri yükleme sırasında kaydedilmemiş fiş değişikliklerinin kaldırılacağı onayda belirtilir. Kayıt yokken sıralama/silme düğmeleri pasiftir.

## SMM stok kartı

SMM sekmesinde giriş/çıkış hesaplarını ve kayıt yönlerini, tarihleri, envanter ve değerleme yöntemlerini seçip Stok Kartını Oluştur'a basın. İlk seçili giriş hesabının adı kart adına otomatik yazılır; elle değiştirilen ad korunur. Listelerde yalnız miktarlı kaydı olan hesaplar görünür; seçimden önce Miktar ve Tutar (TL) toplamları gösterilir. Toplamlar tarih aralığı ve kayıt yönüne göre yenilenir; miktarsız tutar kayıtları da tutar toplamına dahildir. Tarih dışında miktarlı kaydı olan hesaplar açılış stoku için seçilebilir kalır. Birden fazla hesap işaretlenebilir; hesaplar tam kodlarıyla alınır. Yardımcı kodları farklı mallar varsayılan olarak birleştirilmez. Giriş ve çıkış hesapları aynı yardımcı kodla eşleştirilir; satış niteliği hesap kodundan otomatik belirlenir.

Stok kartı yalnız seçili hesapların seçilen Borç/Alacak yönünü izler. Örneğin giriş 153.01/Borç ve çıkış 600.01/Alacak ise, SMM muhasebe fişindeki 153.01/Alacak satırı kartı yeniden etkilemez.

SMM, Aralıklı Envanter ve AOM (Ağırlıklı Ortalama Maliyet) seçili açılır. Sürekli/aralıklı envanter ile FIFO, LIFO ve AOM birlikte altı kombinasyon sunar. LIFO eğitim ve karşılaştırma amaçlıdır. Dönem başı stok başlangıç tarihi öncesindeki fişlerden otomatik hesaplanır. Aralıklı yöntemde dönem sonu değeri kaydi stok miktarına dayanan tahmindir.

Fiş numarası bağlantısı ilgili kaydı ön izlemede açar. Satır altından maliyet katmanları incelenir. Satış tutarı maliyet hesabına katılmaz. Miktar hataları, negatif stok, belirsiz iade/iskonto/düzeltmeler ve olası mükerrer hareketler gösterilir. Kesin maliyet üretilemeyen durumda SMM kesinleştirilmez. Hareket Kontrolleri seçimleri yalnız bu hesaplamayı etkiler; fişler değiştirilmez.

SMM seçimleri sayfa oturumunda tutulur; mevcut fiş yedeğine eklenmez. Modül muhasebe fişi oluşturmaz veya kaydetmez.

Fiş Girişi'ndeki Satılan Mal Maliyeti şablonu kompakt bir ön izleme açar. SMM sayfasındaki envanter/değerleme ve tarih seçimlerini kullanır; varsayılanı Aralıklı Envanter/AOM'dur. Miktarlı 153 stok hesabı, aynı yardımcı kodlu 600/601/602 satış hesabı ve mevcut 621 maliyet hesabı seçilir. 153 ve 600/601/602 ana hesaplarıyla çalışılıyorsa maliyet için 62 ile başlayan kayıt yapılabilir ana hesaplar (620–623) seçilebilir; borç seçilen hesaba yazılır. Alt hesaplarında hareket bulunan ana hesaplar kullanılamaz. Hesap seçenekleri miktar ve tutarı gösterir. Fişe Aktar, aynı SMM hesaplama motorunun sonucunu iki dengeli satır olarak forma getirir; kaydetmez. İptal/Escape mevcut taslağı korur.

## Başlatma

Toplu Yazdır, seçilen Yevmiye Defteri, Büyük Defter, Mizan, Gelir Tablosu ve Bilanço raporlarını bu sırayla tek A4 dikey baskıya hazırlar. Yevmiye Yazdır2 düzenini ve görünüm seçeneklerini kullanır. Gelir Tablosu ve Bilanço sığarsa aynı sayfaya yerleşir. Tüm kayıtlı fişler kullanılır; diğer sekmelerin tarih filtreleri uygulanmaz.

Node.js 22 veya üzeri yeterlidir. Harici paket kurulumu gerekmez.

```sh
npm run dev
```

Program: <http://127.0.0.1:4173/>. Sunucuyu durdurmak için terminalde `Ctrl+C` kullanın.
Başka bir port gerekiyorsa `PORT=4174 npm run dev` çalıştırın.

## Kontroller ve tek HTML çıktısı

```sh
npm run verify
```

Bu komut JavaScript sözdizimini ve yükleme sırasını kontrol eder, 330 davranış/rapor testini çalıştırır ve `dist/index.html` oluşturur.

Tek başına test: `npm test`. Tek dosya üretimi: `npm run build`.
Üretilen dosya stil ve uygulama kodlarını içinde taşır; yanında `assets` klasörü gerektirmez.
Yerel sunucuda <http://127.0.0.1:4173/single-file/index.html> adresinden de kontrol edilebilir.

## Orijinal sürüm

- Kaynak repo: <https://github.com/Hamuray/GMUH-Program-Alt-Hesapli>
- Referans commit: `4d58d745718436edd1a36b17993fe64e27ec6f96`
- Yerel koruma etiketi: `baseline/original-4d58d74`
- Geliştirme dalı: `refactor/safe-development-foundation`

`npm run dev:compare`, mevcut sürümün yanında orijinal sürümü <http://127.0.0.1:4173/reference/index.html> adresinde sunar.
İki adres aynı tarayıcı veri alanını kullanır; karşılaştırmayı örnek verilerle yapın.

`npm run verify:baseline`, bu ilk dosya ayırma işleminden sonra tek HTML çıktısının orijinal dosyayla **bayt düzeyinde aynı** olduğunu doğrular.
Gelecekte bilinçli arayüz değişiklikleri yapılınca bu kontrolün farklılık bildirmesi normaldir. Günlük testlerin ve CI'ın parçası değildir.

## Dosyalar

- `index.html`: mevcut ekran iskeleti ve sıralı script bağlantıları.
- `assets/css/app.css`: mevcut ana ekran stilleri.
- `assets/js/`: form durumu/yedek hatırlatma, hesaplar, fişler, mizan, ortak ekstre/yazdırma yardımcıları, veri aktarımı, şablonlar ve ekran olayları.
- `scripts/`: yerel sunucu, sözdizimi kontrolü ve tek dosya üretimi.
- `tests/`: gerçek kullanıcı verisi kullanmayan muhasebe ve rapor karşılaştırma testleri.
- `docs/DEVELOPMENT.md`: geliştirme kuralları, kapsam ve doğrulama kaydı.

## Veri ve yayın

Mevcut `localStorage` anahtarları, kayıt biçimleri ve TSV biçimi korunmuştur. Raporlar sekmesi ve bu sekmeye özel eski raporlar kaldırılmıştır. Diğer sekmelerin ekstreleri, hesaplamaları ve yazdırma çıktıları çalışmaya devam eder.
Canlı GitHub Pages adresinin kayıtları yerel adreste otomatik görünmez. Yerelde çalışırken fiş TSV'si ve hesap planı aktarımını kullanabilirsiniz; gerçek kayıtlarınızı taşımadan önce örnek verilerle kontrol edin.
Eski TSV fiş yedeği, hareket görmeyen alt hesapların tamamını kapsamaz; tam koruma için Ayarlar’daki JSON Yedek İndir seçeneğini kullanın.

GitHub Pages yayını `.github/workflows/pages.yml` ile yapılır. `main` dalına gönderim yapıldığında kontroller çalışır ve üretilen `dist/index.html` yayınlanır. Uygulama tek HTML dosyası olarak servis edilir; yanında varlık klasörü gerekmez.

Kaynak dosyalar depoda tutulur; `dist/`, `.local/`, kişisel yedekler ve gerçek muhasebe verileri yayın paketine eklenmez. Yayın paketi yalnız program kodunu içerir.
