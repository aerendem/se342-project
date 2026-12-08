import { useCallback, useEffect, useState, type FormEvent, type ReactNode } from "react";
import { Toaster, toast } from "sonner";
import { api, daysLeft, fmt, postJson, type Dashboard, type Group, type Meeting, type Submission, type Task, type User } from "./api";

// Plain status labels + "what does this mean for me" sentence, shown on every badge.
const STATUS: Record<string, [string, string]> = {
  todo: ["Yapılacak", "Henüz başlamadınız. Başlamak için aşağıdaki düğmeye basın."],
  in_progress: ["Devam ediyor", "Çalışıyorsunuz. Tesliminizi kartı açarak gönderebilirsiniz."],
  submitted: ["Teslim edildi, danışman bakıyor", "Yeni sürüm yüklenemez. Danışmanın değerlendirmesi bekleniyor."],
  revision_requested: ["Düzeltme istendi", "Danışmanın notunu okuyup yeni sürüm yükleyin."],
  approved: ["Onaylandı", "Tamamlandı. Yapılacak bir şey kalmadı."],
  pending: ["Onay bekliyor", "Danışmanın cevabı bekleniyor. Yapacak bir şey yok."],
  rejected: ["Reddedildi", "Bu saat onaylanmadı. Başka bir uygun saat seçebilirsiniz."],
  cancelled: ["İptal edildi", "Bu görüşme iptal oldu. Gerekirse yeni talep oluşturun."],
};
function Badge({ status }: { status: string }) {
  const cls = status === "approved" ? "ok" : status === "revision_requested" || status === "pending" ? "warn" : status === "rejected" || status === "cancelled" ? "bad" : "";
  return <span className={`badge ${cls}`}>{STATUS[status]?.[0] ?? status}</span>;
}

type Act = (fn: () => Promise<unknown>, successMsg?: string) => Promise<void>;

function Login({ onLogin }: { onLogin: (u: User) => void }) {
  const [error, setError] = useState("");
  async function tryLogin(email: string, password: string) {
    try {
      const user = await postJson<User>("/api/login", { email, password });
      onLogin(user);
      toast.success("Giriş başarılı. Hoş geldiniz!");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Giriş yapılamadı.");
    }
  }
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    void tryLogin(String(f.get("email") ?? ""), String(f.get("password") ?? ""));
  }
  return (
    <>
      <div className="card">
        <h2>Hoş geldiniz: hesabınızla giriş yapın</h2>
        <p className="help">Öğrenciyseniz kendi grubunuzu, danışmansanız sorumlu olduğunuz grupları görürsünüz.</p>
        {error && <div className="error">{error}</div>}
        <button className="big" onClick={() => void tryLogin("ogrenci1@example.test", "123456")}>Öğrenci olarak gir (demo)</button>
        <button className="big secondary" onClick={() => void tryLogin("danisman1@example.test", "123456")}>Danışman olarak gir (demo)</button>
        <hr className="sep" />
        <p className="help">veya kendi hesabınızla:</p>
        <form onSubmit={submit}>
          <label htmlFor="email">E-posta adresiniz</label>
          <input id="email" name="email" type="email" required autoComplete="username" placeholder="ornek@okul.edu.tr" />
          <label htmlFor="password">Parolanız</label>
          <input id="password" name="password" type="password" required autoComplete="current-password" />
          <button type="submit" className="big">Giriş yap</button>
        </form>
        <div className="demo">
          <strong>Sınav demosu için hazır hesaplar</strong> (parola hepsinde: <code>123456</code>)<br />
          Danışman: <code>danisman1@example.test</code><br />
          Öğrenci: <code>ogrenci1@example.test</code>, <code>ogrenci2@example.test</code><br />
          <span className="muted">Diğer demo hesapları: danisman2@, ogrenci3@, ogrenci4@ (aynı etki alanı).</span>
        </div>
      </div>
      <div className="card">
        <h2>Sistem nasıl çalışır?</h2>
        <ul>
          <li><strong>1.</strong> Danışman uygun görüşme saatlerini açar, öğrenci grup adına görüşme talep eder.</li>
          <li><strong>2.</strong> Danışman görevi (açıklama + son teslim tarihi) ile birlikte atar.</li>
          <li><strong>3.</strong> Öğrenci dosyasını teslim eder; danışman onaylar veya düzeltme isteyip not yazar. Eski sürümler silinmez.</li>
        </ul>
      </div>
    </>
  );
}

