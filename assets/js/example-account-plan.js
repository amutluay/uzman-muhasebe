// Kullanıcının sağladığı Hesap Planı 1.csv: 286 örnek alt hesap.
// Ana hesaplar mevcut plandan alınır; bu sabit liste kullanıcı değişikliklerinden etkilenmez.
const EXAMPLE_ACCOUNT_PLAN=Object.freeze([
  {
    "code": "100.01",
    "name": "TL Kasası"
  },
  {
    "code": "100.02",
    "name": "USD Kasası"
  },
  {
    "code": "100.03",
    "name": "EUR Kasası"
  },
  {
    "code": "101.01",
    "name": "Portföydeki Çekler"
  },
  {
    "code": "101.02",
    "name": "Tahsile Verilen Çekler"
  },
  {
    "code": "101.03",
    "name": "Teminata Verilen Çekler"
  },
  {
    "code": "102.01",
    "name": "İş Bankası TL Hesabı"
  },
  {
    "code": "102.02",
    "name": "İş Bankası USD Hesabı"
  },
  {
    "code": "102.03",
    "name": "İş Bankası EUR Hesabı"
  },
  {
    "code": "102.11",
    "name": "Vakıfbank TL Hesabı"
  },
  {
    "code": "102.12",
    "name": "Vakıfbank USD Hesabı"
  },
  {
    "code": "102.13",
    "name": "Vakıfbank EUR Hesabı"
  },
  {
    "code": "103.01",
    "name": "Verilen Vadesiz Çekler"
  },
  {
    "code": "108.01",
    "name": "Kredi Kartlarından Alacaklar"
  },
  {
    "code": "108.02",
    "name": "Yoldaki Paralar"
  },
  {
    "code": "110.01",
    "name": "ABC AŞ Hisse Senetleri"
  },
  {
    "code": "110.02",
    "name": "XYZ AŞ Hisse Senetleri"
  },
  {
    "code": "118.01",
    "name": "Yatırım Fonları"
  },
  {
    "code": "120.01",
    "name": "ALC1 Ticaret"
  },
  {
    "code": "120.02",
    "name": "ALC2 Ticaret"
  },
  {
    "code": "120.51",
    "name": "ALC3 Yurtdışı Alıcı"
  },
  {
    "code": "120.52",
    "name": "ALC4 Yurtdışı Alıcı"
  },
  {
    "code": "120.99",
    "name": "Diğer Ticari Alıcılar"
  },
  {
    "code": "121.01",
    "name": "Portföydeki Senetler"
  },
  {
    "code": "121.02",
    "name": "Tahsile Verilen Senetler"
  },
  {
    "code": "121.03",
    "name": "Teminata Verilen Senetler"
  },
  {
    "code": "121.04",
    "name": "İleri Tarihli Alınan Çekler"
  },
  {
    "code": "126.01",
    "name": "Kira Depozitoları"
  },
  {
    "code": "126.02",
    "name": "Belediyelere Verilen Depozitolar"
  },
  {
    "code": "126.03",
    "name": "Satıcılara Verilen Depozitolar"
  },
  {
    "code": "126.09",
    "name": "Diğer Kişi ve Kurumlara Verilen Depozitolar"
  },
  {
    "code": "128.01",
    "name": "Tahsili Geciken Şüpheli Alacaklar"
  },
  {
    "code": "128.02",
    "name": "Dava ve İcra Safhasındaki Alacaklar"
  },
  {
    "code": "128.03",
    "name": "Protesto Edilmiş Şüpheli Alacak Senetleri"
  },
  {
    "code": "128.04",
    "name": "Karşılıksız Çeklerden Şüpheli Alacaklar"
  },
  {
    "code": "129.01",
    "name": "Tahsili Geciken Şüpheli Alacaklar Karşılığı"
  },
  {
    "code": "129.02",
    "name": "Dava ve İcra Safhasındaki Alacaklar Karşılığı"
  },
  {
    "code": "129.03",
    "name": "Protestolu Şüpheli Senetler Karşılığı"
  },
  {
    "code": "129.04",
    "name": "Karşılıksız Çeklerden Şüpheli Alacaklar Karşılığı"
  },
  {
    "code": "131.01",
    "name": "Şirket Ortağı A"
  },
  {
    "code": "131.02",
    "name": "Şirket Ortağı B"
  },
  {
    "code": "135.01",
    "name": "Yönetim Bölümü Personelinden Alacaklar"
  },
  {
    "code": "135.02",
    "name": "Pazarlama Bölümü Personelinden Alacaklar"
  },
  {
    "code": "153.01",
    "name": "TM1 Ticari Malı"
  },
  {
    "code": "153.02",
    "name": "TM2 Ticari Malı"
  },
  {
    "code": "158.01",
    "name": "TM1 Stok Değer Düşüklüğü Karşılığı"
  },
  {
    "code": "158.02",
    "name": "TM2 Stok Değer Düşüklüğü Karşılığı"
  },
  {
    "code": "159.01",
    "name": "TM1 Verilen Sipariş Avansları"
  },
  {
    "code": "159.02",
    "name": "TM2 Verilen Sipariş Avansları"
  },
  {
    "code": "180.01",
    "name": "Peşin Ödenen Kira Giderleri"
  },
  {
    "code": "180.02",
    "name": "Peşin Ödenen Sigorta Giderleri"
  },
  {
    "code": "180.03",
    "name": "Peşin Ödenen Motorlu Taşıtlar Vergisi"
  },
  {
    "code": "181.01",
    "name": "Faiz Geliri Tahakkukları"
  },
  {
    "code": "181.02",
    "name": "Kira Geliri Tahakkukları"
  },
  {
    "code": "191.01",
    "name": "%1 İndirilecek KDV"
  },
  {
    "code": "191.10",
    "name": "%10 İndirilecek KDV"
  },
  {
    "code": "191.20",
    "name": "%20 İndirilecek KDV"
  },
  {
    "code": "191.90",
    "name": "Sorumlu Sıfatıyla İndirilecek KDV"
  },
  {
    "code": "193.01",
    "name": "Ödenen Geçici Vergiler"
  },
  {
    "code": "193.02",
    "name": "Kesinti Yoluyla Ödenen Vergiler"
  },
  {
    "code": "195.01",
    "name": "Mal Alımı İçin Verilen İş Avansları"
  },
  {
    "code": "195.02",
    "name": "Seyahat İçin Verilen İş Avansları"
  },
  {
    "code": "196.01",
    "name": "Yönetim Bölümü Personel Avansları"
  },
  {
    "code": "196.02",
    "name": "Pazarlama Bölümü Personel Avansları"
  },
  {
    "code": "197.01",
    "name": "Kasa Sayım Noksanları"
  },
  {
    "code": "197.02",
    "name": "Stok Sayım Noksanları"
  },
  {
    "code": "220.01",
    "name": "ALC1 Ticaret"
  },
  {
    "code": "220.02",
    "name": "ALC2 Ticaret"
  },
  {
    "code": "220.51",
    "name": "ALC3 Yurtdışı Alıcı"
  },
  {
    "code": "220.52",
    "name": "ALC4 Yurtdışı Alıcı"
  },
  {
    "code": "221.01",
    "name": "Portföydeki Senetler"
  },
  {
    "code": "221.04",
    "name": "İleri Tarihli Alınan Çekler"
  },
  {
    "code": "226.01",
    "name": "Kira Depozitoları"
  },
  {
    "code": "226.02",
    "name": "Belediyelere Verilen Depozitolar"
  },
  {
    "code": "226.03",
    "name": "Satıcılara Verilen Depozitolar"
  },
  {
    "code": "226.09",
    "name": "Diğer Kişi ve Kurumlara Verilen Depozitolar"
  },
  {
    "code": "250.01",
    "name": "Arsalar"
  },
  {
    "code": "250.02",
    "name": "Araziler"
  },
  {
    "code": "252.01",
    "name": "İşyeri Binaları"
  },
  {
    "code": "253.01",
    "name": "Makine ve Cihazlar"
  },
  {
    "code": "254.01",
    "name": "Kamyonet"
  },
  {
    "code": "254.02",
    "name": "Otomobil"
  },
  {
    "code": "254.03",
    "name": "Otobüs"
  },
  {
    "code": "255.01",
    "name": "Bilgisayarlar"
  },
  {
    "code": "255.02",
    "name": "Ofis Masa, Dolap ve Koltukları"
  },
  {
    "code": "255.03",
    "name": "Klimalar"
  },
  {
    "code": "255.04",
    "name": "Yazıcılar ve Fotokopi Makineleri"
  },
  {
    "code": "255.05",
    "name": "Raf ve Depolama Sistemleri"
  },
  {
    "code": "257.01",
    "name": "Taşıtlar Birikmiş Amortismanları"
  },
  {
    "code": "257.02",
    "name": "Demirbaşlar Birikmiş Amortismanları"
  },
  {
    "code": "257.03",
    "name": "Binalar Birikmiş Amortismanları"
  },
  {
    "code": "257.04",
    "name": "Makine ve Cihazların Birikmiş Amortismanları"
  },
  {
    "code": "260.01",
    "name": "Program Lisansları"
  },
  {
    "code": "260.02",
    "name": "Marka Hakları"
  },
  {
    "code": "264.01",
    "name": "Kiralanan İşyerlerine Yapılan Yatırımlar"
  },
  {
    "code": "268.01",
    "name": "Program Lisansları Birikmiş Amortismanları"
  },
  {
    "code": "268.02",
    "name": "Marka Hakları Birikmiş Amortismanları"
  },
  {
    "code": "268.03",
    "name": "Özel Maliyetler Birikmiş Amortismanları"
  },
  {
    "code": "280.01",
    "name": "Peşin Ödenen Kira Giderleri"
  },
  {
    "code": "280.02",
    "name": "Peşin Ödenen Sigorta Giderleri"
  },
  {
    "code": "300.01",
    "name": "İş Bankası TL Ticari Kredileri"
  },
  {
    "code": "300.02",
    "name": "Vakıfbank TL Ticari Kredileri"
  },
  {
    "code": "300.03",
    "name": "İş Bankası Kredili Mevduat Hesabı"
  },
  {
    "code": "300.04",
    "name": "Vakıfbank Kredili Mevduat Hesabı"
  },
  {
    "code": "303.01",
    "name": "İş Bankası Uzun Vadeli Kredilerinin Kısa Vadeli Taksitleri ve Faizleri"
  },
  {
    "code": "303.02",
    "name": "Vakıfbank Uzun Vadeli Kredilerinin Kısa Vadeli Taksitleri ve Faizleri"
  },
  {
    "code": "320.01",
    "name": "SAT1 Ticaret"
  },
  {
    "code": "320.02",
    "name": "SAT2 Ticaret"
  },
  {
    "code": "320.51",
    "name": "SAT3 Yurtdışı Satıcı"
  },
  {
    "code": "320.52",
    "name": "SAT4 Yurtdışı Satıcı"
  },
  {
    "code": "321.01",
    "name": "Keşide Edilen Senetler"
  },
  {
    "code": "321.02",
    "name": "İleri Tarihli Verilen Çekler"
  },
  {
    "code": "326.01",
    "name": "Alınan Depozitolar"
  },
  {
    "code": "326.02",
    "name": "Alınan Teminatlar"
  },
  {
    "code": "329.01",
    "name": "Kira Borçları"
  },
  {
    "code": "329.02",
    "name": "Tedaş"
  },
  {
    "code": "329.03",
    "name": "Mali Müşavir"
  },
  {
    "code": "329.04",
    "name": "Avukat"
  },
  {
    "code": "329.05",
    "name": "ABC Taşımacılık"
  },
  {
    "code": "329.06",
    "name": "Turkcell"
  },
  {
    "code": "329.07",
    "name": "ABC Sigorta"
  },
  {
    "code": "329.09",
    "name": "Opet"
  },
  {
    "code": "329.10",
    "name": "D1 Yemekçilik"
  },
  {
    "code": "329.11",
    "name": "D2 Mobilya"
  },
  {
    "code": "331.01",
    "name": "Şirket Ortağı A"
  },
  {
    "code": "331.02",
    "name": "Şirket Ortağı B"
  },
  {
    "code": "335.01",
    "name": "Yönetim Bölümü Personeli"
  },
  {
    "code": "335.02",
    "name": "Pazarlama Bölümü Personeli"
  },
  {
    "code": "340.01",
    "name": "TM1 Alınan Sipariş Avansları"
  },
  {
    "code": "340.02",
    "name": "TM2 Alınan Sipariş Avansları"
  },
  {
    "code": "360.01",
    "name": "Çalışanlardan Gelir Vergisi Kesintileri"
  },
  {
    "code": "360.02",
    "name": "Çalışanlardan Damga Vergisi Kesintileri"
  },
  {
    "code": "360.03",
    "name": "Serbest Meslek Ödemelerinden Gelir Vergisi Kesintileri"
  },
  {
    "code": "360.04",
    "name": "Gerçek Kişilere Yapılan Kira Ödemelerinden Gelir Vergisi Kesintileri"
  },
  {
    "code": "360.05",
    "name": "Ödenecek KDV"
  },
  {
    "code": "360.06",
    "name": "Ödenecek Kurumlar Vergisi"
  },
  {
    "code": "360.07",
    "name": "Ödenecek Geçici Vergi"
  },
  {
    "code": "360.08",
    "name": "Sorumlu Sıfatıyla Ödenecek KDV"
  },
  {
    "code": "360.09",
    "name": "Ödenecek Diğer Damga Vergileri"
  },
  {
    "code": "361.01",
    "name": "Ödenecek SGK İşçi ve İşveren Payları"
  },
  {
    "code": "361.02",
    "name": "Ödenecek İşsizlik Sigortası İşçi ve İşveren Payları"
  },
  {
    "code": "380.01",
    "name": "Peşin Tahsil Edilen Kira Gelirleri"
  },
  {
    "code": "381.01",
    "name": "Faiz Gideri Tahakkukları"
  },
  {
    "code": "381.02",
    "name": "Kira Gideri Tahakkukları"
  },
  {
    "code": "381.03",
    "name": "Elektrik Gideri Tahakkukları"
  },
  {
    "code": "391.01",
    "name": "%1 Hesaplanan KDV"
  },
  {
    "code": "391.10",
    "name": "%10 Hesaplanan KDV"
  },
  {
    "code": "391.20",
    "name": "%20 Hesaplanan KDV"
  },
  {
    "code": "397.01",
    "name": "Kasa Sayım Fazlaları"
  },
  {
    "code": "397.02",
    "name": "Stok Sayım Fazlaları"
  },
  {
    "code": "400.01",
    "name": "İş Bankası TL Ticari Kredileri"
  },
  {
    "code": "400.02",
    "name": "Vakıfbank TL Ticari Kredileri"
  },
  {
    "code": "420.01",
    "name": "SAT1 Ticaret"
  },
  {
    "code": "420.02",
    "name": "SAT2 Ticaret"
  },
  {
    "code": "420.51",
    "name": "SAT3 Yurtdışı Satıcı"
  },
  {
    "code": "420.52",
    "name": "SAT4 Yurtdışı Satıcı"
  },
  {
    "code": "421.01",
    "name": "Keşide Edilen Senetler"
  },
  {
    "code": "421.02",
    "name": "İleri Tarihli Verilen Çekler"
  },
  {
    "code": "426.01",
    "name": "Alınan Depozitolar"
  },
  {
    "code": "426.02",
    "name": "Alınan Teminatlar"
  },
  {
    "code": "440.01",
    "name": "TM1 Alınan Sipariş Avansları"
  },
  {
    "code": "440.02",
    "name": "TM2 Alınan Sipariş Avansları"
  },
  {
    "code": "480.01",
    "name": "Peşin Tahsil Edilen Kira Gelirleri"
  },
  {
    "code": "500.01",
    "name": "Ortak A"
  },
  {
    "code": "500.02",
    "name": "Ortak B"
  },
  {
    "code": "501.01",
    "name": "Ortak A"
  },
  {
    "code": "501.02",
    "name": "Ortak B"
  },
  {
    "code": "600.01",
    "name": "TM1 Satışları"
  },
  {
    "code": "600.02",
    "name": "TM2 Satışları"
  },
  {
    "code": "601.01",
    "name": "TM1 İhracat Satışları"
  },
  {
    "code": "601.02",
    "name": "TM2 İhracat Satışları"
  },
  {
    "code": "601.51",
    "name": "TM1 İhracatına İlişkin Kur Farkı Gelirleri"
  },
  {
    "code": "601.52",
    "name": "TM2 İhracatına İlişkin Kur Farkı Gelirleri"
  },
  {
    "code": "602.01",
    "name": "Satış Tarihindeki Vade Farkı Gelirleri"
  },
  {
    "code": "602.02",
    "name": "Faaliyetle İlgili Teşvik ve Destekleme Gelirleri"
  },
  {
    "code": "610.01",
    "name": "TM1 Satışından İadeler"
  },
  {
    "code": "610.02",
    "name": "TM2 Satışından İadeler"
  },
  {
    "code": "611.01",
    "name": "TM1 Satış İskontoları"
  },
  {
    "code": "611.02",
    "name": "TM2 Satış İskontoları"
  },
  {
    "code": "612.01",
    "name": "TM1 Satışlarına İlişkin Diğer İndirimler"
  },
  {
    "code": "612.02",
    "name": "TM2 Satışlarına İlişkin Diğer İndirimler"
  },
  {
    "code": "621.01",
    "name": "TM1 Satış Maliyeti"
  },
  {
    "code": "621.02",
    "name": "TM2 Satış Maliyeti"
  },
  {
    "code": "631.99",
    "name": "Pazarlama Satış Giderleri Yansıtma"
  },
  {
    "code": "632.99",
    "name": "Genel Yönetim Giderleri Yansıtma"
  },
  {
    "code": "642.01",
    "name": "Mevduat Hesapları Faiz Gelirleri"
  },
  {
    "code": "642.02",
    "name": "Diğer Faiz Gelirleri"
  },
  {
    "code": "644.01",
    "name": "Konusu Kalmayan Şüpheli Alacak Karşılıkları"
  },
  {
    "code": "644.02",
    "name": "Konusu Kalmayan Stok Değer Düşüklüğü Karşılıkları"
  },
  {
    "code": "646.01",
    "name": "Yabancı Para Değerleme Kârları"
  },
  {
    "code": "646.02",
    "name": "Döviz Alım Satım Kârları"
  },
  {
    "code": "646.03",
    "name": "Tahsilat ve Ödemelerden Doğan Kur Farkı Kârları"
  },
  {
    "code": "649.01",
    "name": "Kira Gelirleri"
  },
  {
    "code": "654.01",
    "name": "Şüpheli Ticari Alacak Karşılık Giderleri"
  },
  {
    "code": "654.02",
    "name": "Stok Değer Düşüklüğü Karşılık Giderleri"
  },
  {
    "code": "656.01",
    "name": "Yabancı Para Değerleme Zararları"
  },
  {
    "code": "656.02",
    "name": "Döviz Alım Satım Zararları"
  },
  {
    "code": "656.03",
    "name": "Tahsilat ve Ödemelerden Doğan Kur Farkı Zararları"
  },
  {
    "code": "660.99",
    "name": "Finansman Giderleri Yansıtma"
  },
  {
    "code": "679.01",
    "name": "Duran Varlık Satış Kârları"
  },
  {
    "code": "689.01",
    "name": "Duran Varlık Satış Zararları"
  },
  {
    "code": "689.02",
    "name": "Vergi ve İdari Para Cezaları"
  },
  {
    "code": "689.03",
    "name": "Bağış ve Yardım Giderleri"
  },
  {
    "code": "760.01",
    "name": "Kırtasiye ve Malzeme Giderleri"
  },
  {
    "code": "760.02",
    "name": "Temizlik ve Sarf Malzemesi Giderleri"
  },
  {
    "code": "760.10",
    "name": "Brüt Ücret Giderleri"
  },
  {
    "code": "760.11",
    "name": "SGK İşveren Payı Giderleri"
  },
  {
    "code": "760.12",
    "name": "İşsizlik Sigortası İşveren Payı Giderleri"
  },
  {
    "code": "760.13",
    "name": "Personel Tazminat Giderleri"
  },
  {
    "code": "760.14",
    "name": "Personel Sosyal Yardım Giderleri"
  },
  {
    "code": "760.30",
    "name": "İletişim Giderleri"
  },
  {
    "code": "760.31",
    "name": "Elektrik Giderleri"
  },
  {
    "code": "760.32",
    "name": "Doğalgaz Giderleri"
  },
  {
    "code": "760.33",
    "name": "Su Giderleri"
  },
  {
    "code": "760.34",
    "name": "Taşımacılık ve Nakliye Giderleri"
  },
  {
    "code": "760.37",
    "name": "Sigorta Giderleri"
  },
  {
    "code": "760.38",
    "name": "Reklam ve Tanıtım Giderleri"
  },
  {
    "code": "760.39",
    "name": "Satış Komisyonu Giderleri"
  },
  {
    "code": "760.40",
    "name": "Kira Giderleri"
  },
  {
    "code": "760.41",
    "name": "Yemek Giderleri"
  },
  {
    "code": "760.42",
    "name": "Akaryakıt Giderleri"
  },
  {
    "code": "760.43",
    "name": "Bakım ve Onarım Giderleri"
  },
  {
    "code": "760.44",
    "name": "Seyahat ve Konaklama Giderleri"
  },
  {
    "code": "760.45",
    "name": "Otopark ve Otoyol Geçiş Giderleri"
  },
  {
    "code": "760.46",
    "name": "Yazılım ve Abonelik Giderleri"
  },
  {
    "code": "760.48",
    "name": "Temsil ve Ağırlama Giderleri"
  },
  {
    "code": "760.50",
    "name": "Vergi, Resim ve Harç Giderleri"
  },
  {
    "code": "760.51",
    "name": "Özel İletişim Vergisi Giderleri"
  },
  {
    "code": "760.60",
    "name": "Amortisman Giderleri"
  },
  {
    "code": "760.99",
    "name": "Diğer Pazarlama, Satış ve Dağıtım Giderleri"
  },
  {
    "code": "770.01",
    "name": "Kırtasiye ve Malzeme Giderleri"
  },
  {
    "code": "770.02",
    "name": "Temizlik ve Sarf Malzemesi Giderleri"
  },
  {
    "code": "770.10",
    "name": "Brüt Ücret Giderleri"
  },
  {
    "code": "770.11",
    "name": "SGK İşveren Payı Giderleri"
  },
  {
    "code": "770.12",
    "name": "İşsizlik Sigortası İşveren Payı Giderleri"
  },
  {
    "code": "770.13",
    "name": "Personel Tazminat Giderleri"
  },
  {
    "code": "770.14",
    "name": "Personel Sosyal Yardım Giderleri"
  },
  {
    "code": "770.30",
    "name": "İletişim Giderleri"
  },
  {
    "code": "770.31",
    "name": "Elektrik Giderleri"
  },
  {
    "code": "770.32",
    "name": "Doğalgaz Giderleri"
  },
  {
    "code": "770.33",
    "name": "Su Giderleri"
  },
  {
    "code": "770.34",
    "name": "Taşımacılık ve Nakliye Giderleri"
  },
  {
    "code": "770.35",
    "name": "Mali Müşavirlik Giderleri"
  },
  {
    "code": "770.36",
    "name": "Avukatlık, Hukuk ve Danışmanlık Giderleri"
  },
  {
    "code": "770.37",
    "name": "Sigorta Giderleri"
  },
  {
    "code": "770.40",
    "name": "Kira Giderleri"
  },
  {
    "code": "770.41",
    "name": "Yemek Giderleri"
  },
  {
    "code": "770.42",
    "name": "Akaryakıt Giderleri"
  },
  {
    "code": "770.43",
    "name": "Bakım ve Onarım Giderleri"
  },
  {
    "code": "770.44",
    "name": "Seyahat ve Konaklama Giderleri"
  },
  {
    "code": "770.45",
    "name": "Otopark ve Otoyol Geçiş Giderleri"
  },
  {
    "code": "770.46",
    "name": "Yazılım ve Abonelik Giderleri"
  },
  {
    "code": "770.47",
    "name": "Banka İşlem Masrafları (Finansman Dışı)"
  },
  {
    "code": "770.48",
    "name": "Temsil ve Ağırlama Giderleri"
  },
  {
    "code": "770.50",
    "name": "Vergi, Resim ve Harç Giderleri"
  },
  {
    "code": "770.51",
    "name": "Özel İletişim Vergisi Giderleri"
  },
  {
    "code": "770.60",
    "name": "Amortisman Giderleri"
  },
  {
    "code": "770.99",
    "name": "Diğer Genel Yönetim Giderleri"
  },
  {
    "code": "780.01",
    "name": "Faiz Giderleri"
  },
  {
    "code": "780.02",
    "name": "Kredi ve Teminat Mektubu Masrafları"
  },
  {
    "code": "780.03",
    "name": "Banka İşlem Masrafları (Finansmanla İlgili)"
  },
  {
    "code": "780.04",
    "name": "Kredilere İlişkin BSMV Giderleri"
  },
  {
    "code": "930.01",
    "name": "Sigorta Teminatları - ABC Sigorta"
  },
  {
    "code": "931.01",
    "name": "Sigorta Teminatları Karşılığı - ABC Sigorta"
  },
  {
    "code": "950.01",
    "name": "KKEG Özel İletişim Vergileri"
  },
  {
    "code": "950.02",
    "name": "KKEG İşletmeyle İlgili Olmayan ve Gider Yazılan Harcamalar"
  },
  {
    "code": "950.03",
    "name": "KKEG Niteliğindeki Bağış ve Yardımlar"
  },
  {
    "code": "950.04",
    "name": "KKEG Vergi ve İdari Para Cezaları"
  },
  {
    "code": "950.05",
    "name": "KKEG Binek Otomobil Gider Kısıtlamaları"
  },
  {
    "code": "950.06",
    "name": "KKEG Binek Otomobil Amortisman Kısıtlamaları"
  },
  {
    "code": "950.07",
    "name": "KKEG Finansman Gider Kısıtlamaları"
  },
  {
    "code": "950.08",
    "name": "KKEG İndirimi Kabul Edilmeyen Tazminatlar"
  },
  {
    "code": "950.09",
    "name": "KKEG Niteliğindeki İndirilemeyen KDV"
  },
  {
    "code": "950.10",
    "name": "KKEG Binek Otomobil İktisap Giderleri"
  },
  {
    "code": "950.99",
    "name": "Diğer Kanunen Kabul Edilmeyen Giderler"
  },
  {
    "code": "951.01",
    "name": "KKEG Özel İletişim Vergileri Karşılığı"
  },
  {
    "code": "951.02",
    "name": "KKEG İşletmeyle İlgili Olmayan ve Gider Yazılan Harcamalar Karşılığı"
  },
  {
    "code": "951.03",
    "name": "KKEG Niteliğindeki Bağış ve Yardımlar Karşılığı"
  },
  {
    "code": "951.04",
    "name": "KKEG Vergi ve İdari Para Cezaları Karşılığı"
  },
  {
    "code": "951.05",
    "name": "KKEG Binek Otomobil Gider Kısıtlamaları Karşılığı"
  },
  {
    "code": "951.06",
    "name": "KKEG Binek Otomobil Amortisman Kısıtlamaları Karşılığı"
  },
  {
    "code": "951.07",
    "name": "KKEG Finansman Gider Kısıtlamaları Karşılığı"
  },
  {
    "code": "951.08",
    "name": "KKEG İndirimi Kabul Edilmeyen Tazminatlar Karşılığı"
  },
  {
    "code": "951.09",
    "name": "KKEG Niteliğindeki İndirilemeyen KDV Karşılığı"
  },
  {
    "code": "951.10",
    "name": "KKEG Binek Otomobil İktisap Giderleri Karşılığı"
  },
  {
    "code": "951.99",
    "name": "Diğer Kanunen Kabul Edilmeyen Giderler Karşılığı"
  }
].map(account=>Object.freeze(account)));

