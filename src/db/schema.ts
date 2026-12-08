import { pgEnum, pgTable, uuid, text, timestamp, smallint, integer, boolean } from "drizzle-orm/pg-core";

// SQL migrations are authoritative for CHECKs, composite FKs, indexes and triggers.
// These models map every persisted domain column and provide inferred TS types.
export const userRole = pgEnum("user_role", ["student", "advisor"]);
export const meetingStatus = pgEnum("meeting_status", ["pending", "approved", "rejected", "cancelled"]);
export const reviewDecision = pgEnum("review_decision", ["approved", "revision_requested"]);
const id = () => uuid("id").defaultRandom().primaryKey();
const createdAt = () => timestamp("created_at", { withTimezone: true }).defaultNow().notNull();

export const users = pgTable("users", {
  id: id(), email: text("email").notNull(), fullName: text("full_name").notNull(),
  role: userRole("role").notNull(), passwordHash: text("password_hash"), createdAt: createdAt(),
});
export const groups = pgTable("project_groups", {
  id: id(), name: text("name").notNull(), createdBy: uuid("created_by").notNull(),
  advisorId: uuid("advisor_id"), createdAt: createdAt(),
});
export const groupMembers = pgTable("group_members", {
  groupId: uuid("group_id").notNull(), studentId: uuid("student_id").notNull(),
  memberNo: smallint("member_no").notNull(), joinedAt: timestamp("joined_at", { withTimezone: true }).defaultNow().notNull(),
});
export const projects = pgTable("projects", {
  id: id(), groupId: uuid("group_id").notNull(), title: text("title").notNull(),
  description: text("description").notNull(), createdAt: createdAt(),
});
export const availabilitySlots = pgTable("availability_slots", {
  id: id(), advisorId: uuid("advisor_id").notNull(),
  startsAt: timestamp("starts_at", { withTimezone: true }).notNull(),
  endsAt: timestamp("ends_at", { withTimezone: true }).notNull(), createdAt: createdAt(),
});
export const meetings = pgTable("meetings", {
  id: id(), groupId: uuid("group_id").notNull(), slotId: uuid("slot_id").notNull(),
  advisorId: uuid("advisor_id").notNull(), requestedBy: uuid("requested_by").notNull(),
  status: meetingStatus("status").default("pending").notNull(),
  note: text("note").notNull(), createdAt: createdAt(),
});
export const tasks = pgTable("tasks", {
  id: id(), groupId: uuid("group_id").notNull(), assignedBy: uuid("assigned_by").notNull(),
  title: text("title").notNull(), description: text("description").notNull(),
  dueAt: timestamp("due_at", { withTimezone: true }).notNull(),
  workStarted: boolean("work_started").default(false).notNull(), createdAt: createdAt(),
});
export const submissions = pgTable("submissions", {
  id: id(), taskId: uuid("task_id").notNull(), groupId: uuid("group_id").notNull(),
  uploadedBy: uuid("uploaded_by").notNull(), version: integer("version").notNull(),
  note: text("note").notNull(), submittedAt: timestamp("submitted_at", { withTimezone: true }).defaultNow().notNull(),
  dueAtSnapshot: timestamp("due_at_snapshot", { withTimezone: true }).notNull(),
  isLate: boolean("is_late").notNull(),
});
export const submissionFiles = pgTable("submission_files", {
  id: id(), submissionId: uuid("submission_id").notNull(), fileNo: smallint("file_no").notNull(),
  originalName: text("original_name").notNull(), storageKey: text("storage_key").notNull(),
  mediaType: text("media_type").notNull(), sizeBytes: integer("size_bytes").notNull(),
  sha256: text("sha256").notNull(), createdAt: createdAt(),
});
export const reviews = pgTable("reviews", {
  id: id(), submissionId: uuid("submission_id").notNull(), taskId: uuid("task_id").notNull(),
  reviewerId: uuid("reviewer_id").notNull(), decision: reviewDecision("decision").notNull(),
  feedback: text("feedback").notNull(), createdAt: createdAt(),
});

export type User = typeof users.$inferSelect;
export type ProjectGroup = typeof groups.$inferSelect;
export type GroupMember = typeof groupMembers.$inferSelect;
export type Project = typeof projects.$inferSelect;
export type AvailabilitySlot = typeof availabilitySlots.$inferSelect;
export type Meeting = typeof meetings.$inferSelect;
export type Task = typeof tasks.$inferSelect;
export type Submission = typeof submissions.$inferSelect;
export type SubmissionFile = typeof submissionFiles.$inferSelect;
export type Review = typeof reviews.$inferSelect;
