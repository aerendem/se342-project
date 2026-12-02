# Öğrenci–Danışman Görüşme ve Proje Takip Sistemi

SE342 projesinin **Sprint 1: gereksinim analizi** ve **Sprint 4: proje/veritabanı temeli** teslimleri. Sprint 2 ve 3'ün ayrıntılı öğretim üyesi yönergeleri kullanıcıdan bekleniyor; mevcut tasarım ve DB çıktıları bu aşamalar için kaynak olarak hazır.

**Teknoloji:** TypeScript **7.0.2**, Bun **1.4.4**, PostgreSQL **16**, Drizzle ORM **0.45.4**. Platform web olarak seçildi. Bun HTTP sunucusu ve gerçek DB bağlantısı hazır; öğrenci/danışman arayüzleri ve işlevsel API uçları sonraki geliştirme işidir.

- [JIRA Backlog](https://aed-proje.atlassian.net/jira/software/c/projects/ODPT/boards/2/backlog)
- [GitHub deposu](https://github.com/aerendem/se342-project)
- [Gereksinim analizi ve iş kuralları](docs/requirements.md)
- [Sprint 1 teslim kontrolü ve JIRA eşleştirmesi](docs/sprints/sprint-1.md)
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

`http://127.0.0.1:3000/health` bağlantı hazırsa HTTP 200 döndürür. Bu bir altyapı endpointidir; henüz giriş ekranı veya çalışan ürün akışı bulunmaz.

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

İlk doğrulamada **3 izlenebilirlik testi ve 26 PostgreSQL testi geçti**. Ayrıntılar ve henüz yürütülmeyen ürün testleri [test planında](docs/testing.md).

## Dosya düzeni

```text
src/db/                 Drizzle modelleri ve Bun SQL bağlantısı
src/server.ts           DB bağlantısını doğrulayan /health endpointi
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
