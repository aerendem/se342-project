import { afterAll, beforeAll, expect, test } from "bun:test";
import type { TransactionSQL } from "bun";
import { connect, database } from "../../src/db/client";
import { migrate } from "../../scripts/migrate";
import { users } from "../../src/db/schema";
import { eq } from "drizzle-orm";

const client = connect(process.env.TEST_DATABASE_URL ?? "", "proje_takip_test");
const rollback = new Error("fixture rollback");
type Fixture = Awaited<ReturnType<typeof createFixture>>;
beforeAll(async () => {
  const [current] = await client`SELECT current_database() AS name`;
  if (!current.name.endsWith("_test")) throw new Error("Test veritabanının adı _test ile bitmelidir. Uygulama DB'sinde test çalıştırılmaz.");
  await migrate(client);
});
afterAll(async () => { await client.close(); });

async function createFixture(tx: TransactionSQL) {
  const f = { a1:crypto.randomUUID(),a2:crypto.randomUUID(),s1:crypto.randomUUID(),s2:crypto.randomUUID(),s3:crypto.randomUUID(),s4:crypto.randomUUID(),g1:crypto.randomUUID(),g2:crypto.randomUUID(),task:crypto.randomUUID(),slot:crypto.randomUUID() };
  await tx`INSERT INTO users(id,email,full_name,role) VALUES
    (${f.a1},${f.a1+"@example.test"},'Danışman A','advisor'),(${f.a2},${f.a2+"@example.test"},'Danışman B','advisor'),
    (${f.s1},${f.s1+"@example.test"},'Öğrenci A','student'),(${f.s2},${f.s2+"@example.test"},'Öğrenci B','student'),
    (${f.s3},${f.s3+"@example.test"},'Öğrenci C','student'),(${f.s4},${f.s4+"@example.test"},'Öğrenci D','student')`;
  await tx`INSERT INTO project_groups(id,name,created_by,advisor_id) VALUES (${f.g1},'Grup A',${f.s1},${f.a1}),(${f.g2},'Grup B',${f.s3},${f.a2})`;
  await tx`INSERT INTO group_members(group_id,student_id,member_no) VALUES (${f.g1},${f.s1},1),(${f.g2},${f.s3},1)`;
  await tx`INSERT INTO tasks(id,group_id,assigned_by,title,description,due_at) VALUES (${f.task},${f.g1},${f.a1},'Görev','Test açıklaması',now()+interval '7 days')`;
  await tx`INSERT INTO availability_slots(id,advisor_id,starts_at,ends_at) VALUES (${f.slot},${f.a1},now()+interval '2 days',now()+interval '2 days 30 minutes')`;
  return f;
}
async function fixture(fn:(tx:TransactionSQL,f:Fixture)=>Promise<void>) {
  try { await client.begin(async (tx) => { const f=await createFixture(tx);await fn(tx,f);throw rollback; }); }
  catch (error) { if (error !== rollback) throw error; }
}
async function rejects(tx:TransactionSQL,fn:(sp:TransactionSQL)=>Promise<unknown>,pattern:RegExp) {
  await expect(tx.savepoint(fn)).rejects.toThrow(pattern);
}
async function file(tx:TransactionSQL,submission:string,no=1,bytes=100) {
  return tx`INSERT INTO submission_files(submission_id,file_no,original_name,storage_key,media_type,size_bytes,sha256)
    VALUES (${submission},${no},'rapor.pdf',${crypto.randomUUID()},'application/pdf',${bytes},${"a".repeat(64)})`;
}
async function submit(tx:TransactionSQL,f:Fixture,attach=true) {
  const [row] = await tx`INSERT INTO submissions(task_id,group_id,uploaded_by,note) VALUES (${f.task},${f.g1},${f.s1},'Teslim') RETURNING *`;
  if (attach) await file(tx,row.id);
  return row;
}
async function review(tx:TransactionSQL,f:Fixture,submission:string,decision="revision_requested") {
  return tx`INSERT INTO reviews(submission_id,task_id,reviewer_id,decision,feedback) VALUES (${submission},${f.task},${f.a1},${decision},'Geri bildirim')`;
}

