# Sprint 1 — Gereksinim analizi ve JIRA Backlog

Kaynak: Kullanıcının paylaştığı **“JIRA'da Proje Yaratımı ve Gereksinim Analizi Girişi”** başlıklı öğretim üyesi yönergesinin tam metni. Yönergedeki teslim tarihi 20 Ekim 2026 23.59 (UTC+3), bu sprint düzenlemesinin kayıt tarihi 2 Aralık 2026'dır. Gerçek JIRA işlem tarihleri korunur.

## Amaç ve teslim sınırı

Bu aşamanın teslimi gereksinim analizi ve JIRA kayıtlarıdır. Öğretim üyesi kayıtları JIRA üzerinden inceleyecektir; LMS alanına dosya yüklenmesi istenmemiştir. Analiz görevlerinin tamamlanması, uygulamadaki ürün işlevlerinin geliştirilmesi veya kullanıcı kabulünün yapılması anlamına gelmez.

Problem: görüşmelerin, görevlerin, teslimlerin ve geri bildirimlerin farklı kanallara dağılması. Amaç: iki kişiye kadar öğrenci gruplarının danışmanlarıyla yürüttüğü proje sürecini tek ortamdan izlemek.

Roller: öğrenci ve danışman. Kapsam: grup/proje, danışman eşleştirmesi, görüşme, görev, teslim ve geri bildirim geçmişi, grup bazında yetkilendirme. Ayrıntılar [gereksinim analizindedir](../requirements.md).

## Yönergeye karşılık gelen teslimler

| Öğretim üyesinin beklentisi | Hazırlanan çıktı | JIRA / doğrulama |
| --- | --- | --- |
| Amaç, kapsam ve roller | Gereksinim analizi; iki rol ve erişim sınırları | Mevcut AN-01 / ODPT-45 kaydı Sprint 1'e alınır |
| İşlevsel gereksinimler | FR-01–FR-15; kullanıcı ihtiyacı ve kabul kriterleri | S1-01; ürün story'leri ODPT-9–ODPT-23 |
| İşlevsel olmayan gereksinimler | NFR-01–NFR-05; ölçüm yöntemi ve önerilen hedefler | S1-02; ürün story'leri ODPT-24–ODPT-28 |
| İş kuralları ve belirsiz noktalar | Kesin kurallar, V-01–V-08 varsayımları, Q-01–Q-08 soruları | S1-03; ODPT-29–ODPT-36 karar kayıtları |
| Gereksinimleri JIRA Backlog'a girme | 8 epic, 20 story, kabul kriterleri ve test kimlikleri | S1-04; ODPT Backlog ve story açıklamaları |
| Her gereksinimin nasıl sınanacağı | TC-01–TC-20 taslağı ve ilgili DB testleri | [Test planı](../testing.md), [izlenebilirlik CSV](../../planning/traceability.csv) |
| Öğretim üyesini davet etme ve görüntüleme yetkisi | Önceki davet kaydı ve projeye özel görüntüleme izinleri | S1-04; JIRA izin kontrolü |
| LLM kullanımını belgeleme | Araç, amaç, önemli düzeltmeler ve doğrulama durumu | AN-01; [gereksinim analizinin LLM bölümü](../requirements.md#llm-kullanım-kaydı) |

S1-01–S1-04 inceleme görevleri, önceden hazırlanan analiz çıktılarının öğretim üyesinin yönergesiyle karşılaştırılmasını kaydeder. Amaç/kapsam/rol belgesi için mevcut ODPT-45 yeniden kullanıldı; aynı belge için ikinci bir analiz kaydı açılmadı. Gerçek anahtarlar [jira-links.json](../../planning/jira-links.json) dosyasında tutulur.

2 Aralık 2026 doğrulamasında [ODPT-45](https://aed-proje.atlassian.net/browse/ODPT-45) ve [ODPT-47](https://aed-proje.atlassian.net/browse/ODPT-47), [ODPT-48](https://aed-proje.atlassian.net/browse/ODPT-48), [ODPT-49](https://aed-proje.atlassian.net/browse/ODPT-49), [ODPT-50](https://aed-proje.atlassian.net/browse/ODPT-50) Sprint 1'e bağlandı; beşinin de durumu Done olarak doğrulandı.

## Test edilebilir gereksinim örneği

**FR-02 — En fazla iki öğrencili grup**

- Verilen: İki öğrencisi bulunan bir grup vardır.
- Ne zaman: Üçüncü öğrenciyi gruba ekleme girişimi yapılır.
- O zaman: İşlem reddedilir, mevcut iki üyelik korunur ve kullanıcıya neden açıklanır.
- Sistem testi: TC-02. DB doğrulaması: DB-01–DB-04.

Bu eşleştirme bir gereksinimin nasıl sınanacağını açıklar. Öğrenci arayüzünün çalıştığına dair kullanıcı kabulü olarak raporlanmaz.

## Öğretim üyesi erişimi ve kontrol yöntemi

Adres: `emreolca@maltepe.edu.tr`. Önceki kullanıcı/davet işlemi 18 Kasım 2026'da kaydedildi. 2 Aralık 2026 JIRA kontrolünde ODPT projesi için `BROWSE_PROJECTS` izni bulundu; `CREATE_ISSUES`, `EDIT_ISSUES`, `DELETE_ISSUES` ve `ADMINISTER_PROJECTS` izinleri bulunmadı. Yeni veya yinelenen davet gönderilmedi. Bu izin kontrolü, öğretim üyesinin e-postayı açtığını veya kayıtları incelediğini göstermez.

JIRA board filtresi ODPT projesiyle paylaşılmıştır. Öğretim üyesi proje kayıtlarına erişerek inceleme yapabilir. Kabul kriterleri story açıklamalarında; analiz ve test planı metinleri ODPT-45 ve ODPT-46 içinde de bulunur.

## Açık kararlar ve sonraki sprintler

Q-01–Q-08 kayıtları paydaş cevapları beklediğinden açık tutulur. İnceleme görevinin tamamlanması, bu kararların onaylandığı anlamına gelmez. NFR sayısal hedefleri öneridir; yük, güvenlik, erişilebilirlik ve kullanıcı kabul testleri henüz yürütülmemiştir.

Sprint 2 için UML/tasarım, Sprint 3 için veritabanı başlıkları ekran görüntüsünde bulunmaktadır. Bu iki sprintin ayrıntılı öğretim üyesi yönergelerini kullanıcı ayrıca sağlayacaktır. Mevcut [tasarım belgesi](../design.md), SQL migrationları ve DB testleri bu yönergeler geldiğinde karşılaştırılacak kaynaklardır; bu belgeyle Sprint 2/3 kapsamı kesinleştirilmez.

## JIRA kayıt yöntemi

Mevcut, boş `ODPT Sprint 1` kaydı kullanılarak adı `Sprint 1` olarak düzenlendi (kimlik 3). AN-01 ve dört analiz inceleme görevi Sprint 1'e bağlandı; ürün story'leri ve açık karar kayıtları Backlog'da kaldı. Tamamlanma kanıtı inceleme görevlerine eklendi. Sprintin JIRA yaşam döngüsü `future` olarak korundu; başlangıç/bitiş/kapanış için geçmiş tarih üretilmedi. Sprint yaşam döngüsü ile teslimlerin tamamlanma durumu ayrı kaydedildi.
