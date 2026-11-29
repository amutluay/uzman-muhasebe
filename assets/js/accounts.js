  let ACCOUNTS = [
    {code:'100', name:'KASA', side:'B'},
    {code:'101', name:'ALINAN ÇEKLER', side:'B'},
    {code:'102', name:'BANKALAR', side:'B'},
    {code:'103', name:'VERİLEN ÇEKLER VE ÖDEME EMİRLERİ (-)', side:'A'},
    {code:'108', name:'DİĞER HAZIR DEĞERLER', side:'B'},
    {code:'110', name:'HİSSE SENETLERİ', side:'B'},
    {code:'111', name:'ÖZEL KESİM,TAHVİL SENET VE BONOLARI', side:'B'},
    {code:'112', name:'KAMU KESİMİ,TAHVİL SENET VE BONOLARI', side:'B'},
    {code:'118', name:'DİĞER MENKUL KIYMETLER', side:'B'},
    {code:'119', name:'MENKUL KIYMETLER DEĞER DÜŞÜKLÜĞÜ KAR.(-)', side:'A'},
    {code:'120', name:'ALICILAR', side:'B'},
    {code:'121', name:'ALACAK SENETLERİ', side:'B'},
    {code:'122', name:'ALACAK SENETLERİ REESKONTU (-)', side:'A'},
    {code:'126', name:'VERİLEN DEPOZİTO VE TEMİNATLAR', side:'B'},
    {code:'127', name:'DİĞER TİCARİ ALACAKLAR', side:'B'},
    {code:'128', name:'ŞÜPHELİ TİCARİ ALACAKLAR', side:'B'},
    {code:'129', name:'ŞÜPHELİ TİCARİ ALACAKLAR KARŞILIĞI (-)', side:'A'},
    {code:'131', name:'ORTAKLARDAN ALACAKLAR', side:'B'},
    {code:'132', name:'İŞTİRAKLERDEN ALACAKLAR', side:'B'},
    {code:'133', name:'BAĞLI ORTAKLIKLARDAN ALACAKLAR', side:'B'},
    {code:'135', name:'PERSONELDEN ALACAKLAR', side:'B'},
    {code:'136', name:'DİĞER ÇEŞİTLİ ALACAKLAR', side:'B'},
    {code:'137', name:'DİĞER ALACAK SENETLERİ REESKONTU (-)', side:'A'},
    {code:'138', name:'ŞÜPHELİ DİĞER ALACAKLAR', side:'B'},
    {code:'139', name:'ŞÜPHELİ DİĞER ALACAKLAR KARŞILIĞI (-)', side:'A'},
    {code:'150', name:'İLK MADDE VE MALZEME', side:'B'},
    {code:'151', name:'YARI MAMULLER-ÜRETİM', side:'B'},
    {code:'152', name:'MAMULLER', side:'B'},
    {code:'153', name:'TİCARİ MALLAR', side:'B'},
    {code:'157', name:'DİĞER STOKLAR', side:'B'},
    {code:'158', name:'STOK DEĞER DÜŞÜKLÜĞÜ KARŞILIĞI (-)', side:'A'},
    {code:'159', name:'VERİLEN SİPARİŞ AVANSLARI', side:'B'},
    {code:'170', name:'YILLARA YAYGIN İNŞAAT VE ONARIM MALİYET.', side:'B'},
    {code:'179', name:'TAŞERONLARA VERİLEN AVANSLAR', side:'B'},
    {code:'180', name:'GELECEK AYLARA AİT GİDERLER', side:'B'},
    {code:'181', name:'GELİR TAHAKKUKLARI', side:'B'},
    {code:'190', name:'DEVREDEN KDV', side:'B'},
    {code:'191', name:'İNDİRİLECEK KDV', side:'B'},
    {code:'192', name:'DİĞER KDV', side:'B'},
    {code:'193', name:'PEŞİN ÖDENEN VERGİLER VE FONLAR', side:'B'},
    {code:'195', name:'İŞ AVANSLARI', side:'B'},
    {code:'196', name:'PERSONEL AVANSLARI', side:'B'},
    {code:'197', name:'SAYIM VE TESELLÜM NOKSANLARI', side:'B'},
    {code:'198', name:'DİĞER ÇEŞİTLİ DÖNEN VARLIKLAR', side:'B'},
    {code:'199', name:'DİĞER DÖNEN VARLIKLAR KARŞILIĞI (-)', side:'A'},
    {code:'220', name:'ALICILAR', side:'B'},
    {code:'221', name:'ALACAK SENETLERİ', side:'B'},
    {code:'222', name:'ALACAK SENETLERİ REESKONTU (-)', side:'A'},
    {code:'226', name:'VERİLEN DEPOZİTO VE TEMİNATLAR', side:'B'},
    {code:'229', name:'ŞÜPHELİ TİCARİ ALACAKLAR KARŞILIĞI (-)', side:'A'},
    {code:'231', name:'ORTAKLARDAN ALACAKLAR', side:'B'},
    {code:'232', name:'İŞTİRAKLERDEN ALACAKLAR', side:'B'},
    {code:'233', name:'BAĞLI ORTAKLIKLARDAN ALACAKLAR', side:'B'},
    {code:'235', name:'PERSONELDEN ALACAKLAR', side:'B'},
    {code:'236', name:'DİĞER ÇEŞİTLİ ALACAKLAR', side:'B'},
    {code:'237', name:'DİĞER ALACAK SENETLERİ REESKONTU (-)', side:'A'},
    {code:'239', name:'ŞÜPHELİ DİĞER ALACAKLAR KARŞILIĞI (-)', side:'A'},
    {code:'240', name:'BAĞLI MENKUL KIYMETLER', side:'B'},
    {code:'241', name:'BAĞLI MENKUL KIYMETLER DEĞ.DÜŞ.KARŞI.(-)', side:'A'},
    {code:'242', name:'İŞTİRAKLER', side:'B'},
    {code:'243', name:'İŞTİRAKLERE SERMAYE TAAHHÜTLERİ (-)', side:'A'},
    {code:'244', name:'İŞTİRAKLER SERMAYE PAY.DEĞ.DÜŞ.KARŞ.(-)', side:'A'},
    {code:'245', name:'BAĞLI ORTAKLIKLAR', side:'B'},
    {code:'246', name:'BAĞLI ORTAKLIKLARA SERMAYE TAAHHÜTLE.(-)', side:'A'},
    {code:'247', name:'BAĞLI ORTAKLIKLAR SER.PAY.DEĞ.DÜŞ.KAR(-)', side:'A'},
    {code:'248', name:'DİĞER MALİ DURAN VARLIKLAR', side:'B'},
    {code:'249', name:'DİĞER MALİ DURAN VARLIKLAR KARŞILIĞI (-)', side:'A'},
    {code:'250', name:'ARAZİ VE ARSALAR', side:'B'},
    {code:'251', name:'YERALTI VE YERÜSTÜ DÜZENLERİ', side:'B'},
    {code:'252', name:'BİNALAR', side:'B'},
    {code:'253', name:'TESİS, MAKİNE VE CİHAZLAR', side:'B'},
    {code:'254', name:'TAŞITLAR', side:'B'},
    {code:'255', name:'DEMİRBAŞLAR', side:'B'},
    {code:'256', name:'DİĞER MADDİ DURAN VARLIKLAR', side:'B'},
    {code:'257', name:'BİRİKMİŞ AMORTİSMANLAR (-)', side:'A'},
    {code:'258', name:'YAPILMAKTA OLAN YATIRIMLAR', side:'B'},
    {code:'259', name:'VERİLEN AVANSLAR', side:'B'},
    {code:'260', name:'HAKLAR', side:'B'},
    {code:'261', name:'ŞEREFİYE', side:'B'},
    {code:'262', name:'KURULUŞ VE ÖRGÜTLENME GİDERLERİ', side:'B'},
    {code:'263', name:'ARAŞTIRMA VE GELİŞTİRME GİDERLERİ', side:'B'},
    {code:'264', name:'ÖZEL MALİYETLER', side:'B'},
    {code:'267', name:'DİĞER MADDİ OLMAYAN DURAN VARLIKLAR', side:'B'},
    {code:'268', name:'BİRİKMİŞ AMORTİSMANLAR (-)', side:'A'},
    {code:'269', name:'VERİLEN AVANSLAR', side:'B'},
    {code:'271', name:'ARAMA GİDERLERİ', side:'B'},
    {code:'272', name:'HAZIRLIK VE GELİŞTİRME GİDERLERİ', side:'B'},
    {code:'277', name:'DİĞER ÖZEL TÜKENMEYE TABİ VARLIKLAR', side:'B'},
    {code:'278', name:'BİRİKMİŞ TÜKENME PAYLARI (-)', side:'A'},
    {code:'279', name:'VERİLEN AVANSLAR', side:'B'},
    {code:'280', name:'GELECEK YILLARA AİT GİDERLER', side:'B'},
    {code:'281', name:'GELİR TAHAKKUKLARI', side:'B'},
    {code:'291', name:'GELECEK YILLARDA İNDİRİLECEK KDV', side:'B'},
    {code:'292', name:'DİĞER KDV', side:'B'},
    {code:'293', name:'GELECEK YILLAR İHTİYACI STOKLAR', side:'B'},
    {code:'294', name:'ELDEN ÇIKARI. STOKLAR VE MADDİ DUR. VAR.', side:'B'},
    {code:'295', name:'PEŞİN ÖDENEN VERGİLER VE FONLAR', side:'B'},
    {code:'297', name:'DİĞER ÇEŞİTLİ DURAN VARLIKLAR', side:'B'},
    {code:'298', name:'STOK DEĞER DÜŞÜKLÜĞÜ KARŞILIĞI (-)', side:'A'},
    {code:'299', name:'BİRİKMİŞ AMORTİSMANLAR (-)', side:'A'},
    {code:'300', name:'BANKA KREDİLERİ', side:'A'},
    {code:'301', name:'FINANSAL KIRALAMA İŞLEMLERINDEN BORÇLAR', side:'A'},
    {code:'302', name:'ERTELENMIŞ FIN. KIR. BORÇLANMA MLYT. (-)', side:'B'},
    {code:'303', name:'UZUN VAD.KREDİLERİN ANAPARA TAK. VE FAİZ', side:'A'},
    {code:'304', name:'TAHVİL ANAPARA BORÇ, TAKSİT VE FAİZLERİ', side:'A'},
    {code:'305', name:'ÇIKARILMIŞ BONOLAR VE SENETLER', side:'A'},
    {code:'306', name:'ÇIKARILMIŞ DİĞER MENKUL KIYMETLER', side:'A'},
    {code:'308', name:'MENKUL KIYMETLER İHRAÇ FARKLARI (-)', side:'B'},
    {code:'309', name:'DİĞER MALİ BORÇLAR', side:'A'},
    {code:'320', name:'SATICILAR', side:'A'},
    {code:'321', name:'BORÇ SENETLERİ', side:'A'},
    {code:'322', name:'BORÇ SENETLERİ REESKONTU (-)', side:'B'},
    {code:'326', name:'ALINAN DEPOZİTO VE TEMİNATLAR', side:'A'},
    {code:'329', name:'DİĞER TİCARİ BORÇLAR', side:'A'},
    {code:'331', name:'ORTAKLARA BORÇLAR', side:'A'},
    {code:'332', name:'İŞTİRAKLERE BORÇLAR', side:'A'},
    {code:'333', name:'BAĞLI ORTAKLIKLARA BORÇLAR', side:'A'},
    {code:'335', name:'PERSONELE BORÇLAR', side:'A'},
    {code:'336', name:'DİĞER ÇEŞİTLİ BORÇLAR', side:'A'},
    {code:'337', name:'DİĞER BORÇ SENETLERİ REESKONTU (-)', side:'B'},
    {code:'340', name:'ALINAN SİPARİŞ AVANSLARI', side:'A'},
    {code:'349', name:'ALINAN DİĞER AVANSLAR', side:'A'},
    {code:'350', name:'YIL.YAYGIN İNŞ. VE ONARIM HAKEDİŞ BEDEL.', side:'A'},
    {code:'360', name:'ÖDENECEK VERGİ VE FONLAR', side:'A'},
    {code:'361', name:'ÖDENECEK SOSYAL GÜVENLİK KESİNTİLERİ', side:'A'},
    {code:'368', name:'VAD.GEÇ., ERT. VEYA TAKS. VERGİ VE Dİ.YÜ', side:'A'},
    {code:'369', name:'ÖDENECEK DİĞER YÜKÜMLÜLÜKLER', side:'A'},
    {code:'370', name:'DÖNEM KARI VERGİ VE Dİ.YAS.YÜK.KARŞILIK.', side:'A'},
    {code:'371', name:'DÖN.KARININ PEŞ.ÖD.VER.VE DİĞ.YÜKÜM.(-)', side:'B'},
    {code:'372', name:'KIDEM TAZMİNATI KARŞILIĞI', side:'A'},
    {code:'373', name:'MALİYET GİDERLERİ KARŞILIĞI (-)', side:'B'},
    {code:'379', name:'DİĞER BORÇ VE GİDER KARŞILIKLARI', side:'A'},
    {code:'380', name:'GELECEK AYLARA AİT GELİRLER', side:'A'},
    {code:'381', name:'GİDER TAHAKKUKLARI', side:'A'},
    {code:'391', name:'HESAPLANAN KDV', side:'A'},
    {code:'392', name:'DİĞER KDV', side:'A'},
    {code:'393', name:'MERKEZ VE ŞUBELER CARİ HESABI', side:'A'},
    {code:'397', name:'SAYIM VE TESELLÜM FAZLALARI', side:'A'},
    {code:'399', name:'DİĞER ÇEŞİTLİ YABANCI KAYNAKLAR', side:'A'},
    {code:'400', name:'BANKA KREDİLERİ', side:'A'},
    {code:'401', name:'FINANSAL KIRALAMA İŞLEMLERINDEN BORÇLAR', side:'A'},
    {code:'402', name:'ERTELENMIŞ FIN. KIR. BORÇLANMA MLYT. (-)', side:'B'},
    {code:'405', name:'ÇIKARILMIŞ TAHVİLLER', side:'A'},
    {code:'407', name:'ÇIKARILMIŞ DİĞER MENKUL KIYMETLER', side:'A'},
    {code:'408', name:'MENKUL KIYMETLER İHRAÇ FARKLARI (-)', side:'B'},
    {code:'409', name:'DİĞER MALİ BORÇLAR', side:'A'},
    {code:'420', name:'SATICILAR', side:'A'},
    {code:'421', name:'BORÇ SENETLERİ', side:'A'},
    {code:'422', name:'BORÇ SENETLERİ REESKONTU (-)', side:'B'},
    {code:'426', name:'ALINAN DEPOZİTO VE TEMİNATLAR', side:'A'},
    {code:'429', name:'DİĞER TİCARİ BORÇLAR', side:'A'},
    {code:'431', name:'ORTAKLARA BORÇLAR', side:'A'},
    {code:'432', name:'İŞTİRAKLERE BORÇLAR', side:'A'},
    {code:'433', name:'BAĞLI ORTAKLIKLARA BORÇLAR', side:'A'},
    {code:'436', name:'DİĞER ÇEŞİTLİ BORÇLAR', side:'A'},
    {code:'437', name:'DİĞER BORÇ SENETLERİ REESKONTU (-)', side:'B'},
    {code:'438', name:'KAMUYA OLAN ERT.VEYA TAKS. BORÇLAR', side:'A'},
    {code:'440', name:'ALINAN SİPARİŞ AVANSLARI', side:'A'},
    {code:'449', name:'ALINAN DİĞER AVANSLAR', side:'A'},
    {code:'472', name:'KIDEM TAZMİNATI KARŞILIĞI', side:'A'},
    {code:'479', name:'DİĞER BORÇ VE GİDER KARŞILIKLARI', side:'A'},
    {code:'480', name:'GELECEK YILLARA AİT GELİRLER', side:'A'},
    {code:'481', name:'GİDER TAHAKKUKLARI', side:'A'},
    {code:'492', name:'GELECEK YIL. ERT. VEYA TERK. EDİLE. KDV', side:'A'},
    {code:'493', name:'TESİSE KATILMA PAYLARI', side:'A'},
    {code:'499', name:'DİĞER ÇEŞ. UZUN VAD. YABANCI KAYNAKLAR', side:'A'},
    {code:'500', name:'SERMAYE', side:'A'},
    {code:'501', name:'ÖDENMEMİŞ SERMAYE (-)', side:'B'},
    {code:'502', name:'SERMAYE DÜZELTMESİ OLUMLU FARKLARI', side:'A'},
    {code:'503', name:'SERMAYE DÜZELTMESİ OLUMSUZ FARKLARI (-)', side:'B'},
    {code:'520', name:'HİSSE SENETLERİ İHRAÇ PRİMLERİ', side:'A'},
    {code:'521', name:'HİSSE SENEDİ İPTAL KARLARI', side:'A'},
    {code:'522', name:'MADDİ DURAN VARLIK YENİ. DEĞ. ARTIŞLARI', side:'A'},
    {code:'523', name:'İŞTİRAKLER YENİDEN DEĞERLEME ARTIŞLARI', side:'A'},
    {code:'524', name:'MALİYET ARTIŞ FONU', side:'A'},
    {code:'525', name:'KAYDA ALINAN EMTİA KARŞILIĞI', side:'A'},
    {code:'526', name:'DEMİRBAŞ MAKİNE VE TEÇHİZAT KARŞILIĞI', side:'A'},
    {code:'529', name:'DİĞER SERMAYE YEDEKLERİ', side:'A'},
    {code:'540', name:'YASAL YEDEKLER', side:'A'},
    {code:'541', name:'STATÜ YEDEKLERİ', side:'A'},
    {code:'542', name:'OLAĞANÜSTÜ YEDEKLER', side:'A'},
    {code:'544', name:'SERMAYEYE EKL.İŞTİ.HİS.VE GAYRİ.SAT.KAZ.', side:'A'},
    {code:'548', name:'DİĞER KAR YEDEKLERİ', side:'A'},
    {code:'549', name:'ÖZEL FONLAR', side:'A'},
    {code:'570', name:'GEÇMİŞ YILLAR KARLARI', side:'A'},
    {code:'580', name:'GEÇMİŞ YILLAR ZARARLARI (-)', side:'B'},
    {code:'590', name:'DÖNEM NET KARI', side:'A'},
    {code:'591', name:'DÖNEM NET ZARARI (-)', side:'B'},
    {code:'600', name:'YURTİÇİ SATIŞLAR', side:'A'},
    {code:'601', name:'YURTDIŞI SATIŞLAR', side:'A'},
    {code:'602', name:'DİĞER GELİRLER', side:'A'},
    {code:'610', name:'SATIŞTAN İADELER (-)', side:'B'},
    {code:'611', name:'SATIŞ İSKONTOLARI (-)', side:'B'},
    {code:'612', name:'DİĞER İNDİRİMLER (-)', side:'B'},
    {code:'620', name:'SATILAN MAMULLER MALİYETİ (-)', side:'B'},
    {code:'621', name:'SATILAN TİCARİ MALLAR MALİYETİ (-)', side:'B'},
    {code:'622', name:'SATILAN HİZMET MALİYETİ (-)', side:'B'},
    {code:'623', name:'DİĞER SATIŞLARIN MALİYETİ (-)', side:'B'},
    {code:'630', name:'ARAŞTIRMA VE GELİŞTİRME GİDERLERİ (-)', side:'B'},
    {code:'631', name:'PAZARLAMA, SATIŞ VE DAĞITIM GİDERLERİ(-)', side:'B'},
    {code:'632', name:'GENEL YÖNETİM GİDERLERİ (-)', side:'B'},
    {code:'640', name:'İŞTİRAKLERDEN TEMETTÜ GELİRLERİ', side:'A'},
    {code:'641', name:'BAĞLI ORTAKLIKLARDAN TEMETTÜ GELİRLERİ', side:'A'},
    {code:'642', name:'FAİZ GELİRLERİ', side:'A'},
    {code:'643', name:'KOMİSYON GELİRLERİ', side:'A'},
    {code:'644', name:'KONUSU KALMAYAN KARŞILIKLAR', side:'A'},
    {code:'645', name:'MENKUL KIYMET SATIŞ KARLARI', side:'A'},
    {code:'646', name:'KAMBİYO KARLARI', side:'A'},
    {code:'647', name:'REESKONT FAİZ GELİRLERİ', side:'A'},
    {code:'649', name:'DİĞER OLAĞAN GELİR VE KARLAR', side:'A'},
    {code:'653', name:'KOMİSYON GİDERLERİ (-)', side:'B'},
    {code:'654', name:'KARŞILIK GİDERLERİ (-)', side:'B'},
    {code:'655', name:'MENKUL KIYMET SATIŞ ZARARLARI (-)', side:'B'},
    {code:'656', name:'KAMBİYO ZARARLARI (-)', side:'B'},
    {code:'657', name:'REESKONT FAİZ GİDERLERİ (-)', side:'B'},
    {code:'659', name:'DİĞER OLAĞAN GİDER VE ZARARLAR (-)', side:'B'},
    {code:'660', name:'KISA VADELİ BORÇLANMA GİDERLERİ (-)', side:'B'},
    {code:'661', name:'UZUN VADELİ BORÇLANMA GİDERLERİ (-)', side:'B'},
    {code:'671', name:'ÖNCEKİ DÖNEM GELİR VE KARLARI', side:'A'},
    {code:'679', name:'DİĞER OLAĞANDIŞI GELİR VE KARLAR', side:'A'},
    {code:'680', name:'ÇALIŞMAYAN KISIM GİDER VE ZARARLARI (-)', side:'B'},
    {code:'681', name:'ÖNCEKİ DÖNEM GİDER VE ZARARLARI (-)', side:'B'},
    {code:'689', name:'DİĞER OLAĞANDIŞI GİDER VE ZARARLAR (-)', side:'B'},
    {code:'690', name:'DÖNEM KARI VEYA ZARARI', side:'A'},
    {code:'691', name:'DÖNEM KARI VERGİ VE DİĞ.YAS.YÜK.KAR. (-)', side:'B'},
    {code:'692', name:'DÖNEM NET KARI VEYA ZARARI', side:'A'},
    {code:'700', name:'MALİYET MUHASEBESİ BAĞLANTI HESABI', side:'B'},
    {code:'701', name:'MALİYET MUHASEBESİ YANSITMA HESABI', side:'B'},
    {code:'710', name:'DİREKT İLK MADDE VE MALZEME GİDERLERİ', side:'B'},
    {code:'711', name:'DİREKT İLK MADDE VE MALZEME GİD.YAN.HES.', side:'A'},
    {code:'712', name:'DİREKT İLK MADDE VE MALZEME FİYAT FARKI', side:'B'},
    {code:'713', name:'DİREKT İLK MADDE VE MALZEME MİKTAR FARKI', side:'B'},
    {code:'720', name:'DİREKT İŞÇİLİK GİDERLERİ', side:'B'},
    {code:'721', name:'DİREKT İŞÇİLİK GİDERLERİ YANSITMA HESABI', side:'A'},
    {code:'722', name:'DİREKT İŞÇİLİK ÜCRET FARKLARI', side:'B'},
    {code:'723', name:'DİREKT İŞÇİLİK SÜRE (ZAMAN) FARKLARI', side:'B'},
    {code:'730', name:'GENEL ÜRETİM GİDERLERİ', side:'B'},
    {code:'731', name:'GENEL ÜRETİM GİDERLERİ YANSITMA HESABI', side:'A'},
    {code:'732', name:'GENEL ÜRETİM GİDERLERİ BÜTÇE FARKLARI', side:'B'},
    {code:'733', name:'GENEL ÜRETİM GİDERLERİ VERİMLİLİK FARK.', side:'B'},
    {code:'734', name:'GENEL ÜRETİM GİDERLERİ KAPASİTE FARKLARI', side:'B'},
    {code:'740', name:'HİZMET ÜRETİM MALİYETİ', side:'B'},
    {code:'741', name:'HİZMET ÜRETİM MALİYETİ YANSITMA HESABI', side:'A'},
    {code:'742', name:'HİZMET ÜRETİM MALİYETİ FARK HESAPLARI', side:'B'},
    {code:'750', name:'ARAŞTIRMA VE GELİŞTİRME GİDERLERİ', side:'B'},
    {code:'751', name:'ARAŞTIRMA VE GELİŞTİRME GİD. YANSITMA H.', side:'A'},
    {code:'752', name:'ARAŞTIRMA VE GELİŞTİRME GİDER FARKLARI', side:'B'},
    {code:'760', name:'PAZARLAMA, SATIŞ VE DAĞITIM GİDERLERİ', side:'B'},
    {code:'761', name:'PAZARLAMA, SATIŞ VE DAĞITIM GİD.YAN.HES.', side:'A'},
    {code:'762', name:'PAZARLAMA, SATIŞ VE DAĞITIM GİD.FARK HES', side:'B'},
    {code:'770', name:'GENEL YÖNETİM GİDERLERİ', side:'B'},
    {code:'771', name:'GENEL YÖNETİM GİDERLERİ YANSITMA HESABI', side:'A'},
    {code:'772', name:'GENEL YÖNETİM GİDER FARKLARI HESABI', side:'B'},
    {code:'780', name:'FİNANSMAN GİDERLERİ', side:'B'},
    {code:'781', name:'FİNANSMAN GİDERLERİ YANSITMA HESABI', side:'A'},
    {code:'782', name:'FİNANSMAN GİDERLERİ FARK HESABI', side:'B'},
    {code:'790', name:'İLK MADDE VE MALZEME GİDERLERİ', side:'B'},
    {code:'791', name:'İŞÇİ ÜCRET VE GİDERLERİ', side:'B'},
    {code:'792', name:'MEMUR ÜCRET VE GİDERLERİ', side:'B'},
    {code:'793', name:'DIŞARIDAN SAĞLANAN FAYDA VE HİZMETLER', side:'B'},
    {code:'794', name:'ÇEŞİTLİ GİDERLER', side:'B'},
    {code:'795', name:'VERGİ RESİM VE HARÇLAR', side:'B'},
    {code:'796', name:'AMORTİSMANLAR VE TÜKENME PAYLARI', side:'B'},
    {code:'797', name:'FİNANSMAN GİDERLERİ', side:'B'},
    {code:'798', name:'GİDER ÇEŞİTLERİ YANSITMA HESABI', side:'A'},
    {code:'799', name:'ÜRETİM MALİYET HESABI', side:'B'},
    {code:'900', name:'TEMİNAT MEKTUBUNDAN ALACAKLAR', side:'B'},
    {code:'901', name:'TEMİNAT MEKTUBUNDAN BORÇLAR', side:'A'},
    {code:'910', name:'ALINAN YATIRIM İNDİRİMLERİ', side:'B'},
    {code:'911', name:'ALINAN YATIRIM İNDİRİMLERİ KARŞILIĞI', side:'A'},
    {code:'920', name:'YATIRIM İNDİRİMİ KULLANILANLAR KARŞILIĞI', side:'B'},
    {code:'921', name:'YATIRIM İNDİRİMİNDEN KULLANILAN', side:'A'},
    {code:'930', name:'TEMİNAT ALINAN KIYMETLER', side:'B'},
    {code:'931', name:'TEMİNAT KIYMET VERENLER', side:'A'},
    {code:'940', name:'EMANET ALINAN KIYMETLER', side:'B'},
    {code:'941', name:'EMANET KIYMET VERENLER', side:'A'},
    {code:'950', name:'KANUNEN KABUL EDİLMEYEN GİDERLER', side:'B'},
    {code:'951', name:'KANUNEN KABUL EDİLMEYEN GİDERLER KARŞI.', side:'A'},
    {code:'960', name:'DİĞER İNDİRİMLER', side:'B'},
    {code:'961', name:'DİĞER İNDİRİMLER KARŞILIĞI', side:'A'}
  ];

