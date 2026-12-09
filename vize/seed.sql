-- Demo verisi. Çalıştırma sırası: schema.sql -> seed.sql -> queries.sql
-- Durum geçişleri UPDATE ile yapılır; durum_gecmisleri tetikleyici ile dolar.

INSERT INTO kullanicilar(id, ad_soyad, eposta, rol) VALUES
  ('10000000-0000-4000-8000-000000000001', 'Ayşe Yılmaz', 'ayse.yilmaz@ornek.com', 'musteri'),
  ('10000000-0000-4000-8000-000000000002', 'Mehmet Demir', 'mehmet.demir@ornek.com', 'musteri'),
  ('10000000-0000-4000-8000-000000000003', 'Zeynep Kaya', 'zeynep.kaya@ornek.com', 'servis_gorevlisi'),
  ('10000000-0000-4000-8000-000000000004', 'Ali Vural', 'ali.teknisyen@ornek.com', 'teknisyen'),
  ('10000000-0000-4000-8000-000000000005', 'Can Öztürk', 'can.teknisyen@ornek.com', 'teknisyen');

INSERT INTO cihazlar(id, musteri_id, tur, marka_model, seri_no) VALUES
  ('20000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', 'Dizüstü Bilgisayar', 'Lenovo IdeaPad 5', 'SN-LEN-001'),
  ('20000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000001', 'Cep Telefonu', 'Samsung Galaxy A54', 'SN-SAM-002'),
  ('20000000-0000-4000-8000-000000000003', '10000000-0000-4000-8000-000000000002', 'Buzdolabı', 'Arçelik 270530', 'SN-ARC-003');

-- Talep 1: kabul yolu (tamamlandı)
SET app.kullanici_id = '10000000-0000-4000-8000-000000000001';
INSERT INTO servis_talepleri(id, musteri_id, cihaz_id, ariza_aciklamasi) VALUES
  ('30000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001',
   '20000000-0000-4000-8000-000000000001', 'Bilgisayar açılmıyor, güç düğmesine basınca ışık yanmıyor.');
SET app.kullanici_id = '10000000-0000-4000-8000-000000000003';
UPDATE servis_talepleri SET teknisyeni_id = '10000000-0000-4000-8000-000000000004', durum = 'atandi'
  WHERE id = '30000000-0000-4000-8000-000000000001';
SET app.kullanici_id = '10000000-0000-4000-8000-000000000004';
UPDATE servis_talepleri SET durum = 'inceleniyor' WHERE id = '30000000-0000-4000-8000-000000000001';
INSERT INTO fiyat_teklifleri(talep_id, teknisyen_id, tutar, aciklama) VALUES
  ('30000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000004', 4500,
   'Anakart güç katı arızası; parça ve işçilik dahil.');
UPDATE servis_talepleri SET durum = 'teklif_verildi' WHERE id = '30000000-0000-4000-8000-000000000001';
SET app.kullanici_id = '10000000-0000-4000-8000-000000000001';
UPDATE fiyat_teklifleri SET musteri_karari = 'kabul', karar_tarihi = now()
  WHERE talep_id = '30000000-0000-4000-8000-000000000001';
SET app.kullanici_id = '10000000-0000-4000-8000-000000000004';
UPDATE servis_talepleri SET durum = 'onarimda' WHERE id = '30000000-0000-4000-8000-000000000001';
UPDATE servis_talepleri SET durum = 'tamamlandi', kapanis_tarihi = now()
  WHERE id = '30000000-0000-4000-8000-000000000001';

-- Talep 2: ret yolu (kapandı, onarım başlamadı)
SET app.kullanici_id = '10000000-0000-4000-8000-000000000002';
INSERT INTO servis_talepleri(id, musteri_id, cihaz_id, ariza_aciklamasi) VALUES
  ('30000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000002',
   '20000000-0000-4000-8000-000000000003', 'Buzdolabı soğutmuyor, motor sürekli çalışıyor.');
SET app.kullanici_id = '10000000-0000-4000-8000-000000000003';
UPDATE servis_talepleri SET teknisyeni_id = '10000000-0000-4000-8000-000000000005', durum = 'atandi'
  WHERE id = '30000000-0000-4000-8000-000000000002';
