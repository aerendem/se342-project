import { connect } from "../src/db/client";

export const DEMO_PASSWORD = "123456"; // MVP demo only: change before any real deployment.

export async function seed(client: ReturnType<typeof connect>) {
  const demoHash = await Bun.password.hash(DEMO_PASSWORD);
  await client.begin(async (tx) => {
    await tx`SELECT pg_advisory_xact_lock(3422027)`;
    await tx`INSERT INTO users(id,email,full_name,role) VALUES
      ('10000000-0000-4000-8000-000000000001','danisman1@example.test','Örnek Danışman A','advisor'),
      ('10000000-0000-4000-8000-000000000002','danisman2@example.test','Örnek Danışman B','advisor'),
      ('20000000-0000-4000-8000-000000000001','ogrenci1@example.test','Örnek Öğrenci A','student'),
      ('20000000-0000-4000-8000-000000000002','ogrenci2@example.test','Örnek Öğrenci B','student'),
      ('20000000-0000-4000-8000-000000000003','ogrenci3@example.test','Örnek Öğrenci C','student'),
      ('20000000-0000-4000-8000-000000000004','ogrenci4@example.test','Örnek Öğrenci D','student')
      ON CONFLICT (id) DO NOTHING`;
    // Demo login for the midterm MVP: only fill accounts that have no password yet.
    await tx`UPDATE users SET password_hash = ${demoHash} WHERE password_hash IS NULL AND email LIKE '%@example.test'`;
    await tx`INSERT INTO project_groups(id,name,created_by,advisor_id) VALUES
      ('30000000-0000-4000-8000-000000000001','Grup A','20000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000001'),
      ('30000000-0000-4000-8000-000000000002','Grup B','20000000-0000-4000-8000-000000000003','10000000-0000-4000-8000-000000000002')
      ON CONFLICT (id) DO NOTHING`;
    await tx`INSERT INTO group_members(group_id,student_id,member_no) VALUES
      ('30000000-0000-4000-8000-000000000001','20000000-0000-4000-8000-000000000001',1),
      ('30000000-0000-4000-8000-000000000001','20000000-0000-4000-8000-000000000002',2),
      ('30000000-0000-4000-8000-000000000002','20000000-0000-4000-8000-000000000003',1)
      ON CONFLICT DO NOTHING`;
    await tx`INSERT INTO projects(id,group_id,title,description) VALUES
      ('40000000-0000-4000-8000-000000000001','30000000-0000-4000-8000-000000000001','Öğrenci–Danışman Proje Takibi','Görüşme, görev ve teslim kayıtları.'),
      ('40000000-0000-4000-8000-000000000002','30000000-0000-4000-8000-000000000002','Kütüphane Rezervasyon Projesi','Yetki sınırlarını sınamak için ikinci örnek proje.')
      ON CONFLICT (id) DO NOTHING`;
    await tx`UPDATE projects SET description = 'Görüşme, görev ve teslim kayıtları.' WHERE id = '40000000-0000-4000-8000-000000000001' AND description LIKE '%tek ortamda%'`;
    await tx`INSERT INTO tasks(id,group_id,assigned_by,title,description,due_at) VALUES
      ('50000000-0000-4000-8000-000000000001','30000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000001','Gereksinim analizini hazırlayın','İşlevsel gereksinimleri kabul kriterleriyle yazın.',now()+interval '7 days')
      ON CONFLICT (id) DO NOTHING`;
    await tx`INSERT INTO availability_slots(id,advisor_id,starts_at,ends_at) VALUES
      ('60000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000001',date_trunc('day',now())+interval '7 days 10 hours',date_trunc('day',now())+interval '7 days 10 hours 30 minutes')
      ON CONFLICT (id) DO NOTHING`;
  });
}
if (import.meta.main) {
  const client = connect();
  try { await seed(client); console.log("Örnek veri hazır: 6 kullanıcı, 2 grup, 2 proje, 1 görev, 1 görüşme saati. Demo giriş parolası: 123456 (yalnız demo hesaplar)."); }
  finally { await client.close(); }
}