function NextStep({ user, data }: { user: User; data: Dashboard }) {
  let msg: string;
  if (user.role === "student") {
    const g = data.groups[0];
    if (!g) msg = "Önce grubunuzu oluşturun. Grup adını yazın, danışmanınızı ve varsa grup arkadaşınızı seçin.";
    else {
      const revision = g.tasks.find((t) => t.status === "revision_requested");
      const todo = g.tasks.find((t) => t.status === "todo" || t.status === "in_progress");
      const pending = g.meetings.some((m) => m.status === "pending");
      if (!g.project) msg = "Grubunuz hazır. Şimdi proje başlığınızı ve kısa açıklamanızı yazın (aşağıdaki formdan).";
      else if (revision) msg = `Önce düzeltme bekleyen görevle başlayın: “${revision.title}”: danışmanın notunu okuyup yeni sürüm yükleyin.`;
      else if (todo) msg = `Sıradaki görev: “${todo.title}”. ${todo.status === "todo" ? "Önce karta tıklayıp “Çalışmaya başladım”a basın, sonra dosyanızı teslim edin." : "Karta tıklayıp dosyanızı “Teslim et” bölümünden gönderin."}`;
      else if (!pending && g.free_slots.length) msg = "İsterseniz danışmanınızdan görüşme talep edebilirsiniz (aşağıda uygun saatler var).";
      else msg = "Şu an sizden beklenen bir işlem yok. Yeni görev veya görüşme cevabı geldiğinde burada belirecektir.";
    }
  } else {
    let review = 0, pending = 0;
    for (const g of data.groups) {
      pending += g.meetings.filter((m) => m.status === "pending").length;
      review += g.tasks.filter((t) => t.status === "submitted").length;
    }
    if (!data.groups.length) msg = "Henüz sorumlu olduğunuz bir grup yok. Bir öğrenci grup oluşturup sizi seçtiğinde grubunuz burada görünecektir.";
    else if (pending) msg = `${pending} görüşme talebi onayınızı bekliyor (aşağıda sarı işaretli). Önce onlara karar verin.`;
    else if (review) msg = `${review} teslim değerlendirme bekliyor. Kartı açıp notunuzu yazın ve onaylayın veya düzeltme isteyin.`;
    else msg = "Bekleyen iş yok. Dilerseniz uygun saat ekleyin veya grubunuza yeni görev atayın.";
  }
  return <div className="nextstep"><strong>Sıradaki adımınız:</strong><br />{msg}</div>;
}

function MeetingCard({ m, user, act }: { m: Meeting; user: User; act: Act }) {
  const decide = (decision: string, okMsg: string) =>
    act(() => postJson(`/api/meetings/${m.id}/decision`, { decision }), okMsg);
  return (
    <div className={`item${user.role === "advisor" && m.status === "pending" ? " attention" : ""}`}>
      <strong>{fmt(m.starts_at)} – {fmt(m.ends_at)}</strong> <Badge status={m.status} />
      <div>{m.note}: <span className="muted">{m.group_name}</span></div>
      <div className="muted">{STATUS[m.status]?.[1]}</div>
      {user.role === "advisor" && m.status === "pending" && <>
        <button onClick={() => void decide("approved", "Görüşme onaylandı. Öğrenci bunu panelinde görecek.")}>Bu görüşmeyi onayla</button>
        <button className="danger" onClick={() => void decide("rejected", "Görüşme reddedildi. Öğrenci başka saat seçebilir.")}>Reddet</button>
      </>}
      {(m.status === "pending" || m.status === "approved") &&
        <button className="secondary" onClick={() => void decide("cancelled", "Görüşme iptal edildi.")}>Görüşmeyi iptal et</button>}
    </div>
  );
}

