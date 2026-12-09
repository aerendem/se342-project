# SE342 Vize Projesi: Teknik Servis ve Tamir Takip Sistemi

## Ekip

- Ali Eren Demireller (210706902): bireysel teslim. Gereksinimler, Jira planı, UML, ERD, SQL, statik inceleme ve sunum.

## Jira

- Proje: https://aed-proje.atlassian.net/browse/TSERV (id TSERV).
- Bütün kayıtlar (filtre görünümü): https://aed-proje.atlassian.net/issues/?filter=10034
- Yapı: 6 Epic, 6 Story, 16 Task. 28 kaydın hepsinde sorumlu (Jira'da "Eren"), öncelik ve son tarih var; FR/NFR kimlikleri 24 kayıtta hem etiket hem açıklama olarak yazılı (kapsam, statik yöntem, sunum ve teslim görevleri belirli bir gereksinime bağlı değildir).
- Story point: task'lara 1, 2, 3 veya 5 verildi; her story'nin puanı bağlı task'larının toplamıdır. Task puanları toplamı 41'dir (story puanları toplamı da 41). Aynı değerler Jira'daki iki alanda da yazılıdır: "Story point estimate" ve "Story Points".

## Veritabanı

- Motor: PostgreSQL 16.
- Çalıştırma sırası (boş veritabanında):

```sh
psql -d <veritabani> -v ON_ERROR_STOP=1 -f schema.sql
psql -d <veritabani> -v ON_ERROR_STOP=1 -f seed.sql
psql -d <veritabani> -v ON_ERROR_STOP=1 -f queries.sql
psql -d <veritabani> -f negatif-denemeler.sql   # isteğe bağlı: 4 geçersiz işlem hata vermeli
```

- Açık talep durumları: `acik`, `atandi`, `inceleniyor`, `teklif_verildi`, `onarimda`. Kapalı durumlar: `reddedildi`, `tamamlandi`.
- `seed.sql` durum geçişlerini gerçek akış sırasıyla yazar; `durum_gecmisleri` kayıtları tetikleyici ile oluşur, değişikliği yapan kişi `SET app.kullanici_id` ile iletilir.
- Durum geçmişi iki kişilik ekipler için zorunludur; bu teslimde ek olarak yapıldı (ERD, SQL ve `queries.sql` içindeki ek sorgu).

## Dosyalar

- `gereksinimler.md`: 8 işlevsel, 3 işlevsel olmayan gereksinim, kapsam ve varsayımlar.
- `diagrams/`: Use Case, Sequence, ER ve durum (state machine) diyagramları (SVG ve PNG).
- `schema.sql`, `seed.sql`, `queries.sql`: veritabanı dosyaları.
- `sorgu-ciktilari.txt`: iki zorunlu sorgunun ve durum geçmişi sorgusunun çıktısı.
- `negatif-denemeler.sql`, `negatif-ciktilari.txt`: NFR-01 doğrulaması.
- `statik-inceleme.md`: dört yöntem, uygulanan inceleme, iki bulgu, LLM kullanım kaydı.
- `sunum.pptx`: 5 slayt, konuşmacı notlarıyla.
