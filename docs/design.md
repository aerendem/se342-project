# Mimari, UML ve veritabanı tasarımı

Gereksinimler: [analiz](requirements.md). Çalıştırma: [README](../README.md). Testler: [test planı](testing.md).

## Teknoloji ve mimari kararı

Kullanıcının tercihiyle dil TypeScript 7.0.2, çalışma zamanı/paket yöneticisi/test aracı Bun 1.4.4 seçildi. Web uygulaması, öğrenci ve danışmanın ortak kayıtlarla farklı bilgisayarlardan çalışmasını kolaylaştırır. PostgreSQL 16 ilişkileri, işlemleri ve eşzamanlı bütünlük kurallarını sağlar. SQLite tek bilgisayardaki başlangıç için yeterli olsa da bu tasarım ortak sunucu ve birden fazla yazarı esas alır. `psql`, PostgreSQL yönetim ve sorgulama istemcisidir.

PostgreSQL sürümleri [resmî destek politikasında](https://www.postgresql.org/support/versioning/) izlenir. Yerel ortam 16.14 ile doğrulandı; dağıtımda 16 serisinin güncel bakım sürümü kullanılmalıdır. Bun ile model sorguları [Drizzle'ın Bun SQL sürücüsü](https://orm.drizzle.team/docs/connect-bun-sql) üzerinden çalışır.

```mermaid
flowchart LR
  B[Öğrenci / danışman tarayıcısı] -->|HTTPS: planlandı| A[Bun web API]
  A --> O[Drizzle modelleri / Bun SQL]
  O --> P[(PostgreSQL 16)]
  A -. Yetkili yükleme / indirme: planlandı .-> F[Özel dosya deposu]
```

Hazır olanlar: Bun sunucusu, `/health`, DB bağlantısı, 10 tablo için modeller, migration/seed, DB kuralları ve testler. Planlananlar: giriş/oturum, gerçek işlevsel API, grup/danışman davet kabulü, özel dosya deposu, içerik doğrulama ve kullanıcı arayüzleri.

Tarayıcı DB kimlik bilgisi taşımaz. İşlevsel API henüz yoktur. `can_access_group` bir SQL sorgu yardımcısıdır; kimlik doğrulama veya satır güvenliği (RLS) sağlamaz. Modeli doğrudan sorgulayan bakım hesabı tüm kayıtları görebilir. Gelecekte API kullanıcı kimliğini doğrulanmış oturumdan alıp her işlemde grup sınırı uygulamalıdır; veri yazma kısıtları tek başına okuma güvenliği değildir.

## Kullanım senaryoları

```mermaid
flowchart LR
  S[Öğrenci] --> U1([Grup ve proje oluştur])
  S --> U2([Görüşme talep et ve izle])
  S --> U3([Görevleri ve geri bildirimleri izle])
  S --> U4([Dosya teslim et / düzeltme sürümü oluştur])
  D[Danışman] --> U5([Grup eşleştirmesini kabul et])
  D --> U6([Uygun saat belirle / talebe karar ver])
  D --> U7([Görev ata])
  D --> U8([Teslimi onayla / düzeltme iste])
```

Bu akış özeti UML aktör/use-case anlamını taşır. Aşağıdaki sınıf, durum ve sıralama diyagramları tasarımın diğer görünümleridir.

## Sınıf ve veri modeli

```mermaid
classDiagram
  class User {
    UUID id
    string email
    UserRole role
  }
  class ProjectGroup {
    UUID id
    string name
    UUID advisorId
  }
  class GroupMember {
    UUID studentId
    int memberNo
  }
  class Project {
    UUID id
    string title
    string description
  }
  class AvailabilitySlot {
    datetime startsAt
    datetime endsAt
  }
  class Meeting {
    MeetingStatus status
    string note
  }
  class Task {
    string description
    datetime dueAt
    bool workStarted
  }
  class Submission {
    int version
    datetime submittedAt
    bool isLate
  }
  class SubmissionFile {
    string storageKey
    int sizeBytes
    string sha256
  }
  class Review {
    ReviewDecision decision
    string feedback
  }
  User "1" --> "0..1" GroupMember : student
  ProjectGroup "1" *-- "1..2" GroupMember
  User "0..1" <-- "0..*" ProjectGroup : advisor
  ProjectGroup "1" --> "0..1" Project
  User "1" --> "0..*" AvailabilitySlot : advisor
  AvailabilitySlot "1" --> "0..*" Meeting : history
  ProjectGroup "1" --> "0..*" Meeting
  ProjectGroup "1" --> "0..*" Task
  Task "1" --> "0..*" Submission
  Submission "1" *-- "1..5" SubmissionFile
  Submission "1" --> "0..1" Review
```

Model adları ve veri tablosu eşleştirmesi `src/db/schema.ts` içindedir. Şemada `id` varsayılanı UUID, zamanlar `timestamptz` türündedir. API ISO 8601 zamanları kullanacak, arayüz Europe/Istanbul diliminde gösterecektir. Görüşme aralıkları `[başlangıç, bitiş)` biçimindedir; bitişe eşit başlangıç çakışma sayılmaz.

## Veri sözlüğü ve bütünlük

| Tablo | Ana alanlar | Anahtarlar ve kurallar |
| --- | --- | --- |
| `users` | id, email, full_name, role, password_hash, created_at | Benzersiz küçük harf e-posta, student/advisor rolü; seed parolası NULL, girişe kapalı. Rol değiştirme MVP dışında. |
| `project_groups` | id, name, created_by, advisor_id, created_at | Kurucu öğrenci ve grup üyesi; danışman varsa advisor rolünde. Grup kurucusunun üyeliği işlem sonunda kontrol edilir. |
| `group_members` | group_id, student_id, member_no, joined_at | PK(group_id,member_no); member_no ∈ {1,2}; student_id benzersiz; öğrenci rolü zorunlu. |
| `projects` | id, group_id, title, description, created_at | group_id benzersiz; başlık ve açıklama boş olamaz. |
| `availability_slots` | id, advisor_id, starts_at, ends_at, created_at | ends_at > starts_at; aynı danışmanda aralık çakışmasını GiST exclusion kısıtı engeller. |
| `meetings` | id, group_id, slot_id, advisor_id, requested_by, status, note, created_at | Talep eden grup üyesi; saat ve grubun danışmanı aynı; slot başına tek aktif talep için koşullu UNIQUE indeks. |
| `tasks` | id, group_id, assigned_by, title, description, due_at, work_started, created_at | Atayan grubun danışmanı; due_at > created_at; grup/tarih indeksi. |
| `submissions` | id, task_id, group_id, uploaded_by, version, note, submitted_at, due_at_snapshot, is_late | Görev ve öğrenci aynı grupta; görev/sürüm benzersiz; sürüm ve tarih tetikleyici tarafından atanır. |
| `submission_files` | id, submission_id, file_no, original_name, storage_key, media_type, size_bytes, sha256, created_at | Teslim başına 1–5 dosya; her dosya 1–20971520 bayt; özel depolama anahtarı benzersiz; SHA-256 küçük harf 64 hex. |
| `reviews` | id, submission_id, task_id, reviewer_id, decision, feedback, created_at | Teslim başına bir karar; görev danışmanı ve en güncel sürüm; boş geri bildirim reddedilir. |

`schema_migrations` teknik izleme tablosudur; alan modeli sayısına dahil değildir. Dosyanın kendisi veritabanında tutulmaz; yalnız dosya metaverisi ve özeti tutulur. `media_type` sütunundaki CHECK, gerçek dosya içeriğini doğrulamaz; API'de ayrıca dosya imzası/türü denetlenmelidir.

İki kişi sınırı için satırları sayan bir tetikleyici kullanılmadı. Yalnız 1 ve 2 yuvalarını kabul eden PK/CHECK yapısı, eşzamanlı işlemlerde de üçüncü üyeyi engeller. Görüşmede koşullu benzersizlik iptal/red geçmişini korurken saati yeniden kullanılabilir kılar. Bunlar [PostgreSQL kısıtları](https://www.postgresql.org/docs/16/ddl-constraints.html) üzerinden uygulanır.

Teslim ve inceleme işlemleri ilgili görev satırını `FOR UPDATE` ile kilitler. Böylece aynı göreve eşzamanlı sürüm/karar işlemleri sıraya girer. Son sürüm düzeltme beklemiyorsa yeni sürüm reddedilir. Teslim + dosyalar tek işlemde kaydedilmelidir; ertelenmiş kısıt dosyasız teslimin commit edilmesini engeller. Teslim, dosya ve geri bildirim satırları UPDATE/DELETE ile değiştirilemez. DB sahibi bakım işlemlerinde tetikleyicileri devre dışı bırakabilir; bu mekanizma ayrıcalıklı bakım hesabını sınırlayan bir güvenlik sınırı değildir.

ORM modelleri kolon/tip eşleştirmesidir; bileşik FK, exclusion, tetikleyici ve görünüm tanımlarında **SQL migrationları esas kaynaktır**. ORM üzerinden otomatik şema `push` komutu kullanılmaz. Değişiklik yeni numaralı migration ve TypeScript model güncellemesiyle yapılır.

## Durum diyagramları

```mermaid
stateDiagram-v2
  [*] --> pending: Öğrenci talebi
  pending --> approved: Danışman onayı
  pending --> rejected: Danışman reddi
  pending --> cancelled: İptal
  approved --> cancelled: İptal
  rejected --> [*]
  cancelled --> [*]
```

```mermaid
stateDiagram-v2
  [*] --> todo
  todo --> in_progress: Çalışmayı başlat
  todo --> submitted: İlk teslim
  in_progress --> submitted: İlk teslim
  submitted --> revision_requested: Danışman kararı
  revision_requested --> submitted: Yeni sürüm
  submitted --> approved: Danışman kararı
  approved --> [*]
```

Görev durumu `task_progress` görünümünde son teslim ve karardan türetilir; ayrı bir status sütunu güncelleyerek tutarsızlık yaratılmaz. Öğrencinin görebildiği `work_started` yalnız ilk teslim öncesi todo/in_progress ayrımını etkiler. Gerçek kullanıcıların bu alanı değiştirme yetkisi gelecekte API'de uygulanır.

## Teslim ve düzeltme sıralaması

```mermaid
sequenceDiagram
  actor O as Öğrenci
  participant API as Bun API (planlandı)
  participant F as Özel dosya deposu (planlandı)
  participant DB as PostgreSQL
  actor D as Danışman
  O->>API: Dosya ve görev ile teslim isteği
  API->>API: Oturum, grup, dosya türü/boyut kontrolü
  API->>F: Dosyayı özel alana yaz
  API->>DB: BEGIN + görev satır kilidi
  DB->>DB: Sürüm ve sunucu zamanı ata
  API->>DB: Teslim + dosya metaverileri INSERT
  API->>DB: COMMIT
  DB-->>API: Teslim kaydı
  API-->>O: Başarılı sürüm bilgisi
  D->>API: Düzeltme kararı ve geri bildirim
  API->>DB: Görev kilidi + reviews INSERT
  DB-->>API: revision_requested
  API-->>D: Karar kaydedildi
  Note over O,DB: Öğrenci yeni sürüm açar; eski kayıtlar korunur
```

Dosya deposu ve DB tek dağıtık işlem değildir. Gelecekte API, DB yazımı başarısızsa yeni yüklenen nesneyi temizlemeli; yükleme tamamlanmadıysa DB işlemine başlamamalıdır. Aynı isteğin tekrarına karşı idempotency tasarımı dosya API'si geliştirilirken eklenmelidir. Bu aşamada gerçek yükleme gerçekleştirilmez.

## Gelecekteki API yetki matrisi

| İşlem | Öğrenci | Danışman |
| --- | --- | --- |
| Grup/proje okuma | Kendi grubu | Kendi sorumluluğu |
| Proje bilgisi yazma | Kendi grubu | İlk kapsamda izleme |
| Uygun saat yazma | Yok | Kendi saatleri |
| Görüşme talebi | Kendi grubu | Yok |
| Görüşme onay/red | Yok | Kendi grubunun talebi |
| Görüşme iptal | Kendi grubu | Kendi grubunun talebi |
| Görev atama | Yok | Kendi grubu |
| Çalışmayı başlatma / teslim | Kendi grubu | Yok |
| Dosya/geri bildirim okuma | Kendi grubu | Kendi grubu |
| Teslim kararı | Yok | Kendi grubu |

Bu matris TC-14/15/16 ile sistem düzeyinde sınanacaktır. SQL yabancı anahtar testlerinin geçmesi, bu API izinlerinin uygulanmış olduğu anlamına gelmez.