function SubmissionView({ sub, task, user, act }: { sub: Submission; task: Task; user: User; act: Act }) {
  function doReview(form: HTMLFormElement, decision: string) {
    const feedback = String(new FormData(form).get("feedback") ?? "");
    void act(
      () => postJson("/api/reviews", { submissionId: sub.id, decision, feedback }),
      decision === "approved" ? "Teslim onaylandı, görev bitti olarak işaretlendi." : "Düzeltme isteğiniz öğrenciye iletildi; öğrenci yeni sürüm yükleyebilir.",
    );
  }
  return (
    <div className="item">
      <strong>Sürüm {sub.version}</strong>: {fmt(sub.submitted_at)} · {sub.uploader_name}
      {sub.is_late && <> <span className="badge bad">Geç teslim</span></>}
      {sub.note && <div className="muted">Notunuz: {sub.note}</div>}
      <ul>
        {sub.files.map((fl, i) => (
          <li key={fl.id}>Dosya {i + 1}: <a href={`/api/files/${fl.id}`}>{fl.original_name} dosyasını indir</a> <span className="muted">({Math.round(fl.size_bytes / 1024)} KB)</span></li>
        ))}
      </ul>
      {sub.review && (
        <div className={`reviewbox ${sub.review.decision === "approved" ? "ok" : "fix"}`}>
          <strong>Danışmanın değerlendirmesi:</strong> {sub.review.decision === "approved" ? "Onaylandı" : "Düzeltme istendi"}<br />{sub.review.feedback}
        </div>
      )}
      {user.role === "advisor" && sub.version === task.latest_version && !sub.review && (
        <form onSubmit={(e) => { e.preventDefault(); doReview(e.currentTarget, "approved"); }}>
          <label htmlFor={`fb-${sub.id}`}>Değerlendirme notunuz (zorunlu: öğrenciye aynen görünür)</label>
          <textarea id={`fb-${sub.id}`} name="feedback" required rows={3} placeholder="Örn. Giriş bölümü iyi; kaynakçayı ekleyip gönderin." />
          <button type="submit">Onayla ve bitir</button>
          <button type="button" className="danger" onClick={(e) => { const f = e.currentTarget.form; if (f) doReview(f, "revision_requested"); }}>Düzeltme iste (öğrenci yeni sürüm yükleyebilsin)</button>
        </form>
      )}
    </div>
  );
}

const PROGRESS: [string, string][] = [["todo", "Başlanmadı"], ["in_progress", "Çalışıyorum"], ["submitted", "Teslim ettim"], ["approved", "Danışman onayladı"]];

function TaskDetail({ task, user, act }: { task: Task; user: User; act: Act }) {
  const cur = task.status === "revision_requested" ? "submitted" : task.status;
  const idx = PROGRESS.findIndex(([s]) => s === cur);
  function submitWork(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    f.append("taskId", task.id);
    void act(async () => api("/api/submissions", { method: "POST", body: f }), "Tesliminiz alındı. Danışmanınız değerlendirdiğinde burada görünecek.");
  }
  return (
    <div className={`item${task.status === "revision_requested" ? " attention" : ""}`}>
      <strong style={{ fontSize: 17 }}>{task.title}</strong> <Badge status={task.status} />
      <div>{task.description}</div>
      <div className="muted">Son teslim: <strong>{fmt(task.due_at)}</strong>: {daysLeft(task.due_at)}</div>
      <div className="steps">
        {PROGRESS.map(([s, label], i) => <span key={s} className={i <= idx ? "on" : ""}>{label}</span>)}
        {task.status === "revision_requested" && <span className="on" style={{ background: "#8a5a1d" }}>Düzeltme bekleniyor</span>}
      </div>
      <div className="muted">{STATUS[task.status]?.[1]}</div>
      {user.role === "student" && task.status === "todo" &&
        <button onClick={() => void act(() => postJson(`/api/tasks/${task.id}/start`, {}), "Görev “devam ediyor” olarak işaretlendi. Artık teslim edebilirsiniz.")}>Çalışmaya başladım</button>}
      {task.submissions.map((sub) => <SubmissionView key={sub.id} sub={sub} task={task} user={user} act={act} />)}
      {user.role === "student" && (task.status === "todo" || task.status === "in_progress" || task.status === "revision_requested") && (
        <form onSubmit={submitWork}>
          <h3 style={{ marginTop: 16 }}>Teslim et</h3>
          <p className="help">PDF, ZIP veya DOCX dosyası seçin (en fazla 5 dosya, her biri en fazla 20 MB). Dosyanız kaydedilir; danışmanınız panelinde görür.</p>
          <label htmlFor={`files-${task.id}`}>1) Dosyalarınızı seçin</label>
          <input id={`files-${task.id}`} name="files" type="file" multiple required accept=".pdf,.zip,.docx" />
          <label htmlFor={`note-${task.id}`}>2) Varsa kısa bir not yazın (isteğe bağlı)</label>
          <input id={`note-${task.id}`} name="note" placeholder="Örn. İlk taslak, kaynakça sonra eklenecek" />
          <button type="submit" className="big">Teslimi gönder</button>
        </form>
      )}
      {user.role === "student" && task.status === "submitted" && <p className="help" style={{ marginTop: 10 }}>Tesliminiz danışmanınızda. Danışman karar verince burada görünecek; düzeltme isterse aynı yerden yeni sürüm yükleyebilirsiniz.</p>}
      {user.role === "student" && task.status === "approved" && <p className="help" style={{ marginTop: 10 }}>Bu görev onaylandı, yapacak bir şey kalmadı.</p>}
    </div>
  );
}