/* =============================
   ALT HESAPLAR (Çok seviyeli)
   ============================= */
const SUBACC_KEY = 'bmuhasebe_v2_subaccounts';
let SUBACCOUNTS = []; // [{code:'100.01', name:'TL Kasası'}, {code:'100.01.02', name:'...'}]

function loadSubaccounts(){
  try{ SUBACCOUNTS = JSON.parse(localStorage.getItem(SUBACC_KEY)) || []; }
  catch(e){ SUBACCOUNTS = []; }
}
function saveSubaccounts(){
  localStorage.setItem(SUBACC_KEY, JSON.stringify(SUBACCOUNTS));
  if (typeof scheduleSMMRefresh === 'function') scheduleSMMRefresh();
}

function splitAncestors(code){
  const parts = String(code).split('.');
  const ancestors = [];
  while(parts.length>1){ parts.pop(); ancestors.push(parts.join('.')); }
  return ancestors; // yakın ebeveyn en başta
}
function accountHasChildren(code){
  return SUBACCOUNTS.some(sa => sa.code.startsWith(String(code) + '.'));
}
function hasAnyPostingFor(code){
  return DB.vouchers.some(v => (v.lines||[]).some(ln =>
    String(ln.account) === String(code) && (toNum(ln.debit)>0 || toNum(ln.credit)>0)
  ));
}
function canCreateSubUnder(parentCode){
  if (!parentCode) return {ok:false, reason:'Üst hesap seçilmedi.'};
  if (hasAnyPostingFor(parentCode)) return {ok:false, reason:'Bu ana hesapta hareket var. Alt hesap açılamaz.'};
  // Üst hesap, ana (3 haneli) ya da mevcut bir alt hesap olabilir. Kökün gerçekten var olduğundan emin olalım:
  const root = ACCOUNTS.find(a => a.code === String(parentCode).slice(0,3));
  if (!root) return {ok:false, reason:'Üst hesabın kök hesabı (XXX) bulunamadı.'};
  return {ok:true};
}
function getRootMain(code){ return String(code).slice(0,3); }