// Tamamı doğrulanmadan saklama veya bellek değişmez.
function prepareExampleAccountPlan({accounts=ACCOUNTS,subaccounts=SUBACCOUNTS,vouchers=DB.vouchers,draftCodes=[]}={}){
  const known=new Set([...accounts,...subaccounts].map(account=>account.code));
  const additions=EXAMPLE_ACCOUNT_PLAN.filter(account=>!known.has(account.code)).map(account=>({...account}));
  const parents=[...new Set(additions.map(account=>account.code.slice(0,3)))];
  const mains=new Set(accounts.map(account=>account.code));
  const missing=parents.filter(code=>!mains.has(code));
  if(missing.length)throw new Error(`Örnek alt hesaplar için gerekli ana hesaplar bulunamadı: ${missing.join(', ')}.`);
  const posted=new Set();
  for(const voucher of vouchers)for(const line of voucher.lines || []){
    if(toNum(line.debit)>0 || toNum(line.credit)>0)posted.add(String(line.account));
  }
  const blocked=parents.filter(code=>posted.has(code));
  if(blocked.length)throw new Error(`Şu ana hesaplarda doğrudan fiş kaydı var: ${blocked.join(', ')}. Bu hesaplara alt hesap eklenemediği için örnek plan yüklenmedi. Mevcut hesaplar ve fişler korundu.`);
  const draft=new Set(draftCodes),draftBlocked=parents.filter(code=>draft.has(code));
  if(draftBlocked.length)throw new Error(`Fiş girişinde şu ana hesaplar seçili: ${draftBlocked.join(', ')}. Önce fiş taslağını tamamlayın veya bu hesap seçimlerini kaldırın. Örnek plan yüklenmedi.`);
  return {additions,existing:EXAMPLE_ACCOUNT_PLAN.length-additions.length};
}
function loadExampleAccountPlan(){
  let result;
  try {
    const draftCodes=READONLY_MODE?[]:Array.from(document.querySelectorAll('#voucherTable tbody input.account-input'))
      .map(input=>getAccountCodeFromInput(input)).filter(Boolean);
    result=prepareExampleAccountPlan({draftCodes});
    if(result.additions.length){
      const next=[...SUBACCOUNTS,...result.additions];
      // Tek anahtara yazma başarısızsa mevcut plan ve fiş taslağı olduğu gibi kalır.
      localStorage.setItem(SUBACC_KEY,JSON.stringify(next));
      SUBACCOUNTS.splice(0,SUBACCOUNTS.length,...next);
    }
  } catch(error){setCoaMsg('Örnek hesap planı yüklenemedi: '+error.message,'error');return false;}
  if(!result.additions.length){setCoaMsg('Örnek hesap planındaki tüm alt hesaplar zaten tanımlı.','info');return true;}
  // Yalnız seçenekleri yenile; fişteki tamamlanmamış hesap aramasını dahi değiştirme.
  refreshAccountOptionsCache();populateCoaUpdateSelect();populateCoaParentSelect(CURRENT_COA_SELECTED_CODE);
  renderCoaList();renderMizan();
  if(typeof scheduleSMMRefresh==='function')scheduleSMMRefresh();
  const existing=result.existing?` ${result.existing} mevcut alt hesabın adı ve kodu korundu.`:'';
  setCoaMsg(`${result.additions.length} örnek alt hesap eklendi.${existing}`,'success');
  return true;
}
