# JIRA, sprintler ve GitHub çalışma akışı

## Oluşturulan proje

- Site: [aed-proje.atlassian.net](https://aed-proje.atlassian.net)
- Proje: **Öğrenci–Danışman Proje Takip Sistemi**, anahtar **ODPT**
- [Backlog / Scrum board 2](https://aed-proje.atlassian.net/jira/software/c/projects/ODPT/boards/2/backlog)
- Sprint 1: kimlik **3**, gereksinim analizi teslimleri
- Sprint 2: kimlik **37**, UML ve arayüz tasarımı
- Sprint 3: kimlik **38**, veritabanı ve MVP
- Sprint 4: kimlik **4**, proje/veritabanı temeli
- Depo: [aerendem/se342-project](https://github.com/aerendem/se342-project)

Sitede daha önce bulunan `SCRUM` örnek projesinin kayıtları değiştirilmedi. ODPT ayrı oluşturuldu. GitHub deposu çalışma alanına önceden bağlıydı; bu depoya proje içeriği ve CI eklendi.

JIRA'daki ilk 46 kayda Sprint 1 için dört inceleme görevi eklendi; toplam 50 kayıt vardır: 8 epic, 20 story (15 FR + 5 NFR), 8 paydaş karar görevi, 4 Sprint 1 inceleme işi, 8 Sprint 4 işi ve 2 analiz/test planı kaydı. Mevcut AN-01 analiz kaydı Sprint 1'e bağlandı. Her story açıklaması kullanıcı ihtiyacını, kabul kriterlerini ve test kimliklerini içerir. Kaynaklar `planning/catalog.ts`, üretilen JSON/CSV ve [gerçek JIRA anahtarları](../planning/jira-links.json) dosyasıdır.

## Epic ve backlog düzeni

| Epic | JIRA |
| --- | --- |
| Kimlik ve yetkilendirme | [ODPT-1](https://aed-proje.atlassian.net/browse/ODPT-1) |
| Grup ve proje yönetimi | [ODPT-2](https://aed-proje.atlassian.net/browse/ODPT-2) |
| Görüşme planlama | [ODPT-3](https://aed-proje.atlassian.net/browse/ODPT-3) |
| Görev takibi | [ODPT-4](https://aed-proje.atlassian.net/browse/ODPT-4) |
| Teslim ve geri bildirim | [ODPT-5](https://aed-proje.atlassian.net/browse/ODPT-5) |
| Kalite ve kullanıcı kabulü | [ODPT-6](https://aed-proje.atlassian.net/browse/ODPT-6) |
| Sprint 4: proje/veritabanı temeli | [ODPT-7](https://aed-proje.atlassian.net/browse/ODPT-7) |
| Gereksinim analizi ve paydaş kararları | [ODPT-8](https://aed-proje.atlassian.net/browse/ODPT-8) |

Gereksinim story'leri Backlog'da tutulur. Analiz belgesinin yazılmış olması, ilgili uygulama story'sinin tamamlandığı anlamına gelmez. Q-01–08 kayıtları paydaş onayı bekler; sayısal NFR hedefleri ölçülmüş kabul sonucu değildir.

## Sprint 1

Kaynak: Kullanıcının paylaştığı tam **“JIRA'da Proje Yaratımı ve Gereksinim Analizi Girişi”** yönergesi. [Sprint 1 kontrol belgesi](sprints/sprint-1.md) her beklentiyi mevcut çıktı ve JIRA kaydıyla eşleştirir.

| İş | JIRA | Sonuç |
| --- | --- | --- |
| Amaç, kapsam, roller ve LLM kullanım kaydı | [AN-01 / ODPT-45](https://aed-proje.atlassian.net/browse/ODPT-45) | Mevcut analiz belgesi kullanıldı; Done |
| İşlevsel gereksinim incelemesi | [S1-01 / ODPT-47](https://aed-proje.atlassian.net/browse/ODPT-47) | 15 FR, kabul kriterleri ve test bağlantıları doğrulandı; Done |
| İşlevsel olmayan gereksinim incelemesi | [S1-02 / ODPT-48](https://aed-proje.atlassian.net/browse/ODPT-48) | 5 NFR, önerilen hedefler ve ölçüm yöntemleri doğrulandı; Done |
| İş kuralları ve açık sorular | [S1-03 / ODPT-49](https://aed-proje.atlassian.net/browse/ODPT-49) | Kesin kurallar, varsayımlar ve Q-01–Q-08 ayrımı doğrulandı; Done |
| Backlog, test izleri ve öğretim üyesi erişimi | [S1-04 / ODPT-50](https://aed-proje.atlassian.net/browse/ODPT-50) | Story/epic ilişkileri, test kimlikleri ve salt görüntüleme izinleri doğrulandı; Done |

Beş analiz teslimi 2 Aralık 2026 tarihinde Sprint 1 altında doğrulandı. 20 ürün story'si ve 8 açık paydaş sorusu Backlog'da tutuldu. Bu görevler, ürün işlevlerinin geliştirildiği veya kullanıcı kabulünün yapıldığı anlamına gelmez.

Sprint 1'in JIRA yaşam döngüsü `future` olarak korundu; geçmiş başlangıç/bitiş tarihleri yazılmadı ve aktif Sprint 4 bu düzenlemede kapatılmadı. Teslimlerin Done olması ile sprintin başlatılıp kapatılması ayrı durumlardır.

## Sprint 2 ve 3

- Sprint 2 (epic ODPT-51): S2-01 ODPT-53, S2-02 ODPT-54, S2-03 ODPT-55, S2-04 ODPT-56, S2-05 ODPT-57, S2-06 ODPT-58 — UML/arayüz SVG ekleri ve GitHub bağlantıları yorumlarda. Ayrıntı: [sprint-2.md](sprints/sprint-2.md).
- Sprint 3 (epic ODPT-52): S3-01 ODPT-59, S3-02 ODPT-60, S3-03 ODPT-61, S3-04 ODPT-62, MVP demosu ODPT-63 — ER diyagramı, PostgreSQL şeması, testler ve çalışan uygulama. Ayrıntı: [sprint-3.md](sprints/sprint-3.md).
- İki sprint de JIRA'da `future` durumundadır (Sprint 1 ile aynı düzen); tasklar kanıtla Done yapıldı.
- Aralık 2026 düzeltmesi: Sprint 1/2/3/4 taskları ve Sprint 2/3 epiclerine öğretmen teslim tarihleri due date olarak işlendi (20.10 / 04.11 / 10.11 / 17.11; MVP 09.12). Backlog’daki ürün story’lerine tarih konulmadı; her story’ye diyagram/ekran görüntüsü bağlantılı kanıt yorumu eklendi. Q-01–Q-08’e MVP karar notu yazıldı; kayıtlar açık bırakıldı. Eklerde PNG diyagramlar ve MVP ekran görüntüleri (pano, kart detayı, danışman paneli, giriş) var.

## Sprint 4

Amaç: projenin yaratılması, PostgreSQL bağlantısı, en az modellerin hazırlanması ve GitHub entegrasyonu. Bu sprint için ekran görüntüsündeki geçmiş teslim tarihleri çalışma tarihi olarak yeniden yazılmadı; gerçek çalışma tarihi kullanılır.

| Yerel kimlik | İş | JIRA | Kanıt |
| --- | --- | --- | --- |
| S4-01 | TypeScript 7 / Bun proje temeli | [ODPT-37](https://aed-proje.atlassian.net/browse/ODPT-37) | package.json, bun.lock, typecheck |
| S4-02 | PostgreSQL şeması | [ODPT-38](https://aed-proje.atlassian.net/browse/ODPT-38) | database/migrations |
| S4-03 | Drizzle modelleri ve DB bağlantısı | [ODPT-39](https://aed-proje.atlassian.net/browse/ODPT-39) | src/db, db:check |
| S4-04 | Migration ve seed | [ODPT-40](https://aed-proje.atlassian.net/browse/ODPT-40) | Tekrarlanabilir komutlar |
| S4-05 | DB ve eşzamanlılık testleri | [ODPT-41](https://aed-proje.atlassian.net/browse/ODPT-41) | tests/database, test çıktısı |
| S4-06 | GitHub deposu ve CI | [ODPT-42](https://aed-proje.atlassian.net/browse/ODPT-42) | Depo, PR/commit ve GitHub Actions |
| S4-07 | JIRA–GitHub geliştirme bağlantısı | [ODPT-43](https://aed-proje.atlassian.net/browse/ODPT-43) | Repo bağlantısı + GitHub uygulaması + development panel doğrulaması |
| S4-08 | UML ve analiz/test belgeleri | [ODPT-44](https://aed-proje.atlassian.net/browse/ODPT-44) | docs, planning/traceability.csv |

S4-07 için yalnız bir GitHub URL'sinin JIRA'ya eklenmesi, otomatik development panel entegrasyonu olarak sayılmaz. Yetkilendirme ve senkronizasyon doğrulanana kadar bu iş açık kalmalıdır.

18 Kasım 2026 durum kaydı: Sprint 4, 18–25 Kasım tarihleriyle aktif başlatıldı. S4-01–06 ve S4-08 kanıtlarıyla Done yapıldı. [PR #1](https://github.com/aerendem/se342-project/pull/1) ve [başarılı GitHub Actions çalışması](https://github.com/aerendem/se342-project/actions/runs/44343797134) JIRA işleriyle ilişkilendirildi. GitHub for Atlassian uygulaması kuruldu; otomatik repo bağlantısı için GitHub hesabı girişi bekleniyordu. S4-07 doğrulama tamamlanana kadar açık tutuldu.

2 Aralık 2026 doğrulaması: Kullanıcı GitHub hesap bağlantısını tamamladı. PR #1 başlığına `ODPT-43` anahtarı eklendiğinde PR, JIRA development panelinde otomatik eşleşti. Sağlayıcı **GitHub for Atlassian**, depo **aerendem/se342-project** olarak doğrulandı. ODPT-37 kaydında PR, depo, dal ve commit bilgileri de görüntülendi. Kanıt ODPT-43 yorumuna eklendi ve **S4-07 / ODPT-43 Done** yapıldı. Sprint 4'ün sekiz altyapı işi tamamlandı; sprintin kapanış durumu bu işlemde değiştirilmedi.

## Öğretim üyesi erişimi

`emreolca@maltepe.edu.tr` adresi için JIRA kullanıcı/davet işlemi 18 Kasım 2026 tarihinde başarıyla döndü. E-posta teslimi veya davetin kullanıcı tarafından kabul edilmesi gözlemlenmedi.

Yalnız ODPT projesine özel izin şeması oluşturuldu. Öğretim üyesine `BROWSE_PROJECTS`, `VIEW_DEV_TOOLS` ve `VIEW_READONLY_WORKFLOW` verildi. JIRA izin kontrolü, projeyi ve geliştirme bilgisini görüntüleyebildiğini; `CREATE_ISSUES`, `EDIT_ISSUES`, `DELETE_ISSUES` ve `ADMINISTER_PROJECTS` izinlerinin bulunmadığını doğruladı. Değerlendirme için ürün içinde yönetici yetkisi verilmedi.

## Güncelleme ve izlenebilirlik

1. Story'deki kabul kriterini ve test kimliğini güncelleyin.
2. Ana kaynağı `planning/catalog.ts` üzerinde güncelleyin; `bun run jira:export` çalıştırın.
3. Gerçek JIRA kaydını aynı içerikle güncelleyin; karar gerekçesini yorum veya açıklamada koruyun.
4. Hata varsa Bug açıp FR/TC/story ile ilişkilendirin; düzeltme ve yeniden test kanıtını ekleyin.
5. GitHub commit/PR başlığında gerçek anahtar kullanın: örneğin `ODPT-39: veritabanı modelleri ve bağlantısı`.

Mevcut çalışma alanı dalı kullanıcının talimatı gereği yeniden adlandırılmadı. Yeni bir dal açıldığında `ODPT-39-db-models` gibi anahtar içeren ad kullanılabilir.

Kabul kriteri yazılmış ve anlaşılır olmalı, bağımlılıklar bilinmeli, açık varsayım varsa belirtilmeli: bu Ready koşuludur. Kod gözden geçirilmeli, ilgili testler geçmeli, izlenebilirlik ve kanıt eklenmeli: bu Done koşuludur. Ürün story'leri ve UAT, yalnız altyapı testleri geçti diye Done yapılmaz.

## CSV yedeği

`planning/jira-import.csv` UTF-8 BOM, tırnaklı çok satırlı açıklamalar, içe aktarım kimliği ve Parent sütunu içerir. Gerçek JIRA kayıtları zaten oluşturulduğundan bu dosyayı ODPT'ye yeniden yüklemek mükerrer kayıt oluşturur.

Başka bir boş projeye taşırken [Atlassian CSV rehberindeki](https://support.atlassian.com/jira-cloud-administration/docs/import-data-from-a-csv-file/) alan eşleştirmesini kullanın: Work item ID, Work type, Summary, Description, Parent, Labels. Ebeveyn satırları çocuklardan önce gelir. Sprint ve GitHub uygulama bağlantısı CSV tarafından otomatik kurulmaz; JIRA'da ayrıca yapılandırılır.
