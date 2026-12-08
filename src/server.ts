import { connect, root } from "./db/client";
// Frontend is the Vite build in dist/ (bun run build:web); API routes stay below.
import { hasExpectedMagic, mediaTypeForName, safeFileName, sha256Hex, MAX_FILES, MAX_FILE_BYTES } from "./helpers";
import { mkdir, unlink } from "node:fs/promises";
import { resolve } from "node:path";

const client = connect();
const uploadDir = resolve(root, ".context/uploads");
const sessions = new Map<string, string>(); // MVP demo only: token -> userId (in-memory)

type User = { id: string; email: string; full_name: string; role: string };
const json = (data: unknown, status = 200) => Response.json(data, { status });
const fail = (error: string, status = 400) => json({ error }, status);

function tokenOf(req: Request): string | null {
  const cookie = req.headers.get("cookie") ?? "";
  return cookie.split(";").map((c) => c.trim()).find((c) => c.startsWith("session="))?.slice(8) || null;
}
async function currentUser(req: Request): Promise<User | null> {
  const token = tokenOf(req);
  const userId = token ? sessions.get(token) : undefined;
  if (!userId) return null;
  const [row] = await client`SELECT id, email, full_name, role FROM users WHERE id = ${userId}`;
  return (row as User) ?? null;
}
async function isMember(userId: string, groupId: string) {
  const [r] = await client`SELECT 1 AS ok FROM group_members WHERE group_id = ${groupId} AND student_id = ${userId}`;
  return !!r;
}
async function isAdvisorOf(userId: string, groupId: string) {
  const [r] = await client`SELECT 1 AS ok FROM project_groups WHERE id = ${groupId} AND advisor_id = ${userId}`;
  return !!r;
}
async function canAccess(user: User, groupId: string) {
  return user.role === "advisor" ? isAdvisorOf(user.id, groupId) : isMember(user.id, groupId);
}
const body = async (req: Request) => (await req.json().catch(() => null)) as Record<string, string> | null;
const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");

async function groupDetail(group: Record<string, unknown>) {
  const gid = group.id as string;
  const members = await client`SELECT u.full_name, u.email, gm.member_no FROM group_members gm JOIN users u ON u.id = gm.student_id WHERE gm.group_id = ${gid} ORDER BY gm.member_no`;
  const [project] = await client`SELECT title, description FROM projects WHERE group_id = ${gid}`;
  const meetings = await client`SELECT m.id, m.status, m.note, pg.name AS group_name, s.starts_at, s.ends_at FROM meetings m JOIN availability_slots s ON s.id = m.slot_id JOIN project_groups pg ON pg.id = m.group_id WHERE m.group_id = ${gid} ORDER BY s.starts_at`;
  const advisorId = group.advisor_id as string | null;
  const freeSlots = advisorId
    ? await client`SELECT s.id, s.starts_at, s.ends_at FROM availability_slots s WHERE s.advisor_id = ${advisorId} AND s.starts_at > now() AND NOT EXISTS (SELECT 1 FROM meetings m WHERE m.slot_id = s.id AND m.status IN ('pending','approved')) ORDER BY s.starts_at`
    : [];
  const taskRows = await client`SELECT id, title, description, due_at, status, work_started FROM task_progress WHERE group_id = ${gid} ORDER BY due_at`;
  const tasks = [];
  for (const t of taskRows as Record<string, unknown>[]) {
    const subs = await client`SELECT s.id, s.version, s.note, s.submitted_at, s.is_late, u.full_name AS uploader_name FROM submissions s JOIN users u ON u.id = s.uploaded_by WHERE s.task_id = ${t.id} ORDER BY s.version`;
    for (const sub of subs as Record<string, unknown>[]) {
      sub.files = await client`SELECT id, original_name, size_bytes FROM submission_files WHERE submission_id = ${sub.id} ORDER BY file_no`;
      const [review] = await client`SELECT decision, feedback, created_at FROM reviews WHERE submission_id = ${sub.id}`;
      sub.review = review ?? null;
    }
    tasks.push({ ...t, submissions: subs, latest_version: (subs as { version: number }[]).at(-1)?.version ?? 0 });
  }
  return { ...group, members, project: project ?? null, meetings, free_slots: freeSlots, tasks };
}

async function dashboard(user: User) {
  const groups = user.role === "advisor"
    ? await client`SELECT pg.id, pg.name, pg.advisor_id, u.full_name AS advisor_name FROM project_groups pg LEFT JOIN users u ON u.id = pg.advisor_id WHERE pg.advisor_id = ${user.id} ORDER BY pg.created_at`
    : await client`SELECT pg.id, pg.name, pg.advisor_id, u.full_name AS advisor_name FROM project_groups pg JOIN group_members gm ON gm.group_id = pg.id LEFT JOIN users u ON u.id = pg.advisor_id WHERE gm.student_id = ${user.id}`;
  const advisors = await client`SELECT id, full_name, email FROM users WHERE role = 'advisor' ORDER BY full_name`;
  return { user, advisors: user.role === "student" ? advisors : [], groups: await Promise.all((groups as Record<string, unknown>[]).map(groupDetail)) };
}