function getAccMeta(code){
  // Ana hesapta mı?
  const base = ACCOUNTS.find(a => a.code === code);
  if (base) return { code, name: base.name, side: base.side, parent: null, isMain: true };

  // Alt hesapta mı?
  const sa = SUBACCOUNTS.find(x => x.code === code);
  if (sa){
    const parent = splitAncestors(code)[0] || getRootMain(code);
    const root   = ACCOUNTS.find(a => a.code === getRootMain(code));
    const side   = root ? root.side : null; // taraf miras
    return { code, name: sa.name, side, parent, isMain: false };
  }

  // Bulunamadıysa kökten tarafı tahmin et
  const root = ACCOUNTS.find(a => a.code === getRootMain(code));
  return { code, name:'', side: root?.side || null, parent:null, isMain:false };
}

function getAllAccountsFlat(){
  const mains = ACCOUNTS.map(a=>({ code:a.code, name:a.name, side:a.side, parent:null }));
  const subs  = SUBACCOUNTS.map(sa=>{
    const parent = splitAncestors(sa.code)[0] || sa.code.slice(0,3);
    return { code:sa.code, name:sa.name, side:getAccMeta(sa.code).side, parent };
  });
  return [...mains, ...subs].sort((a,b)=> a.code.localeCompare(b.code));
}