function dueTag(t: Task) {
  const ms = new Date(t.due_at).getTime() - Date.now();
  let cls = "", txt = fmt(t.due_at);
  if (t.status !== "approved" && ms < 0) { cls = " late"; txt += " (geçti)"; }
  else if (t.status !== "approved" && ms < 2 * 864e5) cls = " soon";
  return <span className={`duetag${cls}`}>Son teslim: {txt}</span>;
}

function TaskCard({ task, user, act, onOpen }: { task: Task; user: User; act: Act; onOpen: (t: Task) => void }) {
  const latest = task.submissions.at(-1);
  const stop = (e: React.MouseEvent) => e.stopPropagation();
  let action: ReactNode;
  if (user.role === "student" && task.status === "todo")
    action = <button onClick={(e) => { stop(e); void act(() => postJson(`/api/tasks/${task.id}/start`, {}), "Görev “devam ediyor” olarak işaretlendi. Artık teslim edebilirsiniz."); }}>Çalışmaya başla</button>;
  else if (user.role === "student" && task.status === "in_progress")
    action = <button onClick={(e) => { stop(e); onOpen(task); }}>Teslim et</button>;
  else if (user.role === "student" && task.status === "revision_requested")
    action = <button onClick={(e) => { stop(e); onOpen(task); }}>Yeni sürüm yükle</button>;
  else if (user.role === "advisor" && task.status === "submitted")
    action = <button onClick={(e) => { stop(e); onOpen(task); }}>Değerlendir</button>;
  else
    action = <button className="secondary" onClick={(e) => { stop(e); onOpen(task); }}>Kartı aç</button>;
  return (
    <div className="kcard" onClick={() => onOpen(task)}>
      <div className="ktitle">{task.title}</div>
      <div className="kdesc">{task.description}</div>
      {dueTag(task)}
      {latest && <div className="small muted" style={{ marginTop: 6 }}>Sürüm {latest.version} · {latest.files.length} dosya</div>}
      {latest?.review?.decision === "revision_requested" && (
        <div className="small" style={{ marginTop: 4 }}><strong>Düzeltme notu:</strong> {latest.review.feedback.slice(0, 90)}{latest.review.feedback.length > 90 ? "…" : ""}</div>
      )}
      {action}
    </div>
  );
}

const COLUMNS: [string, string, string][] = [
  ["todo", "Yapılacak", "Başlanmayı bekleyenler"],
  ["in_progress", "Devam Ediyor", "Öğrencinin üzerinde çalıştıkları"],
  ["submitted", "Teslim Edildi", "Danışman değerlendirmesi bekliyor"],
  ["revision_requested", "Düzeltme İstendi", "Yeni sürüm bekleniyor"],
  ["approved", "Onaylandı", "Bitmiş kartlar"],
];