function friendly(error: unknown): string {
  const msg = error instanceof Error ? error.message : String(error);
  if (/unique|duplicate/i.test(msg)) return "Bu kayıt zaten var (aynı öğrenci/saat/sürüm ikinci kez oluşturulamaz).";
  if (/check constraint/i.test(msg)) return "Geçersiz değer: alanları ve tarihleri kontrol edin.";
  if (/Only a revision|latest submission|Invalid meeting|past meeting/i.test(msg)) return "Bu işlem mevcut duruma göre yapılamaz.";
  if (/foreign key/i.test(msg)) return "İlişkili kayıt bulunamadı veya yetkiniz bu gruba ait değil.";
  return "İşlem yapılamadı. Girdiğiniz bilgileri kontrol edin.";
}

async function handleApi(req: Request, url: URL): Promise<Response> {
  const path = url.pathname;
  if (path === "/api/login" && req.method === "POST") {
    const b = await body(req);
    const [row] = await client`SELECT id, email, full_name, role, password_hash FROM users WHERE email = ${str(b?.email).toLowerCase()}`;
    const ok = row?.password_hash ? await Bun.password.verify(str(b?.password), row.password_hash as string).catch(() => false) : false;
    if (!ok) return fail("E-posta veya parola hatalı.", 401);
    const token = crypto.randomUUID();
    sessions.set(token, row.id as string);
    return Response.json({ id: row.id, email: row.email, full_name: row.full_name, role: row.role }, {
      headers: { "Set-Cookie": `session=${token}; HttpOnly; Path=/; SameSite=Lax` },
    });
  }
  if (path === "/api/logout" && req.method === "POST") {
    const t = tokenOf(req); if (t) sessions.delete(t);
    return json({ ok: true }, 200);
  }
  const user = await currentUser(req);
  if (!user) return fail("Önce giriş yapın.", 401);
  if (path === "/api/me") return json(user);
  if (path === "/api/dashboard") return json(await dashboard(user));

  if (path === "/api/groups" && req.method === "POST") {
    if (user.role !== "student") return fail("Yalnızca öğrenci grup oluşturur.", 403);
    const b = await body(req);
    const name = str(b?.name), advisorId = str(b?.advisorId) || null;
    if (!name) return fail("Grup adı gerekli.");
    const secondEmail = str(b?.secondEmail||"").toLowerCase();
    try {
      const created = await client.begin(async (tx) => {
        const [g] = await tx`INSERT INTO project_groups(name, created_by, advisor_id) VALUES (${name}, ${user.id}, ${advisorId}) RETURNING id`;
        await tx`INSERT INTO group_members(group_id, student_id, member_no) VALUES (${g.id}, ${user.id}, 1)`;
        if (secondEmail) {
          const [second] = await tx`SELECT id, role FROM users WHERE email = ${secondEmail}`;
          if (!second || second.role !== "student") throw new Error("İkinci üye bulunamadı (öğrenci e-postası girin).");
          await tx`INSERT INTO group_members(group_id, student_id, member_no) VALUES (${g.id}, ${second.id}, 2)`;
        }
        const title = str(b?.projectTitle), desc = str(b?.projectDescription);
        if (title && desc) await tx`INSERT INTO projects(group_id, title, description) VALUES (${g.id}, ${title}, ${desc})`;
        return g.id;
      });
      return json({ id: created }, 201);
    } catch (e) { return fail(e instanceof Error && /bulunamadı/.test(e.message) ? e.message : friendly(e)); }
  }

  const groupProject = path.match(/^\/api\/groups\/([0-9a-f-]{36})\/project$/);
  if (groupProject && req.method === "POST") {
    const gid = groupProject[1]!;
    if (!(await isMember(user.id, gid))) return fail("Bu gruba erişiminiz yok.", 404);
    const b = await body(req);
    if (!str(b?.title) || !str(b?.description)) return fail("Başlık ve açıklama gerekli.");
    await client`INSERT INTO projects(group_id, title, description) VALUES (${gid}, ${str(b!.title)}, ${str(b!.description)})
      ON CONFLICT (group_id) DO UPDATE SET title = EXCLUDED.title, description = EXCLUDED.description`;
    return json({ ok: true });
  }

  if (path === "/api/slots" && req.method === "POST") {
    if (user.role !== "advisor") return fail("Yalnızca danışman uygun saat ekler.", 403);
    const b = await body(req);
    try {
      await client`INSERT INTO availability_slots(advisor_id, starts_at, ends_at) VALUES (${user.id}, ${str(b?.startsAt)}, ${str(b?.endsAt)})`;
      return json({ ok: true }, 201);
    } catch (e) { return fail(friendly(e)); }
  }

  if (path === "/api/meetings" && req.method === "POST") {
    if (user.role !== "student") return fail("Yalnızca öğrenci görüşme talep eder.", 403);
    const b = await body(req);
    const gid = str(b?.groupId), note = str(b?.note);
    if (!note) return fail("Görüşme notu gerekli.");
    if (!(await isMember(user.id, gid))) return fail("Bu gruba erişiminiz yok.", 404);
    const [g] = await client`SELECT advisor_id FROM project_groups WHERE id = ${gid}`;
    if (!g?.advisor_id) return fail("Grubun danışmanı yok; önce danışman seçin.");
    try {
      const [m] = await client`INSERT INTO meetings(group_id, slot_id, advisor_id, requested_by, note) VALUES (${gid}, ${str(b?.slotId)}, ${g.advisor_id}, ${user.id}, ${note}) RETURNING id, status`;
      return json(m, 201);
    } catch (e) { return fail(friendly(e)); }
  }

  const meetingDecision = path.match(/^\/api\/meetings\/([0-9a-f-]{36})\/decision$/);
  if (meetingDecision && req.method === "POST") {
    const mid = meetingDecision[1]!;
    const b = await body(req);
    const decision = str(b?.decision);
    if (!["approved", "rejected", "cancelled"].includes(decision)) return fail("Geçersiz karar.");
    const [m] = await client`SELECT group_id, advisor_id FROM meetings WHERE id = ${mid}`;
    if (!m) return fail("Kayıt bulunamadı.", 404);
    const allowed = decision === "cancelled"
      ? (await isMember(user.id, m.group_id as string)) || (await isAdvisorOf(user.id, m.group_id as string))
      : user.role === "advisor" && m.advisor_id === user.id;
    if (!allowed) return fail("Bu görüşmeye karar verme yetkiniz yok.", 404);
    try {
      await client`UPDATE meetings SET status = ${decision} WHERE id = ${mid}`;
      return json({ ok: true });
    } catch (e) { return fail(friendly(e)); }
  }

  if (path === "/api/tasks" && req.method === "POST") {
    if (user.role !== "advisor") return fail("Yalnızca danışman görev atar.", 403);
    const b = await body(req);
    const gid = str(b?.groupId);
    if (!(await isAdvisorOf(user.id, gid))) return fail("Yalnızca sorumlu olduğunuz gruba görev atayabilirsiniz.", 404);
    try {
      const [t] = await client`INSERT INTO tasks(group_id, assigned_by, title, description, due_at) VALUES (${gid}, ${user.id}, ${str(b?.title)}, ${str(b?.description)}, ${str(b?.dueAt)}) RETURNING id`;
      return json(t, 201);
    } catch (e) { return fail(friendly(e)); }
  }

  const taskStart = path.match(/^\/api\/tasks\/([0-9a-f-]{36})\/start$/);
  if (taskStart && req.method === "POST") {
    const tid = taskStart[1]!;
    const [t] = await client`SELECT group_id FROM tasks WHERE id = ${tid}`;
    if (!t || !(await isMember(user.id, t.group_id as string))) return fail("Kayıt bulunamadı.", 404);
    await client`UPDATE tasks SET work_started = true WHERE id = ${tid}`;
    return json({ ok: true });
  }

  if (path === "/api/reviews" && req.method === "POST") {
    if (user.role !== "advisor") return fail("Yalnızca danışman değerlendirme yapar.", 403);
    const b = await body(req);
    if (!str(b?.feedback)) return fail("Geri bildirim zorunlu.");
    if (!["approved", "revision_requested"].includes(str(b?.decision))) return fail("Geçersiz karar.");
    const [sub] = await client`SELECT task_id, group_id FROM submissions WHERE id = ${str(b?.submissionId)}`;
    if (!sub || !(await isAdvisorOf(user.id, sub.group_id as string))) return fail("Kayıt bulunamadı.", 404);
    try {
      await client`INSERT INTO reviews(submission_id, task_id, reviewer_id, decision, feedback) VALUES (${str(b!.submissionId)}, ${sub.task_id}, ${user.id}, ${str(b!.decision)}, ${str(b!.feedback)})`;
      return json({ ok: true }, 201);
    } catch (e) { return fail(friendly(e)); }
  }

  if (path === "/api/submissions" && req.method === "POST") {
    if (user.role !== "student") return fail("Yalnızca öğrenci teslim eder.", 403);
    const form = await req.formData().catch(() => null);
    if (!form) return fail("Teslim formu okunamadı.");
    const taskId = str(form.get("taskId")), note = str(form.get("note"));
    const [task] = await client`SELECT group_id FROM tasks WHERE id = ${taskId}`;
    if (!task || !(await isMember(user.id, task.group_id as string))) return fail("Kayıt bulunamadı.", 404);
    const files = form.getAll("files").filter((v): v is File => v instanceof File && v.size > 0);
    if (files.length < 1 || files.length > MAX_FILES) return fail(`1-${MAX_FILES} dosya seçin.`);
    const prepared: { file: File; bytes: Uint8Array; media: string; storageKey: string }[] = [];
    for (const file of files) {
      if (file.size > MAX_FILE_BYTES) return fail("Dosya 20 MiB sınırını aşıyor: " + file.name);
      const media = mediaTypeForName(file.name);
      if (!media) return fail("Yalnızca PDF, ZIP veya DOCX kabul edilir: " + file.name);
      const bytes = new Uint8Array(await file.arrayBuffer());
      if (!hasExpectedMagic(file.name, bytes)) return fail("Dosya içeriği uzantısıyla uyuşmuyor: " + file.name);
      prepared.push({ file, bytes, media, storageKey: `${crypto.randomUUID()}-${safeFileName(file.name)}` });
    }
    await mkdir(uploadDir, { recursive: true });
    const saved: string[] = [];
    try {
      for (const p of prepared) { await Bun.write(resolve(uploadDir, p.storageKey), p.bytes); saved.push(resolve(uploadDir, p.storageKey)); }
      const subId = await client.begin(async (tx) => {
        const [sub] = await tx`INSERT INTO submissions(task_id, group_id, uploaded_by, note) VALUES (${taskId}, ${task.group_id}, ${user.id}, ${note}) RETURNING id, version, is_late`;
        let no = 1;
        for (const p of prepared) {
          await tx`INSERT INTO submission_files(submission_id, file_no, original_name, storage_key, media_type, size_bytes, sha256)
            VALUES (${sub.id}, ${no++}, ${safeFileName(p.file.name)}, ${p.storageKey}, ${p.media}, ${p.bytes.length}, ${sha256Hex(p.bytes)})`;
        }
        return sub;
      });
      return json(subId, 201);
    } catch (e) {
      await Promise.allSettled(saved.map((f) => unlink(f)));
      return fail(friendly(e));
    }
  }

  const fileDownload = path.match(/^\/api\/files\/([0-9a-f-]{36})$/);
  if (fileDownload && req.method === "GET") {
    const [file] = await client`SELECT sf.original_name, sf.storage_key, sf.media_type, s.group_id FROM submission_files sf JOIN submissions s ON s.id = sf.submission_id WHERE sf.id = ${fileDownload[1]}`;
    if (!file || !(await canAccess(user, file.group_id as string))) return fail("Kayıt bulunamadı.", 404);
    const data = Bun.file(resolve(uploadDir, file.storage_key as string));
    if (!(await data.exists())) return fail("Dosya bulunamadı.", 404);
    return new Response(data, { headers: { "Content-Type": file.media_type as string, "Content-Disposition": `attachment; filename="${encodeURIComponent(file.original_name as string)}"` } });
  }

  return fail("not_found", 404);
}