function buildAccountOptions(){
  // Select kutuları için {code, label, disabledPosting}
  const all = getAllAccountsFlat();
  return all.map(acc=>{
    const depth = acc.code.split('.').length - 1; // 0=ana, 1=alt, 2=torun...
    const indent = depth ? '↳ '.repeat(depth) : '';
    const label = `${indent}${acc.code}. ${acc.name}`;
    const disabledPosting = accountHasChildren(acc.code); // altı varsa bu koda kayıt ENGEL
    return { code: acc.code, label, name: acc.name, disabledPosting };
  });
}

let ACCOUNT_OPTIONS_CACHE = [];
function refreshAccountOptionsCache(){
  ACCOUNT_OPTIONS_CACHE = buildAccountOptions();
}

function hasPostingForMainAccount(rootCode){
  return DB.vouchers.some(v => (v.lines||[]).some(ln =>
    String(ln.account) === String(rootCode) && (toNum(ln.debit)>0 || toNum(ln.credit)>0)
  ));
}

function hasPostingForAnySubAccount(rootCode){
  const prefix = String(rootCode) + '.';
  return DB.vouchers.some(v => (v.lines||[]).some(ln => {
    const acc = String(ln.account||'');
    return acc.startsWith(prefix) && (toNum(ln.debit)>0 || toNum(ln.credit)>0);
  }));
}

