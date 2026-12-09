-- Teknik Servis ve Tamir Takip Sistemi: şema (PostgreSQL 16)
-- Boş veritabanında çalıştırılır: psql -d <db> -f schema.sql

CREATE TABLE kullanicilar (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ad_soyad text NOT NULL CHECK (length(trim(ad_soyad)) BETWEEN 1 AND 100),
  eposta text NOT NULL UNIQUE CHECK (eposta = lower(eposta) AND eposta LIKE '%@%.%'),
  rol text NOT NULL CHECK (rol IN ('musteri', 'servis_gorevlisi', 'teknisyen')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE cihazlar (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  musteri_id uuid NOT NULL REFERENCES kullanicilar(id) ON DELETE RESTRICT,
  tur text NOT NULL CHECK (length(trim(tur)) BETWEEN 1 AND 80),
  marka_model text NOT NULL CHECK (length(trim(marka_model)) BETWEEN 1 AND 120),
  seri_no text,
  UNIQUE (id, musteri_id)
);

CREATE TABLE servis_talepleri (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  musteri_id uuid NOT NULL,
  cihaz_id uuid NOT NULL,
  teknisyeni_id uuid REFERENCES kullanicilar(id) ON DELETE RESTRICT,
  durum text NOT NULL DEFAULT 'acik' CHECK (durum IN
    ('acik', 'atandi', 'inceleniyor', 'teklif_verildi', 'onarimda', 'reddedildi', 'tamamlandi')),
  ariza_aciklamasi text NOT NULL CHECK (length(trim(ariza_aciklamasi)) BETWEEN 1 AND 2000),
  acilis_tarihi timestamptz NOT NULL DEFAULT now(),
  kapanis_tarihi timestamptz,
  FOREIGN KEY (cihaz_id, musteri_id) REFERENCES cihazlar(id, musteri_id) ON DELETE RESTRICT,
  UNIQUE (id, musteri_id),
  UNIQUE (id, teknisyeni_id),
  -- Atanmamış talep 'acik' durumundadır; atanınca teknisyen dolu olur (FR-02).
  CHECK ((durum = 'acik') = (teknisyeni_id IS NULL)),
  -- Kapalı durumda kapanış tarihi dolu, açık durumda boştur (FR-05, FR-07).
  CHECK ((durum IN ('reddedildi', 'tamamlandi')) = (kapanis_tarihi IS NOT NULL))
);
CREATE INDEX talepler_teknisyen_durum_idx ON servis_talepleri(teknisyeni_id, durum);
CREATE INDEX talepler_musteri_idx ON servis_talepleri(musteri_id, acilis_tarihi);

-- Talep başına tek fiyat teklifi: müşterinin kararı tek kayıtta tutulur.
CREATE TABLE fiyat_teklifleri (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  talep_id uuid NOT NULL UNIQUE,
  teknisyen_id uuid NOT NULL,
  tutar numeric(10,2) NOT NULL CHECK (tutar > 0),
  aciklama text NOT NULL CHECK (length(trim(aciklama)) BETWEEN 1 AND 2000),
  olusturma_tarihi timestamptz NOT NULL DEFAULT now(),
  musteri_karari text NOT NULL DEFAULT 'bekliyor' CHECK (musteri_karari IN ('bekliyor', 'kabul', 'ret')),
  karar_tarihi timestamptz,
  FOREIGN KEY (talep_id, teknisyen_id) REFERENCES servis_talepleri(id, teknisyeni_id) ON DELETE RESTRICT,
  CHECK ((musteri_karari = 'bekliyor') = (karar_tarihi IS NULL))
);
CREATE INDEX teklifler_karar_idx ON fiyat_teklifleri(musteri_karari, olusturma_tarihi);

-- Durum geçmişi (iki kişilik ekipler için zorunlu kapsam):
-- her durum değişikliğinde talep, önceki/yeni durum, değişikliği yapan kişi ve zaman tutulur.
CREATE TABLE durum_gecmisleri (
  id bigserial PRIMARY KEY,
  talep_id uuid NOT NULL REFERENCES servis_talepleri(id) ON DELETE RESTRICT,
  onceki_durum text,
  yeni_durum text NOT NULL,
  degistiren_id uuid NOT NULL REFERENCES kullanicilar(id) ON DELETE RESTRICT,
  zaman timestamptz NOT NULL DEFAULT now(),
  aciklama text
);
CREATE INDEX gecmis_talep_zaman_idx ON durum_gecmisleri(talep_id, id);

-- Kural: Teklif kabul edilmeden onarım başlayamaz.
CREATE FUNCTION onarim_kabul_kontrolu() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.durum = 'onarimda' AND NOT EXISTS (
    SELECT 1 FROM fiyat_teklifleri
    WHERE talep_id = NEW.id AND musteri_karari = 'kabul'
  ) THEN
    RAISE EXCEPTION 'Teklif kabul edilmeden onarim baslayamaz' USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER talep_onarim_kontrolu BEFORE UPDATE OF durum ON servis_talepleri
  FOR EACH ROW EXECUTE FUNCTION onarim_kabul_kontrolu();

-- Kural: Talep yalnızca teknisyen rolündeki kullanıcıya atanır (FR-02, NFR-01).
CREATE FUNCTION teknisyen_rol_kontrolu() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.teknisyeni_id IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM kullanicilar WHERE id = NEW.teknisyeni_id AND rol = 'teknisyen'
  ) THEN
    RAISE EXCEPTION 'Talep yalnizca teknisyen rolundeki kullaniciya atanabilir' USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER talep_teknisyen_rolu BEFORE INSERT OR UPDATE OF teknisyeni_id ON servis_talepleri
  FOR EACH ROW EXECUTE FUNCTION teknisyen_rol_kontrolu();

-- Durum değişimini geçmişe yazan tetikleyici.
-- Değişikliği yapan kişi, uygulama tarafından SET app.kullanici_id ile verilir;
-- verilmezse talep sahibi/teknisyen kullanılır (demo ve seed kolaylığı).
CREATE FUNCTION durum_gecmisi_yaz() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE actor uuid;
BEGIN
  actor := NULLIF(current_setting('app.kullanici_id', true), '')::uuid;
  INSERT INTO durum_gecmisleri(talep_id, onceki_durum, yeni_durum, degistiren_id)
  VALUES (NEW.id,
          CASE WHEN TG_OP = 'INSERT' THEN NULL ELSE OLD.durum END,
          NEW.durum,
          COALESCE(actor, NEW.teknisyeni_id, NEW.musteri_id));
  RETURN NEW;
END $$;
CREATE TRIGGER talep_durum_gecmisi AFTER INSERT OR UPDATE OF durum ON servis_talepleri
  FOR EACH ROW EXECUTE FUNCTION durum_gecmisi_yaz();