test("DB-01 | bir ve iki üyeli grup kabul edilir",()=>fixture(async(tx,f)=>{
  await tx`INSERT INTO group_members VALUES (${f.g1},${f.s2},2,now())`;
  const [row]=await tx`SELECT count(*)::int AS total FROM group_members WHERE group_id=${f.g1}`;
  expect(row.total).toBe(2);
}));
test("DB-02 | üçüncü üye reddedilir",()=>fixture(async(tx,f)=>{
  await tx`INSERT INTO group_members VALUES (${f.g1},${f.s2},2,now())`;
  await rejects(tx,sp=>sp`INSERT INTO group_members VALUES (${f.g1},${f.s4},3,now())`,/check constraint/);
}));
test("DB-03 | aynı öğrenci ikinci gruba katılamaz",()=>fixture(async(tx,f)=>{
  await rejects(tx,sp=>sp`INSERT INTO group_members VALUES (${f.g2},${f.s1},2,now())`,/unique constraint/);
}));
test("DB-04 | eşzamanlı eklemeler iki üye sınırını aşamaz",async()=>{
  const f=await client.begin(createFixture);
  const result=await Promise.allSettled([f.s2,f.s4].map(student=>client.begin(tx=>tx`INSERT INTO group_members VALUES (${f.g1},${student},2,now())`)));
  expect(result.filter(r=>r.status==="fulfilled")).toHaveLength(1);
  const [row]=await client`SELECT count(*)::int AS total FROM group_members WHERE group_id=${f.g1}`;
  expect(row.total).toBe(2);
});
test("DB-05 | grubun tek projesi ve zorunlu başlığı vardır",()=>fixture(async(tx,f)=>{
  await tx`INSERT INTO projects(group_id,title,description) VALUES (${f.g1},'Proje','Açıklama')`;
  await rejects(tx,sp=>sp`INSERT INTO projects(group_id,title,description) VALUES (${f.g1},'İkinci','Açıklama')`,/unique constraint/);
  await rejects(tx,sp=>sp`INSERT INTO projects(group_id,title,description) VALUES (${f.g2},'  ','Açıklama')`,/check constraint/);
}));
test("DB-06 | öğrenci danışman veya danışman öğrenci üye olamaz",()=>fixture(async(tx,f)=>{
  await rejects(tx,sp=>sp`UPDATE project_groups SET advisor_id=${f.s2} WHERE id=${f.g1}`,/Invalid user role/);
  await rejects(tx,sp=>sp`INSERT INTO group_members VALUES (${f.g1},${f.a1},2,now())`,/Invalid user role/);
  await rejects(tx,sp=>sp`UPDATE users SET role='advisor' WHERE id=${f.s1}`,/Role changes/);
}));
test("DB-07 | danışmansız gruba görev atanamaz",()=>fixture(async(tx,f)=>{
  await tx`UPDATE project_groups SET advisor_id=NULL WHERE id=${f.g2}`;
  await rejects(tx,sp=>sp`INSERT INTO tasks(group_id,assigned_by,title,description,due_at) VALUES (${f.g2},${f.a2},'Görev','Açıklama',now()+interval '1 day')`,/foreign key constraint/);
}));
test("DB-08 | bitiş başlangıçtan sonra olmalıdır",()=>fixture(async(tx,f)=>{
  await rejects(tx,sp=>sp`INSERT INTO availability_slots(advisor_id,starts_at,ends_at) VALUES (${f.a1},now(),now())`,/check constraint/);
}));
test("DB-09 | aynı danışmanda çakışma engellenir, komşu saat serbesttir",()=>fixture(async(tx,f)=>{
  await rejects(tx,sp=>sp`INSERT INTO availability_slots(advisor_id,starts_at,ends_at) SELECT advisor_id,starts_at+interval '1 minute',ends_at FROM availability_slots WHERE id=${f.slot}`,/exclusion constraint/);
  await tx`INSERT INTO availability_slots(advisor_id,starts_at,ends_at) SELECT advisor_id,ends_at,ends_at+interval '30 minutes' FROM availability_slots WHERE id=${f.slot}`;
}));
test("DB-10 | görüşme kendi danışmanına pending açılır",()=>fixture(async(tx,f)=>{
  const [m]=await tx`INSERT INTO meetings(group_id,slot_id,advisor_id,requested_by,note) VALUES (${f.g1},${f.slot},${f.a1},${f.s1},'Görüşme') RETURNING status`;
  expect(m.status).toBe("pending");
}));
test("DB-11 | başka danışmanın saatine talep reddedilir",()=>fixture(async(tx,f)=>{
  await rejects(tx,sp=>sp`INSERT INTO meetings(group_id,slot_id,advisor_id,requested_by,note) VALUES (${f.g2},${f.slot},${f.a1},${f.s3},'Görüşme')`,/foreign key constraint/);
}));
test("DB-12 | aynı saate eşzamanlı iki talepten biri kabul edilir",async()=>{
  const f=await client.begin(createFixture);
  const results=await Promise.allSettled([1,2].map(()=>client.begin(tx=>tx`INSERT INTO meetings(group_id,slot_id,advisor_id,requested_by,note) VALUES (${f.g1},${f.slot},${f.a1},${f.s1},'Görüşme')`)));
  expect(results.filter(r=>r.status==="fulfilled")).toHaveLength(1);
});
test("DB-13 | iptal saati serbest bırakır, eski talep geri açılamaz",()=>fixture(async(tx,f)=>{
  const [m]=await tx`INSERT INTO meetings(group_id,slot_id,advisor_id,requested_by,note) VALUES (${f.g1},${f.slot},${f.a1},${f.s1},'Görüşme') RETURNING id`;
  await tx`UPDATE meetings SET status='approved' WHERE id=${m.id}`;
  await tx`UPDATE meetings SET status='cancelled' WHERE id=${m.id}`;
  await rejects(tx,sp=>sp`UPDATE meetings SET status='pending' WHERE id=${m.id}`,/Invalid meeting transition/);
  await tx`INSERT INTO meetings(group_id,slot_id,advisor_id,requested_by,note) VALUES (${f.g1},${f.slot},${f.a1},${f.s1},'Yeni talep')`;
}));
test("DB-14 | başka danışman görev atayamaz",()=>fixture(async(tx,f)=>{
  await rejects(tx,sp=>sp`INSERT INTO tasks(group_id,assigned_by,title,description,due_at) VALUES (${f.g1},${f.a2},'Görev','Açıklama',now()+interval '1 day')`,/foreign key constraint/);
}));
test("DB-15 | geçmiş son tarih ve boş açıklama reddedilir",()=>fixture(async(tx,f)=>{
  await rejects(tx,sp=>sp`INSERT INTO tasks(group_id,assigned_by,title,description,due_at) VALUES (${f.g1},${f.a1},'Görev','Açıklama',now()-interval '1 day')`,/check constraint/);
  await rejects(tx,sp=>sp`UPDATE tasks SET description=' ' WHERE id=${f.task}`,/check constraint/);
}));
test("DB-16 | görev durumu son sürüm ve karardan türetilir",()=>fixture(async(tx,f)=>{
  const status=async()=> (await tx`SELECT status FROM task_progress WHERE id=${f.task}`)[0].status;
  expect(await status()).toBe("todo");
  await tx`UPDATE tasks SET work_started=true WHERE id=${f.task}`;
  expect(await status()).toBe("in_progress");
  const s=await submit(tx,f);expect(await status()).toBe("submitted");
  await review(tx,f,s.id);expect(await status()).toBe("revision_requested");
  const s2=await submit(tx,f);expect(await status()).toBe("submitted");
  await review(tx,f,s2.id,"approved");expect(await status()).toBe("approved");
}));
test("DB-17 | dosyasız teslim işlem sonunda reddedilir",()=>fixture(async(tx,f)=>{
  await rejects(tx,async sp=>{await submit(sp,f,false);await sp`SET CONSTRAINTS submission_has_file IMMEDIATE`;},/requires at least one file/);
  expect((await tx`SELECT id FROM submissions WHERE task_id=${f.task}`).length).toBe(0);
}));
test("DB-18 | dosya boyutu ve sayısı sınırları uygulanır",()=>fixture(async(tx,f)=>{
  const s=await submit(tx,f);
  await file(tx,s.id,2,20971520);
  await rejects(tx,sp=>file(sp,s.id,3,0),/check constraint/);
  await rejects(tx,sp=>file(sp,s.id,3,20971521),/check constraint/);
  await rejects(tx,sp=>file(sp,s.id,6),/check constraint/);
}));
test("DB-19 | başka danışman teslim kararı veremez",()=>fixture(async(tx,f)=>{
  const s=await submit(tx,f);
  await rejects(tx,sp=>sp`INSERT INTO reviews(submission_id,task_id,reviewer_id,decision,feedback) VALUES (${s.id},${f.task},${f.a2},'approved','Geri bildirim')`,/foreign key constraint/);
}));
test("DB-20 | tek karar ve dolu geri bildirim zorunludur",()=>fixture(async(tx,f)=>{
  const s=await submit(tx,f);
  await rejects(tx,sp=>sp`INSERT INTO reviews(submission_id,task_id,reviewer_id,decision,feedback) VALUES (${s.id},${f.task},${f.a1},'approved',' ')`,/check constraint/);
  await review(tx,f,s.id);
  await rejects(tx,sp=>review(sp,f,s.id),/unique constraint/);
}));
test("DB-21 | yeni sürüm eskisini ve geri bildirimi korur",()=>fixture(async(tx,f)=>{
  const first=await submit(tx,f);await review(tx,f,first.id);
  const second=await submit(tx,f);expect(second.version).toBe(2);
  expect((await tx`SELECT id FROM submissions WHERE task_id=${f.task}`).length).toBe(2);
  await rejects(tx,sp=>sp`UPDATE submissions SET note='Değişti' WHERE id=${first.id}`,/immutable/);
  await rejects(tx,sp=>sp`DELETE FROM reviews WHERE submission_id=${first.id}`,/immutable/);
  await rejects(tx,sp=>sp`DELETE FROM submission_files WHERE submission_id=${first.id}`,/immutable/);
}));
test("DB-22 | bekleyen ve onaylı teslimde yeni sürüm engellenir",()=>fixture(async(tx,f)=>{
  const s=await submit(tx,f);
  await rejects(tx,sp=>submit(sp,f),/Only a revision request/);
  await review(tx,f,s.id,"approved");
  await rejects(tx,sp=>submit(sp,f),/Only a revision request/);
  await rejects(tx,sp=>file(sp,s.id,2),/cannot receive new files/);
}));
test("DB-23 | teslim zamanı sunucudan, geçlik son tarih kopyasından gelir",()=>fixture(async(tx,f)=>{
  await tx`UPDATE tasks SET created_at=now()-interval '2 days',due_at=now()-interval '1 day' WHERE id=${f.task}`;
  const s=await submit(tx,f);expect(s.is_late).toBe(true);expect(s.version).toBe(1);
  const deadline=new Date(s.due_at_snapshot).getTime();
  await tx`UPDATE tasks SET due_at=now()+interval '5 days' WHERE id=${f.task}`;
  const [persisted]=await tx`SELECT is_late,due_at_snapshot FROM submissions WHERE id=${s.id}`;
  expect(persisted.is_late).toBe(true);expect(new Date(persisted.due_at_snapshot).getTime()).toBe(deadline);
}));
test("DB-24 | başka grubun öğrencisi teslim oluşturamaz",()=>fixture(async(tx,f)=>{
  await rejects(tx,sp=>sp`INSERT INTO submissions(task_id,group_id,uploaded_by,note) VALUES (${f.task},${f.g1},${f.s3},'Teslim')`,/foreign key constraint/);
}));
test("DB-25 | erişim sorgu yardımcısı grup sınırını uygular",()=>fixture(async(tx,f)=>{
  const [row]=await tx`SELECT can_access_group(${f.s1},${f.g1}) AS own,can_access_group(${f.s3},${f.g1}) AS other,can_access_group(${f.a1},${f.g1}) AS advisor,can_access_group(${f.a2},${f.g1}) AS foreign_advisor`;
  expect(row).toMatchObject({own:true,other:false,advisor:true,foreign_advisor:false});
}));
test("DB-26 | migration tekrarı aynı şemayı korur ve ORM gerçek veriyi okur",async()=>{
  await migrate(client);
  const [before]=await client`SELECT count(*)::int AS total FROM schema_migrations`;
  await migrate(client);
  const [after]=await client`SELECT count(*)::int AS total FROM schema_migrations`;
  expect(after.total).toBe(before.total);
  const f=await client.begin(createFixture);
  const result=await database(client).select().from(users).where(eq(users.id,f.s1));
  expect(result[0]?.role).toBe("student");
});
