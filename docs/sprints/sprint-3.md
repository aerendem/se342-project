# Sprint 3 — Veritabanı yaratılması

Kaynak: Öğretim üyesi başlığı **“Veritabanı Yaratılması”** (son teslim 10.11.2026 23:59). Veritabanı: **PostgreSQL 16**. Diyagramlar ilgili JIRA taskına ek ve yorum bağlantısı olarak konur (Sprint 2 kuralı).

## Teslimler ve JIRA eşleştirmesi

| İş | Çıktı | JIRA kaydı |
| --- | --- | --- |
| S3-01 PostgreSQL şeması ve migrationlar | `database/migrations/001_initial.sql`, `002_meeting_lifecycle.sql` | (JIRA anahtarı buraya yazılır) |
| S3-02 ER diyagramı ve veri sözlüğü | [er-diagram.svg](../diagrams/er-diagram.svg) · [er-diagram.png](../diagrams/er-diagram.png); sözlük [tasarım belgesinde](../design.md#veri-sözlüğü-ve-bütünlük) | (JIRA anahtarı buraya yazılır) |
| S3-03 Bütünlük kısıtları ve tetikleyiciler | PK/FK/CHECK/UNIQUE, GiST exclusion, koşullu unique indeks, sürüm/görüşme tetikleyicileri | (JIRA anahtarı buraya yazılır) |
| S3-04 Örnek veri ve DB testleri | `scripts/seed.ts` (demo girişler dahil), `tests/database/integrity.test.ts` (26 test) | (JIRA anahtarı buraya yazılır) |
| MVP-01 Çalışan MVP (ara sınav demosu) | Bun web uygulaması: demo giriş, grup/proje, görüşme, görev, dosya teslimi, değerlendirme | (JIRA anahtarı buraya yazılır) |

## Şema özeti (10 alan tablosu)

- `users` — öğrenci/danışman rolleri; e-posta küçük harf ve benzersiz.
- `project_groups` + `group_members` — en fazla 2 üye için 1/2 yuvaları; öğrenci tek grupta.
- `projects` — grup başına tek proje.
- `availability_slots` — aynı danışmanda çakışan saat GiST exclusion ile engellenir.
- `meetings` — tek aktif talep kuralı koşullu UNIQUE indeksle; durum geçişleri tetikleyiciyle.
- `tasks` + `task_progress` (görünüm) — durum son sürüm ve karardan türetilir.
- `submissions` + `submission_files` — sürüm ve geç teslim bilgisi trigger ile; dosyasız teslim ertelenmiş kısıtla engellenir; geçmiş değiştirilemez.
- `reviews` — yalnız en güncel sürüme, yalnız görevin danışmanından; gerekçeli tek karar.
- `schema_migrations` — teknik izleme tablosu (alan modeli değildir).

Ayrıntılı sözlük ve kurallar [tasarım belgesindedir](../design.md#veri-sözlüğü-ve-bütünlük).

## Yeniden kurulum

```sh
bun install --frozen-lockfile
LC_ALL=en_US.UTF-8 bun run db:local   # macOS locale hatası alırsanız LC_ALL=en_US.UTF-8 ekleyin
bun run db:migrate
bun run db:seed
bun run db:check
bun run test:db
```

`db:local`, çalışma alanında `.context/postgres` altında `proje_takip` ve `proje_takip_test` veritabanlarını açar; TCP kapalıdır, yalnız Unix soketi kullanılır. Docker yolu için `.env.example` ve `compose.yaml` kullanılır.

## Kabul

- Migrationlar ikinci kez çalıştırıldığında veri kaybı olmaz (checksum koruması).
- 26 PostgreSQL testi geçer: iki kişi sınırı, çakışma, tek aktif görüşme, sürüm kilidi, immutable geçmiş, yetki FK'ları.
- MVP smoke testi: giriş → görüşme onayı → görev → teslim v1 → düzeltme → teslim v2 → onay ve başka grubun öğrencisinin dosyaya erişememesi doğrulandı.