function canPostToAccount(code){
  const c = String(code||'');
  const root = c.split('.')[0];
  const isSub = c.includes('.');
  if (isSub) {
    if (hasPostingForMainAccount(root)) {
      return { ok:false, reason:`${root} ana hesabında kayıt var. Bu yüzden alt hesaplara yeni kayıt yapılamaz.` };
    }
  } else {
    if (hasPostingForAnySubAccount(root)) {
      return { ok:false, reason:`${root} ana hesabına bağlı alt hesaplarda kayıt var. Bu yüzden ana hesaba yeni kayıt yapılamaz.` };
    }
  }
  return { ok:true };
}

function getAccountBalance(code){
  const root = String(code || '');
  if (!root) return 0;
  const prefix = root + '.';
  let debit = 0;
  let credit = 0;
  (DB.vouchers || []).forEach(v=>{
    (v.lines || []).forEach(ln=>{
      const acc = String(ln.account || '');
      if (acc === root || acc.startsWith(prefix)){
        debit += toNum(ln.debit);
        credit += toNum(ln.credit);
      }
    });
  });
  return debit - credit;
}

function formatBalanceSuffix(code){
  const diff = getAccountBalance(code);
  const abs = Math.abs(diff);
  const side = abs < 0.005 ? '' : (diff >= 0 ? ' B' : ' A');
  return ` (${fmt(abs)}${side})`;
}

