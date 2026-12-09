-- NFR-01 doğrulaması: seed.sql sonrası aşağıdaki 4 geçersiz işlem veritabanı tarafından reddedilmelidir.
-- Çalıştırma: psql -d <veritabani> -f negatif-denemeler.sql   (ON_ERROR_STOP kullanılmaz; her deneme ERROR vermelidir)
-- Her deneme ROLLBACK ile biter, demo verisi değişmez.

\echo '--- Deneme 1 (FR-02): talep, teknisyen rolünde olmayan kullanıcıya (müşteri) atanamaz ---'
BEGIN;
INSERT INTO servis_talepleri(id, musteri_id, cihaz_id, ariza_aciklamasi) VALUES
  ('30000000-0000-4000-8000-000000000099', '10000000-0000-4000-8000-000000000001',
   '20000000-0000-4000-8000-000000000001', 'Deneme talebi');
UPDATE servis_talepleri SET teknisyeni_id = '10000000-0000-4000-8000-000000000002', durum = 'atandi'
  WHERE id = '30000000-0000-4000-8000-000000000099';
ROLLBACK;

\echo '--- Deneme 2 (FR-04): aynı talebe ikinci fiyat teklifi girilemez ---'
BEGIN;
INSERT INTO fiyat_teklifleri(talep_id, teknisyen_id, tutar, aciklama) VALUES
  ('30000000-0000-4000-8000-000000000005', '10000000-0000-4000-8000-000000000004', 1000, 'İkinci teklif');
ROLLBACK;

\echo '--- Deneme 3 (FR-06): kabul edilmemiş teklifte onarım başlatılamaz ---'
BEGIN;
UPDATE servis_talepleri SET durum = 'onarimda'
  WHERE id = '30000000-0000-4000-8000-000000000005';
ROLLBACK;

\echo '--- Deneme 4 (FR-03): talebe atanmamış teknisyen teklif giremez ---'
BEGIN;
INSERT INTO fiyat_teklifleri(talep_id, teknisyen_id, tutar, aciklama) VALUES
  ('30000000-0000-4000-8000-000000000003', '10000000-0000-4000-8000-000000000005', 500, 'Atanmamış teknisyen');
ROLLBACK;
