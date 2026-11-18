# Test tasarımı ve doğrulama kaydı

Gereksinimler [analizde](requirements.md), otomatik eşleştirme [traceability.csv](../planning/traceability.csv), JIRA test planı [ODPT-46](https://aed-proje.atlassian.net/browse/ODPT-46) kaydındadır.

## Yaklaşım ve test seviyeleri

Her story kabul kriteriyle birlikte test edilir. İş kuralları DB entegrasyon seviyesinde; oturum, grup yetkisi ve dosya akışları API/sistem seviyesinde; kullanılabilirlik ise temsilci kullanıcılarla doğrulanır. Bir katmanda geçen test başka katmanın tamamlandığı anlamına gelmez.

- Birim/plan kontrolü: yerel kimliklerin, epic bağlantılarının ve gereksinim/test izlerinin tutarlılığı.
- Entegrasyon: gerçek PostgreSQL üzerinde PK/FK/CHECK/UNIQUE/exclusion, tetikleyici, migration ve ORM bağlantısı.
- Sistem: ileride girişten teslim incelemesine kadar API ve web arayüzü, yetkisiz doğrudan kaynak erişimi ve dosya indirme.
- Regresyon: hata düzeltmesinden sonra ilgili test, yetkilendirme ve teslim geçmişi testleri; CI'da tüm otomatik testler.
- Kullanıcı kabulü: iki öğrenci ve bir danışman temsilcisiyle temel proje akışı; katılımcıların ve tarihin paydaşla kesinleştirilmesi gerekir.

## Ortam ve test verileri

Bun 1.4.4, TypeScript 7.0.2, PostgreSQL 16.14 (yerel macOS). CI PostgreSQL 16 konteyneri kullanır. Test veritabanı `proje_takip_test` adındadır; komut `_test` ile bitmeyen DB adını reddeder. Teste özel iki danışman, dört öğrenci, iki grup, bir görev ve bir uygun saat oluşturulur. UUID ve e-posta değerleri sentetiktir.

Çoğu senaryo işlem içinde çalışıp geri alınır. Eşzamanlılık ve ORM testi, bağlantılar arası görünürlük gerektiğinden sentetik fixture'ı test DB'sine commit eder. Tekrar çalıştırma farklı UUID üretir; bu kayıtlar uygulama DB'sini etkilemez. Otomatik testler tablo veya veritabanı silmez.

Sınır verileri: grup üye sayısı 1/2/3; dosya 0/1/20971520/20971521 bayt; dosya sırası 1/5/6; boş ve yalnız boşluk açıklamalar; eşit veya ters görüşme zamanları; bitişe eşit başlayan saat; son tarihten önce/eşit/sonra teslim; grup A/B ve danışman A/B. Gerçek dosya imzası testleri API geliştirilince hazırlanacaktır.

## Sistem testi taslağı

Aşağıdaki TC testlerinin tamamı **taslak / yürütülmedi** durumundadır. DB testleri ilgili kuralların bir bölümünü ayrıca doğrular.

| Test / gereksinim | Ön koşul ve veri | Adımlar | Beklenen sonuç |
| --- | --- | --- | --- |
| TC-01 / FR-01 | Parolalı öğrenci, parolalı danışman, parolasız seed hesabı | Doğru/yanlış/olmayan hesapla giriş; seed hesabıyla giriş; çıkış sonrası eski oturumla çağrı | Yalnız doğru giriş başarılı; genel hata mesajı; seed hesabı reddedilir; eski oturum 401 |
| TC-02 / FR-02 | Grupsuz S1/S2/S3 | S1 grup açar; S2 daveti kabul eder; S3 eklenmeye çalışır; S2 başka gruba katılır | 1–2 üyelik kabul; üçüncü öğrenci ve ikinci grup üyeliği reddedilir; başarısız işlem veri değiştirmez |
| TC-03 / FR-03 | S1 grup A üyesi | Geçerli başlık/açıklama kaydet; yeniden oku; boş alan ve ikinci proje dene | Bilgiler korunur; boş alanlar ve ikinci proje reddedilir |
| TC-04 / FR-04 | Grup A danışmansız, D1 danışman | D1 eşleşmeyi kabul eder; gruplarını listeler; danışman yerine öğrenci kimliği dene | Grup D1 listesinde görünür; öğrenci danışman olamaz; onaysız eşleştirme akışı geliştirilirken ayrıntılandırılır |
| TC-05 / FR-05 | D1 ve D2 | D1 10:00–10:30 saatini açar; 10:15–10:45 ve ters aralık dener; 10:30–11:00 açar; D2 aynı saati açar | D1 çakışması/ters aralık reddedilir; komşu aralık ve D2 saati kabul edilir |
| TC-06 / FR-06 | Grup A/D1, boş gelecek saat | A öğrencisi talep açar; iki oturum aynı anda talep yollar; geçmiş saat ve D2 saati denenir | Tek aktif pending talep; geçmiş veya başka danışmanın saati reddedilir |
| TC-07 / FR-07 | pending görüşme | D1 onaylar; öğrenci sonucu okur; iptal edilir; eski kayıt yeniden açılmaya çalışılır | approved/cancelled görünür; geçmiş korunur; eski kayıt etkinleşmez; boşalan saat yeniden seçilebilir |
| TC-08 / FR-08 | D1/grup A, D2/grup B | D1 açıklama ve gelecek tarihli görev açar; D2 A'ya görev atar; boş açıklama ve geçmiş tarih denenir | Doğru görev A'ya görünür; D2 ve geçersiz alanlar reddedilir |
| TC-09 / FR-09 | A'ya görev atanmış | Öğrenci başlatır, teslim eder; D1 düzeltme ister; öğrenci yeni sürüm verir; D1 onaylar | in_progress → submitted → revision_requested → submitted → approved sırası görünür |
| TC-10 / FR-10 | A öğrencisi, izin verilen gerçek örnek dosyalar | 1 ve 5 dosya yükle; 0/6 dosya, 0 bayt, 20 MiB ve +1 bayt, MIME sahteciliği dene | Yalnız kabul edilen içerik/sınırlar kaydolur; DB/nesne deposunda kısmi teslim kalmaz |
| TC-11 / FR-11 | A'nın son teslimi | D1 açıklamayla onay/düzeltme verir; boş açıklama, ikinci karar ve D2 kararı denenir | Tek yetkili karar; boş, yinelenen veya başka danışmanın kararı reddedilir |
| TC-12 / FR-12 | v1 teslimi ve düzeltme kararı | v2 yükle; v1 dosya ve geri bildirimi oku; geçmişi güncelle/sil; onaydan sonra v3 dene | v1 korunur, v2 ayrıdır; geçmiş değişmez; onaylı teslimde yeni sürüm engellenir |
| TC-13 / FR-13 | Sabitlenebilir sunucu saati ve son tarih T | T−1 ms, T, T+1 ms anlarında teslim et; sonra görev tarihini değiştir | Sırasıyla geç değil/geç değil/geç; eski son tarih ve geçlik bilgisi değişmez |
| TC-14 / FR-14 | A ve B öğrencileri | A oturumuyla B proje/görev/görüşme/teslim kimliklerini listele, GET/PATCH/DELETE/indirme dene | Liste B verisi içermez; doğrudan çağrılar 404; B verisi değişmez |
| TC-15 / FR-15 | D1/A ve D2/B | D1 ile B'nin görev/teslim/görüşmesini oku veya değiştir; istek gövdesinde D2 kimliği gönder | Başka grubun verisi açılmaz; aktör oturumdan alınır; sahte kimlik yetki vermez |
| TC-16 / NFR-01 | HTTPS test ortamı, oturum/giriş endpointleri | Cookie bayraklarını incele; çıkış/CSRF/SQL enjeksiyonu dene; 15 dakikada 11 yanlış giriş yap | Güvenli cookie/HTTPS; çıkmış oturum ve uygunsuz istek reddi; veri sızmaması; sınır sonrası 429 |
| TC-17 / NFR-02 | Ayrı DB bağlantıları, hata enjekte edilebilir dosya deposu | Eşzamanlı üyelik/görüşme/sürüm; ikinci dosyada hata; migration/seed tekrarını dene | Kısıtlar korunur; kısmi teslim/nesne kalmaz; migration tekrarı veriyi korur |
| TC-18 / NFR-03 | 2 CPU/4 GB, 10000 görev, 100 eşzamanlı kullanıcı | Isınma sonrası 10 dakika listeleme yükü; p95 ve hata oranını ölç | Dosya aktarımı hariç p95 < 2 saniye, hata < %1; gerçek ölçüm raporlanır |
| TC-19 / NFR-04 | 360/1280 px, klavye ve ekran okuyucu | Giriş, görüşme talebi ve teslim akışını klavyeyle tamamla; hata durumlarını gözle | Türkçe etiket, odak ve okunabilir hata; yatay taşma yok; temsilciler temel akışları tamamlar |
| TC-20 / NFR-05 | DB+dosya yedeği, boş izole geri yükleme ortamı | Yedeği al; izole ortama yükle; kayıt ve SHA-256 örneklerini karşılaştır; süreyi ölç | En fazla 24 saat veri kaybı hedefi, en fazla 2 saat geri yükleme; örnek veriler/nesneler eşleşir |

## Otomatik DB testleri

[integrity.test.ts](../tests/database/integrity.test.ts) içindeki DB-01–DB-26 gerçek PostgreSQL'e sorgu gönderir. DB-04 iki ayrı işlemle aynı üyelik yuvasını; DB-12 aynı görüşme saatini eşzamanlı talep eder. Bunlar sıradan ardışık negatif testlere ek olarak yarış koşulunu sınar.

| Kimlikler | Kapsam |
| --- | --- |
| DB-01–04 | Bir/iki üye, üçüncü üyeyi engelleme, tek grup ve eşzamanlı sınır |
| DB-05–07 | Tek proje, zorunlu alanlar, rol/eşleşme ve danışmansız görev |
| DB-08–13 | Zaman sırası, aralık çakışması, uygun danışman, aktif talep benzersizliği ve yaşam döngüsü |
| DB-14–16 | Görev danışmanı, açıklama/tarih ve son sürümden durum üretimi |
| DB-17–18 | Dosyasız teslimin atomik reddi, boyut ve dosya sırası sınırları |
| DB-19–22 | Yetkili tek karar, zorunlu geri bildirim, sürüm/geçmiş ve onay kilidi |
| DB-23–25 | Geçlik kopyası, yabancı grup tesliminin reddi ve erişim sorgu yardımcısı |
| DB-26 | Migration tekrarı ve Drizzle ile gerçek model sorgusu |

DB-25 yalnız SQL yardımcı fonksiyonunu sınar; henüz API/RLS güvenlik testi değildir. Dosya içerik türü, tam 5 dosya akışı, son tarihe tam eşit zaman, eşzamanlı teslim sürümü, bakım hesabının sınırlanması ve yedekten dönme bu otomatik grubun kanıtladığı davranışlar arasında değildir.

## İlk yürütme kaydı

Tarih: 18 Kasım 2026. Ortam: macOS arm64, Bun 1.4.4, TypeScript 7.0.2, PostgreSQL 16.14. Sürüm: bu dalın Sprint 4 temel uygulaması; GitHub'a gönderildiğinde commit/PR bağlantısı JIRA işlerine eklenir.

| Kontrol | Sonuç |
| --- | --- |
| `bun run typecheck` | Geçti |
| `bun test tests/unit` | 3 geçti, 0 kaldı |
| `bun run test:db` | 26 geçti, 0 kaldı |
| Migration ve seed'in tekrar çalıştırılması | Geçti; tekrar sonrası 6 kullanıcı ve 2 proje korundu, yinelenme olmadı |
| ORM üzerinden örnek projeleri okuma | Geçti; iki proje okundu |
| API `/health` | Geçti; HTTP 200, status=ok, database=postgresql |
| Sistem / yük / güvenlik / UAT | Yürütülmedi; yukarıdaki TC taslakları |

Geçen DB testleri ürünün bittiğini göstermez. Özellikle FR-01/14/15 ve NFR-01 için oturum/API/indirme kontrolleri henüz geliştirilmedi.

## Hata ve regresyon kaydı şablonu

```text
Başlık: [gereksinim] somut başarısız davranış
Ortam / commit / test verisi:
Ön koşul:
Yeniden üretme: 1... 2... 3...
Beklenen sonuç:
Gerçekleşen sonuç:
Önem / öncelik:
Kanıt (kişisel veri/parola içermeyen ekran veya log):
İlgili FR, TC ve story:
Düzeltme commit'i:
Yeniden test sonucu ve tarihi:
Regresyon testleri:
```

Hata için To Do → In Progress → Review/Test → Done akışı kullanılır. Bulunmamış bir hata veya yapılmamış bir yeniden test kaydı oluşturulmaz. İşin Done olması kabul kriterlerinin kanıtla karşılanmasını gerektirir.

## Kullanıcı kabulü taslağı

UAT-01: İki öğrenci grup/proje oluşturur ve danışmanla eşleşir. Danışman saat açar; öğrenci talep eder; danışman onaylar. Danışman görev atar; öğrenci teslim eder; danışman düzeltme ister; öğrenci yeni sürüm verir; danışman onaylar. Her adımda grubun diğer üyesi aynı güncel veriyi görür, eski dosyalar/geri bildirimler korunur.

UAT-02: İkinci grup ve danışman, birinci grubun kayıtlarını açmaya çalışır. Kayıtların listelenmediği, doğrudan bağlantı ve dosya indirmeyle de erişilemediği doğrulanır.

Kabul koşulu önerisi: tüm zorunlu kabul kriterleri geçti; kritik/yüksek açık hata yok; iki rol temsilcisi sonuçları onayladı; kalan küçük sorunlar açıkça listelendi. Katılımcı, tarih, sürüm ve imzalı/elektronik kabul kaydı henüz yoktur.