function filterAccountOptionsByCode(query){
  const q = String(query || '').trim();
  if (!q) return ACCOUNT_OPTIONS_CACHE;
  return ACCOUNT_OPTIONS_CACHE.filter(o=> String(o.code || '').startsWith(q));
}

function renderAccountDropdownList(listEl, query, state, inputEl){
  const items = filterAccountOptionsByCode(query);
  listEl.innerHTML = '';
  state.items = items;
  state.activeIndex = items.length ? 0 : -1;
  state.navUsed = false;

  items.forEach((o, idx)=>{
    const row = document.createElement('div');
    row.className = `acc-option ${o.code.includes('.') ? 'sub' : 'main'}` + (idx === state.activeIndex ? ' active' : '');
    row.dataset.code = o.code;
    const namePart = o.name ? `. ${o.name}` : '';
    const depth = Math.max(0, (o.code.match(/\./g) || []).length);
    const indentPx = depth ? depth * 12 : 0;
    const arrow = depth ? '<span class="acc-arrow" aria-hidden="true">↳</span>' : '';
    row.innerHTML = `
      <span class="acc-code">
        <span class="acc-indent" style="width:${indentPx}px"></span>
        ${arrow}
        <span class="acc-text">${o.code}${namePart}</span>
      </span>
      <span class="acc-balance">${formatBalanceSuffix(o.code)}</span>
    `;
    listEl.appendChild(row);
  });

  if (inputEl){
    const wasOpen = listEl.classList.contains('open');
    listEl.classList.add('open');
    listEl.style.visibility = 'hidden';
    listEl.style.minWidth = inputEl.offsetWidth + 'px';
    listEl.style.width = 'max-content';
    const w = listEl.scrollWidth || inputEl.offsetWidth;
    listEl.style.width = Math.min(w, Math.floor(window.innerWidth * 0.85)) + 'px';
    listEl.style.visibility = '';
    if (!wasOpen) listEl.classList.remove('open');
  }
}

