// Thin API client + response types for the JSON API in src/server.ts.
export interface User { id: string; email: string; full_name: string; role: "student" | "advisor" }
export interface AdvisorRef { id: string; full_name: string; email: string }
export interface Member { full_name: string; email: string; member_no: number }
export interface Meeting { id: string; status: string; note: string; group_name: string; starts_at: string; ends_at: string }
export interface Slot { id: string; starts_at: string; ends_at: string }
export interface SubmissionFile { id: string; original_name: string; size_bytes: number }
export interface Review { decision: string; feedback: string; created_at: string }
export interface Submission {
  id: string; version: number; note: string; submitted_at: string; is_late: boolean;
  uploader_name: string; files: SubmissionFile[]; review: Review | null;
}
export interface Task {
  id: string; title: string; description: string; due_at: string; status: string;
  work_started: boolean; latest_version: number; submissions: Submission[];
}
export interface Group {
  id: string; name: string; advisor_id: string | null; advisor_name: string | null;
  members: Member[]; project: { title: string; description: string } | null;
  meetings: Meeting[]; free_slots: Slot[]; tasks: Task[];
}
export interface Dashboard { user: User; advisors: AdvisorRef[]; groups: Group[] }

export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, init);
  const data = (await res.json().catch(() => ({}))) as { error?: string };
  if (!res.ok) throw new Error(data.error ?? `Hata ${res.status}`);
  return data as T;
}
export const postJson = <T>(path: string, body: unknown) =>
  api<T>(path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

export const fmt = (d: string) =>
  new Date(d).toLocaleString("tr-TR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

export function daysLeft(due: string): string {
  const ms = new Date(due).getTime() - Date.now();
  const days = Math.ceil(Math.abs(ms) / 864e5);
  if (ms >= 0) return days === 0 ? "Bugün son gün!" : `${days} gün kaldı`;
  return `${days} gün geçti (geç teslim kabul edilir)`;
}
