-- Sorgu 1: Seçilen teknisyene (ali.teknisyen@ornek.com) atanmış açık servis talepleri.
-- Açık durumlar: acik, atandi, inceleniyor, teklif_verildi, onarimda.
\echo '--- Sorgu 1: Seçilen teknisyene atanmış açık servis talepleri ---'
SELECT t.id AS talep_id, k.ad_soyad AS musteri, c.tur, c.marka_model, t.durum, t.acilis_tarihi
FROM servis_talepleri t
JOIN cihazlar c ON c.id = t.cihaz_id
JOIN kullanicilar k ON k.id = t.musteri_id
JOIN kullanicilar tek ON tek.id = t.teknisyeni_id
WHERE tek.eposta = 'ali.teknisyen@ornek.com'
  AND t.durum IN ('acik', 'atandi', 'inceleniyor', 'teklif_verildi', 'onarimda')
ORDER BY t.acilis_tarihi, t.id;

-- Sorgu 2: Müşteri kararı bekleyen fiyat teklifleri.
\echo '--- Sorgu 2: Müşteri kararı bekleyen fiyat teklifleri ---'
SELECT f.id AS teklif_id, t.id AS talep_id, k.ad_soyad AS musteri, tek.ad_soyad AS teknisyen,
       f.tutar, f.olusturma_tarihi
FROM fiyat_teklifleri f
JOIN servis_talepleri t ON t.id = f.talep_id
JOIN kullanicilar k ON k.id = t.musteri_id
JOIN kullanicilar tek ON tek.id = f.teknisyen_id
WHERE f.musteri_karari = 'bekliyor'
ORDER BY f.olusturma_tarihi, f.id;

-- Ek sorgu (iki kişilik ekipler için zorunlu kapsam): bir talebin durum geçmişi, kronolojik.
\echo '--- Ek sorgu: Talep 1 durum geçmişi (kronolojik) ---'
SELECT g.id, g.onceki_durum, g.yeni_durum, u.ad_soyad AS degistiren, u.rol, g.zaman
FROM durum_gecmisleri g
JOIN kullanicilar u ON u.id = g.degistiren_id
WHERE g.talep_id = '30000000-0000-4000-8000-000000000001'
ORDER BY g.id;