function isValidAccountCode(code){
  return ACCOUNT_OPTIONS_CACHE.some(o=>o.code === code);
}

function getAccountCodeFromInput(inputEl){
  const raw = String(inputEl.value || '').trim();
  if (!raw) return '';
  if (/\.\s*$/.test(raw)) return '';
  if (isValidAccountCode(raw)) return raw;
  const m = raw.match(/^(\d{3}(?:\.\d+)*)/);
  return m && isValidAccountCode(m[1]) ? m[1] : '';
}

function setAccountInputCode(inputEl, code){
  const opt = ACCOUNT_OPTIONS_CACHE.find(o=>o.code === code);
  if (!opt) return;
  inputEl.dataset.code = code;
  inputEl.value = opt.name ? `${opt.code}. ${opt.name}` : opt.code;
}

function showAccSelectError(msg){
  const msgElement = document.getElementById('v_msg');
  if (msgElement){
    msgElement.textContent = msg;
    msgElement.classList.add('error');
    clearTimeout(showAccSelectError._t);
    showAccSelectError._t = setTimeout(()=>{
      if (msgElement.textContent === msg) msgElement.textContent = '';
    }, 2500);
  } else {
    alert(msg);
  }
}

function validateAccountInput(inputEl){
  const code = getAccountCodeFromInput(inputEl);
  if (!code) return '';
  if (!isValidAccountCode(code)){
    showAccSelectError('Geçersiz hesap kodu. Listeden seçim yapın.');
    inputEl.value = '';
    return '';
  }
  const postingCheck = canPostToAccount(code);
  if (!postingCheck.ok){
    showAccSelectError(postingCheck.reason);
    inputEl.value = '';
    inputEl.dataset.code = '';
    return '';
  }
  setAccountInputCode(inputEl, code);
  LAST_USED_ACCOUNT = code;
  markDirty();
  recalcVoucherTotals();
  return code;
}

// Kullanıcı yeni alt hesap açmak istediğinde kullanılan onay penceresi
function showMissingAccountDialog({ code = '', onConfirm, onCancel } = {}){
  const existing = document.getElementById('missingAccountDialog');
  if (existing) existing.remove();

  const backdrop = document.createElement('div');
  backdrop.id = 'missingAccountDialog';
  backdrop.className = 'modal-backdrop show';
  backdrop.setAttribute('aria-hidden','false');

  const card = document.createElement('div');
  card.className = 'modal-card';
  card.style.maxWidth = '520px';
  card.style.padding = '16px';
  card.style.gap = '12px';

  const title = document.createElement('h3');
  title.textContent = 'Hesap bulunamadı';
  title.style.margin = '0';

  const msg = document.createElement('p');
  msg.textContent = `Hesap planında bulunamadı. ${code} bu hesabı açmak istiyor musunuz?`;
  msg.style.margin = '0';

  const actions = document.createElement('div');
  actions.style.display = 'flex';
  actions.style.justifyContent = 'flex-end';
  actions.style.gap = '8px';

  const cancelBtn = document.createElement('button');
  cancelBtn.textContent = 'Vazgeç';
  const confirmBtn = document.createElement('button');
  confirmBtn.textContent = 'Hesap Aç';
  confirmBtn.className = 'primary';

  const cleanup = (cb)=>{
    backdrop.removeEventListener('click', onBackdrop);
    document.removeEventListener('keydown', onKeyDown);
    backdrop.remove();
    if (typeof cb === 'function') cb();
  };
  const onBackdrop = (ev)=>{ if (ev.target === backdrop) cleanup(onCancel); };
  const onKeyDown = (ev)=>{ if (ev.key === 'Escape') cleanup(onCancel); };

  cancelBtn.addEventListener('click', ()=> cleanup(onCancel));
  confirmBtn.addEventListener('click', ()=> cleanup(onConfirm));
  backdrop.addEventListener('click', onBackdrop);
  document.addEventListener('keydown', onKeyDown);

  actions.append(cancelBtn, confirmBtn);
  card.append(title, msg, actions);
  backdrop.appendChild(card);
  document.body.appendChild(backdrop);
  setTimeout(()=> confirmBtn.focus(), 30);
}