const server = Bun.serve({
  hostname: process.env.HOST ?? "127.0.0.1",
  port: Number(process.env.PORT ?? 3000),
  async fetch(request) {
    const url = new URL(request.url);
    if (url.pathname === "/health") {
      try { await client`select 1`; return json({ status: "ok", database: "postgresql", phase: "mvp" }); }
      catch { return json({ status: "unavailable" }, 503); }
    }
    if (!url.pathname.startsWith("/api/")) {
      const distDir = resolve(root, "dist");
      const filePath = url.pathname === "/" ? resolve(distDir, "index.html") : resolve(distDir, `.${url.pathname}`);
      if (filePath.startsWith(distDir)) {
        const file = Bun.file(filePath);
        if (await file.exists()) return new Response(file);
      }
      if (url.pathname !== "/") return fail("not_found", 404);
      return new Response("Frontend bulunamadı. Önce `bun run build:web` çalıştırın.", { status: 503 });
    }
    if (url.pathname.startsWith("/api/")) {
      try { return await handleApi(request, url); }
      catch (e) { console.error(e); return fail("Sunucu hatası oluştu.", 500); }
    }
    return fail("not_found", 404);
  },
});
console.log(`Proje takip MVP: ${server.url}`);
for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.on(signal, async () => { await server.stop(true); await client.close(); process.exit(0); });
}