SET app.kullanici_id = '10000000-0000-4000-8000-000000000005';
UPDATE servis_talepleri SET durum = 'inceleniyor' WHERE id = '30000000-0000-4000-8000-000000000002';
INSERT INTO fiyat_teklifleri(talep_id, teknisyen_id, tutar, aciklama) VALUES
  ('30000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000005', 12000,
   'Kompresör değişimi gerekli.');
UPDATE servis_talepleri SET durum = 'teklif_verildi' WHERE id = '30000000-0000-4000-8000-000000000002';
SET app.kullanici_id = '10000000-0000-4000-8000-000000000002';
UPDATE fiyat_teklifleri SET musteri_karari = 'ret', karar_tarihi = now()
  WHERE talep_id = '30000000-0000-4000-8000-000000000002';
UPDATE servis_talepleri SET durum = 'reddedildi', kapanis_tarihi = now()
  WHERE id = '30000000-0000-4000-8000-000000000002';

-- Talep 3: Teknisyen Ali'ye atanmış, açık (sorgu 1 için)
SET app.kullanici_id = '10000000-0000-4000-8000-000000000001';
INSERT INTO servis_talepleri(id, musteri_id, cihaz_id, ariza_aciklamasi) VALUES
  ('30000000-0000-4000-8000-000000000003', '10000000-0000-4000-8000-000000000001',
   '20000000-0000-4000-8000-000000000002', 'Telefon şarjı çok çabuk bitiyor ve ısınıyor.');
SET app.kullanici_id = '10000000-0000-4000-8000-000000000003';
UPDATE servis_talepleri SET teknisyeni_id = '10000000-0000-4000-8000-000000000004', durum = 'atandi'
  WHERE id = '30000000-0000-4000-8000-000000000003';

-- Talep 4: Teknisyen Can'da inceleniyor, teklif yok (açık)
SET app.kullanici_id = '10000000-0000-4000-8000-000000000002';
INSERT INTO servis_talepleri(id, musteri_id, cihaz_id, ariza_aciklamasi) VALUES
  ('30000000-0000-4000-8000-000000000004', '10000000-0000-4000-8000-000000000002',
   '20000000-0000-4000-8000-000000000003', 'Buzdolabı kapağı tam kapanmıyor.');
SET app.kullanici_id = '10000000-0000-4000-8000-000000000003';
UPDATE servis_talepleri SET teknisyeni_id = '10000000-0000-4000-8000-000000000005', durum = 'atandi'
  WHERE id = '30000000-0000-4000-8000-000000000004';
SET app.kullanici_id = '10000000-0000-4000-8000-000000000005';
UPDATE servis_talepleri SET durum = 'inceleniyor' WHERE id = '30000000-0000-4000-8000-000000000004';

-- Talep 5: teklifi hazırlanmış, müşteri kararı bekliyor (sorgu 1 ve 2 için)
SET app.kullanici_id = '10000000-0000-4000-8000-000000000001';
INSERT INTO servis_talepleri(id, musteri_id, cihaz_id, ariza_aciklamasi) VALUES
  ('30000000-0000-4000-8000-000000000005', '10000000-0000-4000-8000-000000000001',
   '20000000-0000-4000-8000-000000000001', 'Ekran çatladı, dokunmatik çalışmıyor.');
SET app.kullanici_id = '10000000-0000-4000-8000-000000000003';
UPDATE servis_talepleri SET teknisyeni_id = '10000000-0000-4000-8000-000000000004', durum = 'atandi'
  WHERE id = '30000000-0000-4000-8000-000000000005';
SET app.kullanici_id = '10000000-0000-4000-8000-000000000004';
UPDATE servis_talepleri SET durum = 'inceleniyor' WHERE id = '30000000-0000-4000-8000-000000000005';
INSERT INTO fiyat_teklifleri(talep_id, teknisyen_id, tutar, aciklama) VALUES
  ('30000000-0000-4000-8000-000000000005', '10000000-0000-4000-8000-000000000004', 2750,
   'Ekran paneli değişimi.');
UPDATE servis_talepleri SET durum = 'teklif_verildi' WHERE id = '30000000-0000-4000-8000-000000000005';
RESET app.kullanici_id;
