# Statik test ve inceleme kaydı

## Derste işlenen dört yöntem

Yöntem adları SE 342-02 slayt 19'daki statik test (doğrulama) listesine göre yazıldı: reviews, walkthroughs, inspections ve analiz.

| Yöntem | Hangi belge | Kim inceler | Nasıl |
| --- | --- | --- | --- |
| İnceleme (review) | Gereksinimler, UML ve ERD | Yazar dışında teknik bilgisi olan gözden geçiren ve bir kayıt tutucu | Kontrol listesiyle belgeler gereksinimlerle karşılaştırılır, bulgular yazılı kaydedilir (teknik inceleme). |
| Yürüyüş (walkthrough) | Sequence diyagramı | Yazar anlatır, dinleyiciler soru sorar | Akış adım adım anlatılır, dinleyiciler gereksinimle uyuşmayan adımları işaretler. |
| Resmi inceleme (inspection) | Gereksinim belgesi ve `schema.sql` | Moderatör, yazar ve gözden geçirenler | Giriş ve çıkış ölçütleri olan toplantıda belge satır satır okunur, kusurlar sayılır ve kaydedilir. |
| Statik analiz (static analysis) | SQL dosyaları (`schema.sql`, `seed.sql`, `queries.sql`) | Bir araç; sonucu yazar okur | SQL dosyaları çalıştırılmadan araçla taranır (ör. SQL ayrıştırıcı veya linter), sözdizimi ve adlandırma uyarıları kaydedilir. |

## Uygulanan inceleme

**Yöntem:** İnceleme (review), kontrol listeli teknik inceleme biçiminde uygulandı.

**Kapsam:** `gereksinimler.md`, `diagrams/use-case`, `diagrams/sequence`, `diagrams/erd` ve `schema.sql` çapraz kontrolü. Bulgular belgeler okunarak bulundu; B1'in etkisi ayrıca SQL denemesiyle doğrulandı.

**Gözden geçiren:** Yazar; LLM ikinci okuyucu olarak kullanıldı, bulgular yazar tarafından doğrulandı.

**Kontrol listesi:** Her FR için Use Case var mı? Sequence diyagramındaki her mesajın bir FR karşılığı var mı? Durum geçişleri FR metniyle aynı mı? NFR-01'de sayılan her ret kuralı şemada var mı? FK ve UNIQUE kararları ERD'de görünüyor mu?

## Bulgular

### B1: Teknisyen rolü kontrolü şemada yoktu

- Belge ve konum: `schema.sql`, `servis_talepleri.teknisyeni_id` (`REFERENCES kullanicilar(id)`); `gereksinimler.md` FR-02 ve NFR-01.
- Bulgu: FR-02 ve NFR-01, atamanın yalnızca rolü `teknisyen` olan kullanıcıya yapılabileceğini ve aksi hâlde atamanın veritabanında reddedileceğini söylüyor. Şemada `teknisyeni_id` sıradan bir yabancı anahtardı, rol denetimi yoktu.
- Olası etki: Talep müşteri veya servis görevlisi hesabına atanabilir; teklif ve durum geçmişi yanlış kişiye bağlanır, NFR-01 karşılanmaz.
- Kanıt (düzeltmeden önce): müşteri Mehmet Demir'e atama kabul edildi: `30000000-...0099 | atandi | Mehmet Demir | musteri`.
- Düzeltme: `teknisyen_rol_kontrolu` tetikleyicisi eklendi. Aynı deneme şimdi `Talep yalnizca teknisyen rolundeki kullaniciya atanabilir` hatasıyla reddediliyor (`negatif-ciktilari.txt`, Deneme 1).

### B2: Use Case ve Sequence diyagramları FR-05, FR-06 ve FR-07 ile uyuşmuyordu

- Belge ve konum: `diagrams/use-case` (Use Case listesi), `diagrams/sequence` (kabul ve ret dalları); `gereksinimler.md` FR-05, FR-06, FR-07.
- Bulgu: Use Case diyagramında "onarımı başlat" (FR-06) ve "onarımı tamamla, cihazı teslim et" (FR-07) yoktu. Sequence diyagramının kabul dalı, durumu müşteri kabulüyle birlikte `onarimda` yapıyordu; FR-05'e göre kabul yalnızca karar kaydıdır, onarımı teknisyen başlatır. Ret dalındaki "görevli bilgilendirildi" mesajının gereksinimi yoktu (bildirim kapsam dışı).
- Olası etki: UML ile gereksinimler tutarsız kalır; FR-06 için hangi aktörün hangi adımı yaptığı belirsizleşir, test senaryosu yanlış yazılır.
- Düzeltme: İki Use Case eklendi. Kabul dalı "karar: kabul" ve ayrı "Onarımı başlat" adımı olarak ayrıldı, bildirim mesajı kaldırıldı, mesajlara FR kimlikleri yazıldı. FR-05 ve FR-07 metinleri netleştirildi.

Aynı incelemede küçük düzeltmeler: `servis_talepleri` tablosuna iki CHECK eklendi (atanmamış talep `acik`, kapalı talepte kapanış tarihi dolu); ERD'ye tüm yabancı anahtarlar ve kardinaliteler işlendi.

## LLM kullanım kaydı

Bu teslim hazırlanırken LLM (Claude) gereksinim taslağı, diyagram kodu ve SQL için kullanıldı. Doğrulama: SQL dosyaları boş bir PostgreSQL veritabanında sırayla çalıştırıldı (0 hata); `negatif-denemeler.sql` ile 4 geçersiz işlem denendi. İlk sürümde teknisyen rolü kontrolü yoktu: Deneme 1 kabul edildi (B1), tetikleyici eklenince reddedildi. Diyagramlar FR kimlikleriyle çapraz okundu, uyuşmazlıklar düzeltildi (B2). Teslimin son hâlini ve kararları açıklama sorumluluğu öğrenciye aittir.
