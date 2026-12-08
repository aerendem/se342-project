# Sprint 3 — Veritabanı + MVP

| İş | Çıktı | JIRA |
| --- | --- | --- |
| S3-01 PostgreSQL şeması | `database/migrations/001,002` (10 tablo) | ODPT-59 |
| S3-02 ER diyagramı + sözlük | [er-diagram.svg](../diagrams/er-diagram.svg), [design.md](../design.md) | ODPT-60 |
| S3-03 Kısıtlar/tetikleyiciler | 2 üye sınırı, saat çakışması, tek aktif görüşme, sürüm kilidi, immutable geçmiş | ODPT-61 |
| S3-04 Seed + DB testleri | `scripts/seed.ts`, 26 PostgreSQL testi | ODPT-62 |
| MVP-01 Çalışan uygulama | Demo giriş (parola `123456`), grup/görüşme/görev/teslim/değerlendirme | ODPT-63 |

Kurulum: `bun run db:local` (gerekirse `LC_ALL=en_US.UTF-8`) → `db:migrate` → `db:seed` → `bun run dev` → `http://127.0.0.1:3000`. Epic: Sprint 3 (E-10).
