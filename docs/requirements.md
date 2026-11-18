# Gereksinim analizi

Sürüm 0.1 — 18 Kasım 2026. Kaynak: öğretim üyesinin başlangıç metni, Hafta 5–8 ekran görüntüsü ve kullanıcının teknoloji tercihleri. Bu belge bir paydaş görüşmesi yapıldığını veya varsayımların öğretim üyesince onaylandığını iddia etmez.

## Problem, amaç ve başarı ölçütü

Öğrenci ve danışman görüşmeleri, görevler, dosya teslimleri ve geri bildirimler farklı kanallara dağıldığında son tarih, düzeltme ve ilerleme takibi güçleşir. Sistem bu kayıtları grup/proje bağlamında tek ortamda tutar. Öğrenci kendi grubunun çalışmasını; danışman sorumlu olduğu grupların sürecini takip eder.

Başarı yalnız uygulamanın açılmasıyla ölçülmez. Her gereksinim JIRA kaydına, açık kabul kriterine, test senaryosuna ve sonunda yürütme kanıtına bağlanmalıdır. Onay gerektiren belirsizlikler ayrı karar kayıtlarında izlenir.

## Kapsam ve roller

Kapsam: en fazla iki kişilik grup, proje bilgileri, danışman eşleştirmesi, uygun görüşme saatleri, görüşme talebi/takibi, açıklamalı ve tarihli görev, dosya teslimi, onay/düzeltme ve geçmiş kayıtların korunması. İki ürün rolü vardır:

| Rol | Yapabildikleri | Erişim sınırı |
| --- | --- | --- |
| Öğrenci | Grup/proje oluşturma, görüşme talebi, görev izleme, çalışmayı başlatma, dosya teslimi, geri bildirim okuma | Kendi grubu |
| Danışman | Uygun saat belirleme, eşleştirmeyi kabul etme, görev atama, görüşme kararı, teslim inceleme | Sorumlu olduğu gruplar |

JIRA site yöneticisi ve veritabanı bakım hesabı ürün rolü değildir. Kullanıcıların danışman rolünü kendilerinin seçmesi öngörülmez. İlk hesap/rol tanıtımı geliştirme aşamasında seed ile yapılır; gerçek hesap sağlama yöntemi Q-08'de açıktır.

Kapsam dışında: notlandırma/otomatik ceza, video görüşme, üniversite OBS/SSO entegrasyonu, ödeme, sohbet, yönetici arayüzü, grup transferi, danışman değiştirme ve onay geri alma. E-posta bildirimleri ilk ürün sürümü için zorunlu kabul edilmedi; talep edilirse yeni gereksinim açılır.

## Gereksinim kataloğu

Ayrıntılı user story ve test edilebilir kabul kriterlerinin ana kaynağı [planning/catalog.ts](../planning/catalog.ts), JIRA karşılıkları [jira-links.json](../planning/jira-links.json) dosyasıdır. Aşağıdaki özet bu kayıtlarla birlikte okunur.

