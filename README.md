# Öğrenci–Danışman Görüşme ve Proje Takip Sistemi

SE342 projesinin **çalışan MVP** teslimi: Sprint 1 (gereksinim analizi), Sprint 2 (UML + arayüz tasarımı), Sprint 3 (PostgreSQL veritabanı) ve Sprint 4 (proje temeli/GitHub) tamamlandı. Uygulama yerelde çalışır: demo giriş, grup/proje, görüşme planlama/onay, görev, dosya teslimi (sürümlü) ve danışman değerlendirmesi (onay/düzeltme) vardır.

**Teknoloji:** TypeScript **7.0.2**, **React 19 + Vite** (arayüz, `src/web/`), Bun **1.4.4** (API + statik sunucu), PostgreSQL **16**, Drizzle ORM **0.45.4**, bildirimler **Sonner**. Web uygulaması; ücretli hosting veya API anahtarı gerekmez, her şey kendi bilgisayarınızda çalışır. Başlatma `bun run start` önce arayüzü derler (`build:web`), sonra sunucuyu açar.

**Demo hesaplar** (seed sonrası, yalnız sınav demosu için): parola `123456`: danışman `danisman1@example.test`, öğrenciler `ogrenci1@example.test` ve `ogrenci2@example.test` (diğerleri: `danisman2@`, `ogrenci3@`, `ogrenci4@`).

- [JIRA Backlog](https://aed-proje.atlassian.net/jira/software/c/projects/ODPT/boards/2/backlog)
- [GitHub deposu](https://github.com/aerendem/se342-project)
- [Gereksinim analizi ve iş kuralları](docs/requirements.md)
- [Sprint 1 teslim kontrolü ve JIRA eşleştirmesi](docs/sprints/sprint-1.md)
- [Sprint 2: UML, arayüz tasarımı ve JIRA düzenleme](docs/sprints/sprint-2.md)
- [Sprint 3: Veritabanı yaratılması ve MVP](docs/sprints/sprint-3.md)
- [Diyagramlar ve arayüz mockupları (SVG/PNG)](docs/diagrams/ui-student.png)
- [Mimari, UML ve veri sözlüğü](docs/design.md)
- [Test taslağı ve doğrulama sonuçları](docs/testing.md)
- [JIRA, sprintler ve GitHub çalışma akışı](docs/jira.md)

## Yerel başlangıç

Ön koşul: Bun 1.4.4 ve PostgreSQL 16 sunucu araçları (`initdb`, `pg_ctl`, `createdb`, `psql`). macOS Homebrew ve Ubuntu standart PostgreSQL 16 dizinleri otomatik bulunur; başka kurulumda `PG_BIN` tanımlayın. `psql` PostgreSQL'in komut satırı istemcisidir.

```sh
bun install --frozen-lockfile
bun run db:local
bun run db:migrate
bun run db:seed
bun run db:check
bun run dev
```

Sonra tarayıcıda **`http://127.0.0.1:3000`** adresini açın ve yukarıdaki demo hesaplardan biriyle giriş yapın. `/health` bağlantı kontrolü de aynı sunucudadır. macOS'ta `pg_ctl` locale hatası verirse komutları `LC_ALL=en_US.UTF-8 bun run db:local` biçiminde çalıştırın.

Demo akışı: danışman uygun saat ekler → öğrenci görüşme talep eder → danışman onaylar/reddeder → danışman görev atar → öğrenci dosya teslim eder (PDF/ZIP/DOCX) → danışman onaylar veya düzeltme ister → öğrenci yeni sürüm yükler. Eski sürümler ve geri bildirimler korunur; öğrenci yalnız kendi grubunu, danışman yalnız sorumlu olduğu grupları görür.

`db:local`, bu çalışma alanında `.context/postgres` altında ayrı bir küme ve `proje_takip` / `proje_takip_test` veritabanlarını oluşturur. Başka PostgreSQL kurulumunu değiştirmez. TCP kapalıdır; yalnız sahibi tarafından erişilebilen Unix soketi kullanılır. Tekrar çalıştırmak mevcut verileri korur. Durdurmak için `bun run db:stop` kullanın.

macOS'taki bu kurulumda `psql` ile tabloları incelemek için:

```sh
/opt/homebrew/opt/postgresql@16/bin/psql -h "$PWD/.context/pg" -p 55432 -d proje_takip
```

`psql` içinde `\dt` tabloları, `\d tasks` görev modelini gösterir; `SELECT id, title, status FROM task_progress;` görev durumlarını listeler. Çıkış komutu `\q` şeklindedir. Başka kurulumlarda `psql` çalıştırılabilir dosyasının yolunu kendi PostgreSQL dizininize göre değiştirin.

### Harici PostgreSQL veya Docker

`.env.example` dosyasını `.env` olarak kopyalayıp gerçek bağlantı bilginizi yerel dosyada tanımlayın. Docker kullanacaksanız ayrıca `POSTGRES_PASSWORD` verin:

```sh
docker compose up -d db
bun run db:migrate
bun run db:seed
bun run db:check
```

Docker yalnız `proje_takip` veritabanını açar. DB testleri için ayrıca `proje_takip_test` oluşturun ve `.env` içinde `TEST_DATABASE_URL` tanımlayın. Test komutu adı `_test` ile bitmeyen veritabanını reddeder. Docker bu çalışma ortamında bulunmadığından Compose yolu burada çalıştırılmadı; yerel PostgreSQL yolu doğrulandı.

## Doğrulama

```sh
bun run typecheck
bun test tests/unit
bun run test:db
bun run jira:export
```

Bu teslimde **6 birim testi (3 izlenebilirlik + 3 MVP dosya yardımcısı) ve 26 PostgreSQL testi geçti**; ayrıca giriş→görüşme→görev→teslim→düzeltme→onay akışı gerçek API üzerinden smoke testiyle doğrulandı (15/15). Ayrıntılar [test planında](docs/testing.md).

## Dosya düzeni

```text
src/db/                 Drizzle modelleri ve Bun SQL bağlantısı
src/web/                React arayüzü (pano, kart detayı, giriş; Sonner toast)
src/server.ts           JSON API + dist statik sunumu ve /health
database/migrations/    Sürümlü PostgreSQL şeması, kısıtlar ve tetikleyiciler
scripts/                Yerel DB, migration, seed, bağlantı ve JIRA dışa aktarımı
tests/                  İzlenebilirlik ve gerçek PostgreSQL entegrasyon testleri
planning/catalog.ts     Gereksinim/story, epic, karar, Sprint 1 ve 4 ana kaynağı
planning/backlog.json    Üretilen JIRA kayıt taslağı
planning/jira-links.json Gerçek JIRA anahtarları
planning/jira-import.csv Hiyerarşik CSV yedeği; mevcut kayıtları tekrar içe aktarmayın
planning/traceability.csv Gereksinim–test eşleştirmesi
docs/                   Teslim belgeleri
```

## Teknik kaynaklar

TypeScript 7 sürümü [Microsoft'un duyurusuyla](https://devblogs.microsoft.com/typescript/announcing-typescript-7-0/) doğrulandı ve proje bağımlılığı sabitlendi. Bun'un yerleşik PostgreSQL istemcisi [Bun SQL](https://bun.sh/docs/runtime/sql), model katmanı [Drizzle Bun SQL sürücüsü](https://orm.drizzle.team/docs/connect-bun-sql) üzerinden kullanılıyor. İlişkisel bütünlük [PostgreSQL kısıtları](https://www.postgresql.org/docs/16/ddl-constraints.html) ile korunuyor.
