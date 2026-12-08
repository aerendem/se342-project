# Sprint 2 — UML diyagramları, arayüz tasarımı ve JIRA düzenleme

Kaynak: Öğretim üyesi başlığı **“UML Diagrams and Reorganize JIRA”** (son teslim 4.11.2026 23:59) ve derste iletilen ek kural: UML diyagramları ve arayüz tasarımı, ilgili JIRA task/story kaydına **yorum olarak** SVG/PNG dosyası ve/veya bağlantı ile eklenmelidir.

## Teslimler ve JIRA eşleştirmesi

Her diyagram hem repoda hem ilgili JIRA taskına ek (attachment) ve yoruma GitHub bağlantısı olarak konur.

| İş | Diyagram | İlgili gereksinim/story | JIRA kaydı |
| --- | --- | --- | --- |
| S2-01 Kullanım senaryosu | [use-case.svg](../diagrams/use-case.svg) · [use-case.png](../diagrams/use-case.png) | FR-01–FR-15 (roller) | (JIRA kaydı eklendiğinde buraya anahtar yazılır) |
| S2-02 Sınıf diyagramı | [class-diagram.svg](../diagrams/class-diagram.svg) · [class-diagram.png](../diagrams/class-diagram.png) | FR-02–FR-15 (veri modeli) | (JIRA kaydı eklendiğinde buraya anahtar yazılır) |
| S2-03 Durum diyagramları | [state-diagrams.svg](../diagrams/state-diagrams.svg) · [state-diagrams.png](../diagrams/state-diagrams.png) | FR-07, FR-09, FR-11 | (JIRA kaydı eklendiğinde buraya anahtar yazılır) |
| S2-04 Sıralama diyagramı | [sequence-diagram.svg](../diagrams/sequence-diagram.svg) · [sequence-diagram.png](../diagrams/sequence-diagram.png) | FR-10, FR-11, FR-12 | (JIRA kaydı eklendiğinde buraya anahtar yazılır) |
| S2-05 Öğrenci arayüzü | [ui-student.svg](../diagrams/ui-student.svg) · [ui-student.png](../diagrams/ui-student.png) | FR-02, FR-06, FR-09, FR-10 | (JIRA kaydı eklendiğinde buraya anahtar yazılır) |
| S2-06 Danışman arayüzü | [ui-advisor.svg](../diagrams/ui-advisor.svg) · [ui-advisor.png](../diagrams/ui-advisor.png) | FR-05, FR-07, FR-08, FR-11 | (JIRA kaydı eklendiğinde buraya anahtar yazılır) |

Metin (Mermaid) kaynakları [tasarım belgesindedir](../design.md); SVG/PNG dosyaları aynı akışların sunum kopyalarıdır. Diyagramlar çalışan MVP'nin alan adlarıyla birebir aynıdır (`pending/approved/rejected/cancelled`, `todo/in_progress/submitted/revision_requested/approved`).

## Arayüz tasarımı kararı

Figma hesabı gerekmeden aynı işlevi gören yol seçildi: arayüz ekranları SVG/PNG mockup olarak hazırlandı ve JIRA taskına ek + bağlantı ile verildi. Gerçek uygulama tek sayfalı, frameworksüz HTML'dir (`src/page.ts`); mockuplardaki ekranlar (giriş, öğrenci paneli, danışman paneli) MVP'de aynen çalışır. Sınavda ekran görüntüsü yerine canlı uygulama gösterilir.

## JIRA düzenleme

- Yeni epic: **Sprint 2: UML ve arayüz tasarımı**; altı tasarım taskı bu epic altında Sprint 2'ye alındı.
- Ürün story'leri (ODPT-9–ODPT-28) Backlog'da kalmaya devam eder; diyagramlar ilgili story'lere de yorumla bağlanır.
- Sprint 1 ve Sprint 4 kayıtları değiştirilmez.

## Kabul

- Her taskta diyagram eki ve GitHub bağlantısı yorumu vardır.
- SVG'ler geçerli XML'dir; PNG'ler aynı dosyalardan üretilmiştir.
- Diyagramdaki durum/ilişki adları migration ve kodla çelişmez (bkz. Sprint 3).