| Kimlik | Gereksinim | JIRA | Doğrulama |
| --- | --- | --- | --- |
| FR-01 | Hesapla giriş, rol ve oturum | [ODPT-9](https://aed-proje.atlassian.net/browse/ODPT-9) | TC-01 |
| FR-02 | Bir veya iki öğrencili grup | [ODPT-10](https://aed-proje.atlassian.net/browse/ODPT-10) | TC-02, DB-01–04 |
| FR-03 | Proje başlığı/açıklaması | [ODPT-11](https://aed-proje.atlassian.net/browse/ODPT-11) | TC-03, DB-05 |
| FR-04 | Danışman eşleştirmesi | [ODPT-12](https://aed-proje.atlassian.net/browse/ODPT-12) | TC-04, DB-06–07 |
| FR-05 | Uygun görüşme saatleri | [ODPT-13](https://aed-proje.atlassian.net/browse/ODPT-13) | TC-05, DB-08–09 |
| FR-06 | Görüşme talebi | [ODPT-14](https://aed-proje.atlassian.net/browse/ODPT-14) | TC-06, DB-10–12 |
| FR-07 | Görüşme kararı ve takip | [ODPT-15](https://aed-proje.atlassian.net/browse/ODPT-15) | TC-07, DB-13 |
| FR-08 | Açıklamalı ve tarihli görev | [ODPT-16](https://aed-proje.atlassian.net/browse/ODPT-16) | TC-08, DB-14–15 |
| FR-09 | Görev ilerlemesi | [ODPT-17](https://aed-proje.atlassian.net/browse/ODPT-17) | TC-09, DB-16 |
| FR-10 | Dosya teslimi | [ODPT-18](https://aed-proje.atlassian.net/browse/ODPT-18) | TC-10, DB-17–18 |
| FR-11 | Onay veya düzeltme kararı | [ODPT-19](https://aed-proje.atlassian.net/browse/ODPT-19) | TC-11, DB-19–20 |
| FR-12 | Sürüm ve geçmiş korunması | [ODPT-20](https://aed-proje.atlassian.net/browse/ODPT-20) | TC-12, DB-21–22 |
| FR-13 | Geç teslimin işaretlenmesi | [ODPT-21](https://aed-proje.atlassian.net/browse/ODPT-21) | TC-13, DB-23 |
| FR-14 | Öğrencinin grup sınırı | [ODPT-22](https://aed-proje.atlassian.net/browse/ODPT-22) | TC-14, DB-24–25 |
| FR-15 | Danışmanın sorumluluk sınırı | [ODPT-23](https://aed-proje.atlassian.net/browse/ODPT-23) | TC-15, DB-14/19/25 |
| NFR-01 | HTTPS, parola özeti, oturum ve deneme sınırı | [ODPT-24](https://aed-proje.atlassian.net/browse/ODPT-24) | TC-16 |
| NFR-02 | İşlem bütünlüğü ve eşzamanlılık | [ODPT-25](https://aed-proje.atlassian.net/browse/ODPT-25) | TC-17, DB-04/12/17/26 |
| NFR-03 | Referans yükte p95 < 2 s, hata < %1 | [ODPT-26](https://aed-proje.atlassian.net/browse/ODPT-26) | TC-18 |
| NFR-04 | Türkçe, klavye erişimi, uyarlanabilir ekranlar | [ODPT-27](https://aed-proje.atlassian.net/browse/ODPT-27) | TC-19 |
| NFR-05 | Yedekleme: önerilen RPO 24 saat, RTO 2 saat | [ODPT-28](https://aed-proje.atlassian.net/browse/ODPT-28) | TC-20 |

Sayısal kalite hedefleri bu aşamada öneridir; ölçülmüş başarı değildir.

## İş kuralları ve varsayımlar

Ödevde kesin belirtilen kurallar: iki ürün rolü, en fazla iki öğrenci, görev açıklaması ve son tarihi, onay/düzeltme, önceki teslim ve geri bildirimin korunması, grup ve danışman bazında erişim sınırı.

Aşağıdaki tasarım kararları uygulama/veritabanı taslağını somutlaştırır; **paydaş onayı bekler**:

| Kimlik | Önerilen kural | Açık karar kaydı |
| --- | --- | --- |
| V-01 | Bir öğrenci bir gruba katılır. İkinci öğrenci katılmayı kabul eder. Grup transferi/ayrılma ilk kapsam dışında. | [Q-01 / ODPT-29](https://aed-proje.atlassian.net/browse/ODPT-29) |
| V-02 | Bir grup bir proje ve tek danışmanla çalışır. Danışman atamasını kabul eder; sonradan değiştirme ilk kapsam dışında. | [Q-02 / ODPT-30](https://aed-proje.atlassian.net/browse/ODPT-30) |
| V-03 | Görüşme danışman onayı bekler. pending/approved talep saati tutar; cancelled/rejected serbest bırakır. | [Q-03 / ODPT-31](https://aed-proje.atlassian.net/browse/ODPT-31) |
| V-04 | Geç teslim kabul edilir, otomatik ceza uygulanmaz. Teslim anındaki son tarih korunur. | [Q-04 / ODPT-32](https://aed-proje.atlassian.net/browse/ODPT-32) |
| V-05 | İnceleme bekleyen veya onaylı teslim üzerine yeni sürüm açılamaz. Düzeltme isteği yeni sürümü mümkün kılar. | [Q-05 / ODPT-33](https://aed-proje.atlassian.net/browse/ODPT-33) |
| V-06 | Teslim başına 1–5 PDF/ZIP/DOCX, dosya başına en fazla 20 MiB. | [Q-06 / ODPT-34](https://aed-proje.atlassian.net/browse/ODPT-34) |
| V-07 | Onay ve düzeltmede geri bildirim zorunludur. Son sürümün kararı durumu belirler. | [Q-07 / ODPT-35](https://aed-proje.atlassian.net/browse/ODPT-35) |
| V-08 | Danışman başka grupları görüntülemez. Hesap sağlama, kalite hedefleri ve kabul katılımcıları görüşülecektir. | [Q-08 / ODPT-36](https://aed-proje.atlassian.net/browse/ODPT-36) |

İkinci üyenin kabulü ve danışmanın eşleştirme onayı henüz API/arayüz olarak geliştirilmedi. Veritabanında yalnız sonuçtaki üyelik/eşleşme tutulur. Bu akışlar kesinleşirse davet/onay varlıkları yeni migration ile eklenmelidir.

## Paydaş görüşmesi taslağı

Öğretim üyesi veya danışman temsilcisiyle Q-01–Q-08 kayıtları üzerinden görüşün. Her kayda katılımcı, tarih, cevap, gerekçe, etkilenen FR/TC kimlikleri ve yeni kabul kriterlerini yazın. Öğrenci temsilcilerine hangi dosyaları teslim ettiklerini, düzeltmeyi nasıl takip ettiklerini ve görüşme iptal ihtiyaçlarını sorun. Görüşme yapılmadan kayıtları “kararlaştırıldı” olarak kapatmayın.

Karar değişirse mevcut teslim geçmişi korunmalı, yeni migration ve regresyon testi hazırlanmalıdır. Örneğin onay geri alma istenirse eski `reviews` kaydını güncellemek yerine gerekçeli yeni karar olayları tasarlanmalıdır.

## Kabul ve tamamlanma

Bir gereksinim için kabul kriterleri gözden geçirildiğinde analiz tamamlanabilir; uygulama story'si bununla tamamlanmış sayılmaz. Story'nin Done olması için geliştirme, test sonucu, yetki sınırı doğrulaması ve ilgili belgeler bulunmalıdır. Kullanıcı kabulü en az iki öğrenci ve bir danışman temsilcisinin gerçekçi uçtan uca akışları yürütmesini gerektirir; bu çalışma henüz yapılmadı.

## LLM kullanım kaydı

Araç: Codex. Kullanım amaçları: ödev metninden gereksinim çıkarmak, JIRA story/kabul kriterleri hazırlamak, UML/veri modeli, TypeScript modelleri, PostgreSQL migrationları ve test taslakları üretmek.

Önemli düzeltmeler: teknoloji Python önerisinden kullanıcının isteğiyle TypeScript 7/Bun/PostgreSQL'e çevrildi; web platformu seçildi. Belirsiz iş kuralları kesin gereksinimden ayrıldı. İki kişi sınırı yarışa açık satır sayımı yerine üyelik yuvalarıyla; sürüm oluşturma görev satır kilidiyle; dosyasız teslim ertelenmiş bütünlük kısıtıyla ele alındı. Gerçek DB testleriyle teknik davranış doğrulandı; bu sonuçlar paydaş onayı veya ürün kabulü yerine kullanılmadı.

Çıktıları ekip üyeleri incelemeli, açık varsayımları paydaşlarla doğrulamalı ve tasarım kararlarını açıklayabilmelidir. Bu kayıt, öğrencilerin bu gözden geçirmeyi yaptığına dair kanıt değildir.