function openCoaPasteForCode(code){
  const normalized = String(code || '').trim();
  const parent = splitAncestors(normalized)[0] || normalized.slice(0,3);
  CURRENT_COA_SELECTED_CODE = parent || '';
  showCoaPanel();
  toggleCoaPastePanel(true);
  const ta = document.getElementById('coaPasteInput');
  if (ta){
    const existing = ta.value.trim();
    const prefix = existing ? (existing + '\n') : '';
    ta.value = prefix + (normalized ? normalized + '\t' : '');
    ta.focus();
    ta.setSelectionRange(ta.value.length, ta.value.length);
  }
  setCoaMsg(`Kod ${normalized} için hesap adı girip "Ekle"ye basın.`, 'info');
}

function startMissingSubaccountFlow(code, inputEl){
  const normalized = String(code || '').trim();
  if (!normalized) return;
  const root = normalized.slice(0,3);
  if (!ACCOUNTS.some(a=>a.code === root)){
    showAccSelectError(`${root} ana hesabı bulunamadı. Önce ana hesabı açın.`);
    return;
  }
  const parent = splitAncestors(normalized)[0] || root;
  if (!accountExistsInPlan(parent)){
    showAccSelectError(`Önce ${parent} hesabını açın.`);
    return;
  }
  const parentCheck = canCreateSubUnder(parent);
  if (!parentCheck.ok){
    showAccSelectError(parentCheck.reason);
    return;
  }
  showMissingAccountDialog({
    code: normalized,
    onConfirm: ()=> openCoaPasteForCode(normalized),
    onCancel: ()=>{
      if (inputEl){
        inputEl.focus();
        if (inputEl.select) inputEl.select();
      }
    }
  });
}

  const STORE_KEY = 'bmuhasebe_v2_vouchers_only';
  let DB = { vouchers: [] }; // {date,no,desc,lines:[{account,debit,credit,quantity,desc}]}

  // ---------- Yardımcılar ----------
  const YANSITMA_CONFIG = [
    { expense:'760', offset:'761', result:'631' },
    { expense:'770', offset:'771', result:'632' },
    { expense:'780', offset:'781', result:'660' },
  ];

  function accountExistsInPlan(code){
    const c = String(code);
    return ACCOUNTS.some(a=>a.code===c) || SUBACCOUNTS.some(sa=>sa.code===c);
  }

  function sumAccountFamilyTotals(code){
    const root = String(code);
    const prefix = root + '.';
    let debit = 0, credit = 0;
    (DB.vouchers || []).forEach(v=>{
      (v.lines || []).forEach(ln=>{
        const acc = String(ln.account||'');
        if (!acc) return;
        if (acc === root || acc.startsWith(prefix)){
          debit  += toNum(ln.debit);
          credit += toNum(ln.credit);
        }
      });
    });
    return { debit, credit };
  }

  function collectAccountFamilyBalances(code){
    const root = String(code || '');
    const prefix = root + '.';
    const totals = new Map();

    (DB.vouchers || []).forEach(v=>{
      (v.lines || []).forEach(ln=>{
        const acc = String(ln.account || '');
        if (!acc) return;
        if (!(acc === root || acc.startsWith(prefix))) return;
        const prev = totals.get(acc) || { debit: 0, credit: 0 };
        prev.debit += toNum(ln.debit);
        prev.credit += toNum(ln.credit);
        totals.set(acc, prev);
      });
    });

    return Array.from(totals.entries())
      .map(([account, t])=>({ account, debit: t.debit, credit: t.credit, balance: t.debit - t.credit }))
      .sort((a,b)=> String(a.account).localeCompare(String(b.account), 'tr'));
  }

  function collectFamilyKnownCodes(rootCode){
    const root = String(rootCode || '');
    const prefix = root + '.';
    const codes = new Set();

    if (accountExistsInPlan(root)) codes.add(root);

    (SUBACCOUNTS || []).forEach(sa=>{
      const code = String(sa.code || '');
      if (code.startsWith(prefix)) codes.add(code);
    });

    (DB.vouchers || []).forEach(v=>{
      (v.lines || []).forEach(ln=>{
        const code = String(ln.account || '');
        if (code === root || code.startsWith(prefix)) codes.add(code);
      });
    });

    return Array.from(codes).sort((a,b)=> String(a).localeCompare(String(b), 'tr'));
  }

  function pickPostableAccountForFamily(rootCode, preferredCodes = []){
    const root = String(rootCode || '');
    const prefix = root + '.';
    const candidates = [];

    const pushCandidate = (rawCode)=>{
      const code = String(rawCode || '').trim();
      if (!code) return;
      if (!(code === root || code.startsWith(prefix))) return;
      candidates.push(code);
    };

    preferredCodes.forEach(pushCandidate);
    pushCandidate(root);
    collectFamilyKnownCodes(root).forEach(pushCandidate);

    const seen = new Set();
    for (const code of candidates){
      if (seen.has(code)) continue;
      seen.add(code);
      if (!accountExistsInPlan(code)) continue;
      const postingCheck = canPostToAccount(code);
      if (postingCheck.ok) return code;
    }
    return '';
  }