function Board({ group, user, act, onOpen }: { group: Group; user: User; act: Act; onOpen: (t: Task) => void }) {
  return (
    <div className="board">
      {COLUMNS.map(([status, title, help]) => {
        const cards = group.tasks.filter((t) => t.status === status);
        return (
          <div className="col" key={status}>
            <div className="colhead"><strong>{title}</strong><span className="colcount">{cards.length}</span></div>
            <p className="colhelp">{help}</p>
            {cards.length ? cards.map((t) => <TaskCard key={t.id} task={t} user={user} act={act} onOpen={onOpen} />) : <div className="emptycard">Bu sütunda kart yok</div>}
          </div>
        );
      })}
    </div>
  );
}

function GroupSection({ group: g, user, act, onOpen }: { group: Group; user: User; act: Act; onOpen: (t: Task) => void }) {
  function requestMeeting(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const note = String(f.get("note") ?? "").trim();
    if (!note) { toast.error("Görüşme notu yazın: ne konuşmak istiyorsunuz?"); return; }
    void act(() => postJson("/api/meetings", { groupId: g.id, slotId: String(f.get("slotId")), note }), "Görüşme talebiniz gönderildi. Danışmanınız onaylayınca burada görünecek.");
  }
  function createProject(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    void act(() => postJson(`/api/groups/${g.id}/project`, { title: String(f.get("title")), description: String(f.get("description")) }), "Projeniz kaydedildi.");
  }
  function createTask(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const due = String(f.get("dueAt") ?? "");
    void act(() => postJson("/api/tasks", { groupId: g.id, title: String(f.get("title")), description: String(f.get("description")), dueAt: due ? new Date(due).toISOString() : "" }), "Görev öğrenciye atandı; öğrenci panelinde görebilir.");
  }
  return (
    <div className="card">
      <span className="stepnum">1</span><h2 style={{ display: "inline" }}>{g.name} grubu: {g.project?.title ?? "(proje henüz girilmedi)"}</h2>
      {g.project && <p>{g.project.description}</p>}
      <p className="muted">Danışman: <strong>{g.advisor_name ?? "henüz seçilmedi"}</strong> · Grup arkadaşlarınız: {g.members.map((m) => `${m.full_name}${m.email === user.email ? " (siz)" : ""}`).join(", ")}</p>
      {user.role === "student" && !g.project && (
        <form onSubmit={createProject}>
          <h3>Projenizi yazın</h3>
          <p className="help">Başlık ve kısa açıklama yeterlidir; sonra her zaman değiştirebilirsiniz.</p>
          <label htmlFor={`pt-${g.id}`}>Proje başlığı</label>
          <input id={`pt-${g.id}`} name="title" required placeholder="Örn. Öğrenci–Danışman Proje Takip Sistemi" />
          <label htmlFor={`pd-${g.id}`}>Proje açıklaması</label>
          <textarea id={`pd-${g.id}`} name="description" rows={3} required placeholder="Projeniz neyi çözecek?" />
          <button type="submit">Projeyi kaydet</button>
        </form>
      )}
      <h3><span className="stepnum">2</span>Görüşmeler</h3>
      <p className="help">Danışmanınızın açtığı saatlerden birini seçip notunuzu yazın. Danışmanınız onaylayınca görüşme kesinleşir.</p>
      {g.meetings.length ? g.meetings.map((m) => <MeetingCard key={m.id} m={m} user={user} act={act} />) : <p className="muted">Henüz görüşme talebiniz yok.</p>}
      {user.role === "student" && (g.free_slots.length ? (
        <form className="item" onSubmit={requestMeeting}>
          <label htmlFor={`slot-${g.id}`}>Uygun saat seçin</label>
          <select id={`slot-${g.id}`} name="slotId">
            {g.free_slots.map((s) => <option key={s.id} value={s.id}>{fmt(s.starts_at)} – {fmt(s.ends_at)}</option>)}
          </select>
          <label htmlFor={`mnote-${g.id}`}>Ne konuşmak istiyorsunuz? (zorunlu)</label>
          <input id={`mnote-${g.id}`} name="note" placeholder="Örn. Gereksinim taslağını göstereceğiz" />
          <button type="submit">Görüşme talebi gönder</button>
        </form>
      ) : g.advisor_id ? <p className="muted">Danışmanınız henüz uygun saat açmadı. Saat açınca burada görünecek.</p>
        : <p className="muted">Grubunuza danışman seçilmediği için görüşme talep edemezsiniz.</p>)}
      <h3><span className="stepnum">3</span>Görev Panosu</h3>
      <p className="help">Kartlar soldan sağa ilerler: <strong>Yapılacak → Devam Ediyor → Teslim Edildi → Düzeltme/Onay</strong>. Bir karta tıklayınca detay açılır; teslim ve değerlendirme orada yapılır. Diğer sütunlar için panoyu sağa kaydırın →</p>
      {user.role === "advisor" && (
        <form className="item" style={{ border: "2px dashed #205c4b" }} onSubmit={createTask}>
          <strong>+ Yeni görev kartı ekle</strong>
          <label htmlFor={`tt-${g.id}`}>Görev başlığı</label>
          <input id={`tt-${g.id}`} name="title" required placeholder="Örn. Gereksinim analizini hazırlayın" />
          <label htmlFor={`td-${g.id}`}>Açıklama (öğrenci kartta bunu okuyacak)</label>
          <textarea id={`td-${g.id}`} name="description" rows={2} required placeholder="Ne yapılacak, hangi dosyalar teslim edilecek?" />
          <label htmlFor={`tdu-${g.id}`}>Son teslim tarihi</label>
          <input id={`tdu-${g.id}`} name="dueAt" type="datetime-local" required />
          <button type="submit">Kartı panoya ekle</button>
        </form>
      )}
      <Board group={g} user={user} act={act} onOpen={onOpen} />
    </div>
  );
}

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [data, setData] = useState<Dashboard | null>(null);
  const [checkedSession, setCheckedSession] = useState(false);
  const [openTaskId, setOpenTaskId] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try { setData(await api<Dashboard>("/api/dashboard")); }
    catch { /* toast/act surface errors; keep last data on screen */ }
  }, []);

  useEffect(() => {
    api<User>("/api/me").then((u) => { setUser(u); }).catch(() => {}).finally(() => setCheckedSession(true));
  }, []);
  useEffect(() => { if (user) void refresh(); }, [user, refresh]);
  useEffect(() => {
    if (!openTaskId) return;
    const close = (e: KeyboardEvent) => { if (e.key === "Escape") setOpenTaskId(null); };
    document.addEventListener("keydown", close);
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", close); document.body.style.overflow = ""; };
  }, [openTaskId]);

  // Every mutating action goes through Sonner's promise toast, then refreshes data.
  const act: Act = async (fn, successMsg) => {
    try {
      await toast.promise((async () => fn())(), {
        loading: "İşlem yapılıyor…",
        success: successMsg ?? "İşleminiz tamamlandı.",
        error: (err: unknown) => (err instanceof Error ? err.message : "Hata oluştu"),
      });
      await refresh();
    } catch { /* toast.promise already showed the error */ }
  };

  async function logout() {
    await fetch("/api/logout", { method: "POST" }).catch(() => {});
    setUser(null); setData(null);
  }
  function createGroup(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const get = (k: string) => String(f.get(k) ?? "").trim();
    void act(() => postJson("/api/groups", { name: get("name"), advisorId: get("advisorId") || null, secondEmail: get("secondEmail"), projectTitle: get("title"), projectDescription: get("description") }),
      "Grubunuz oluşturuldu. Artık görüşme talep edebilir ve görevleri takip edebilirsiniz.");
  }
  function createSlot(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const iso = (k: string) => { const v = String(f.get(k) ?? ""); return v ? new Date(v).toISOString() : ""; };
    void act(() => postJson("/api/slots", { startsAt: iso("startsAt"), endsAt: iso("endsAt") }), "Uygun saatiniz öğrencilerinize açıldı. Artık görüşme talep edebilirler.");
  }

  const selectedTask = openTaskId && data
    ? data.groups.flatMap((g) => g.tasks).find((t) => t.id === openTaskId) ?? null
    : null;

  return (
    <>
      <header className="top">
        <div className="headrow">
          <div>
            <h1>Öğrenci–Danışman Proje Takip Sistemi</h1>
            <p>Görüşme • Görev • Teslim • Geri bildirim</p>
          </div>
          {user && (
            <span>
              <span style={{ marginRight: 10 }}>{user.full_name} ({user.role === "advisor" ? "Danışman" : "Öğrenci"})</span>
              <button className="secondary" onClick={() => void logout()}>Çıkış yap</button>
            </span>
          )}
        </div>
      </header>
      <main>
        {!checkedSession && <p>Yükleniyor…</p>}
        {checkedSession && !user && <Login onLogin={setUser} />}
        {user && data && (
          <>
            <div className="card" style={{ padding: "14px 20px" }}>
              <strong style={{ fontSize: 18 }}>Merhaba {user.full_name.split(" ")[0]}, hoş geldiniz.</strong>{" "}
              <span className="muted">Rolünüz: {user.role === "advisor" ? "Danışman" : "Öğrenci"}</span>
            </div>
            <NextStep user={user} data={data} />
            {user.role === "student" && !data.groups.length && (
              <div className="card">
                <span className="stepnum">1</span><h2 style={{ display: "inline" }}>Önce grubunuzu oluşturun</h2>
                <p className="help">En fazla 2 kişi olursunuz. Tek başınıza da grup kurabilirsiniz; danışmanınızı seçin. Bir öğrenci yalnızca bir grupta olabilir.</p>
                <form onSubmit={createGroup}>
                  <label htmlFor="gname">Grup adı</label>
                  <input id="gname" name="name" required placeholder="Örn. Yıldız Grubu" />
                  <label htmlFor="gadv">Danışmanınız</label>
                  <select id="gadv" name="advisorId">{data.advisors.map((a) => <option key={a.id} value={a.id}>{a.full_name} ({a.email})</option>)}</select>
                  <label htmlFor="gsecond">Grup arkadaşınızın e-postası (yoksa boş bırakın)</label>
                  <input id="gsecond" name="secondEmail" type="email" placeholder="ogrenci3@example.test" />
                  <label htmlFor="gtitle">Proje başlığı</label>
                  <input id="gtitle" name="title" placeholder="Örn. Kütüphane Rezervasyon Sistemi" />
                  <label htmlFor="gdesc">Proje açıklaması (birkaç cümle)</label>
                  <textarea id="gdesc" name="description" rows={3} placeholder="Projeniz ne yapacak, kimin için?" />
                  <button type="submit" className="big">Grubumu oluştur</button>
                </form>
              </div>
            )}
            {user.role === "advisor" && (
              <div className="card">
                <span className="stepnum">0</span><h2 style={{ display: "inline" }}>Uygun saat ekleyin</h2>
                <p className="help">Öğrencilerinizin sizden görüşme isteyebilmesi için önce müsait olduğunuz bir aralık yazın. Çakışan saatler kabul edilmez.</p>
                <form onSubmit={createSlot}>
                  <div className="row">
                    <div><label htmlFor="sstart">Başlangıç</label><input id="sstart" name="startsAt" type="datetime-local" required /></div>
                    <div><label htmlFor="send">Bitiş</label><input id="send" name="endsAt" type="datetime-local" required /></div>
                  </div>
                  <button type="submit">Bu saati ekle</button>
                </form>
              </div>
            )}
            {data.groups.map((g) => <GroupSection key={g.id} group={g} user={user} act={act} onOpen={(t) => setOpenTaskId(t.id)} />)}
            {user.role === "advisor" && !data.groups.length && (
              <div className="card"><p className="muted">Henüz sorumlu olduğunuz grup yok. Bir öğrenci grup oluşturup sizi danışman seçtiğinde grubunuz burada görünecektir.</p></div>
            )}
          </>
        )}
      </main>
      {selectedTask && user && (
        <div className="modalwrap" onClick={(e) => { if (e.target === e.currentTarget) setOpenTaskId(null); }}>
          <div className="modalbox">
            <button className="secondary" style={{ float: "right", margin: "0 0 8px" }} onClick={() => setOpenTaskId(null)}>× Kapat</button>
            <TaskDetail task={selectedTask} user={user} act={act} />
          </div>
        </div>
      )}
      <Toaster richColors position="bottom-center" />
    </>
  );
}



