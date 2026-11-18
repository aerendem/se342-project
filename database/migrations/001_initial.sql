CREATE TYPE user_role AS ENUM ('student', 'advisor');
CREATE TYPE meeting_status AS ENUM ('pending', 'approved', 'rejected', 'cancelled');
CREATE TYPE review_decision AS ENUM ('approved', 'revision_requested');

CREATE TABLE users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL CHECK (email = lower(email) AND email ~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'),
  full_name text NOT NULL CHECK (length(trim(full_name)) BETWEEN 1 AND 150),
  role user_role NOT NULL,
  password_hash text, -- NULL means a provisioned account that cannot log in yet.
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (email)
);

CREATE TABLE project_groups (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (length(trim(name)) BETWEEN 1 AND 100),
  created_by uuid NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  advisor_id uuid REFERENCES users(id) ON DELETE RESTRICT,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (id, advisor_id)
);

CREATE TABLE group_members (
  group_id uuid NOT NULL REFERENCES project_groups(id) ON DELETE RESTRICT,
  student_id uuid NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  member_no smallint NOT NULL CHECK (member_no IN (1, 2)),
  joined_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (group_id, member_no),
  UNIQUE (student_id),
  UNIQUE (group_id, student_id)
);
-- A group must contain its creator at commit, so it can never be empty.
ALTER TABLE project_groups ADD CONSTRAINT group_creator_is_member
  FOREIGN KEY (id, created_by) REFERENCES group_members(group_id, student_id)
  DEFERRABLE INITIALLY DEFERRED;

CREATE TABLE projects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id uuid NOT NULL UNIQUE REFERENCES project_groups(id) ON DELETE RESTRICT,
  title text NOT NULL CHECK (length(trim(title)) BETWEEN 1 AND 200),
  description text NOT NULL CHECK (length(trim(description)) BETWEEN 1 AND 5000),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE availability_slots (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  advisor_id uuid NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  starts_at timestamptz NOT NULL,
  ends_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (ends_at > starts_at),
  UNIQUE (id, advisor_id)
);
CREATE EXTENSION IF NOT EXISTS btree_gist;
ALTER TABLE availability_slots ADD CONSTRAINT advisor_slots_do_not_overlap
  EXCLUDE USING gist (advisor_id WITH =, tstzrange(starts_at, ends_at, '[)') WITH &&);

CREATE TABLE meetings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id uuid NOT NULL,
  slot_id uuid NOT NULL,
  advisor_id uuid NOT NULL,
  requested_by uuid NOT NULL,
  status meeting_status NOT NULL DEFAULT 'pending',
  note text NOT NULL CHECK (length(trim(note)) BETWEEN 1 AND 2000),
  created_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (slot_id, advisor_id) REFERENCES availability_slots(id, advisor_id) ON DELETE RESTRICT,
  FOREIGN KEY (group_id, advisor_id) REFERENCES project_groups(id, advisor_id) ON DELETE RESTRICT,
  FOREIGN KEY (group_id, requested_by) REFERENCES group_members(group_id, student_id) ON DELETE RESTRICT
);
CREATE UNIQUE INDEX one_active_meeting_per_slot ON meetings(slot_id) WHERE status IN ('pending', 'approved');
CREATE INDEX meetings_group_idx ON meetings(group_id);

CREATE TABLE tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id uuid NOT NULL,
  assigned_by uuid NOT NULL,
  title text NOT NULL CHECK (length(trim(title)) BETWEEN 1 AND 200),
  description text NOT NULL CHECK (length(trim(description)) BETWEEN 1 AND 5000),
  due_at timestamptz NOT NULL,
  work_started boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (due_at > created_at),
  FOREIGN KEY (group_id, assigned_by) REFERENCES project_groups(id, advisor_id) ON DELETE RESTRICT,
  UNIQUE (id, group_id),
  UNIQUE (id, assigned_by)
);
CREATE INDEX tasks_group_due_idx ON tasks(group_id, due_at);

CREATE TABLE submissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  task_id uuid NOT NULL,
  group_id uuid NOT NULL,
  uploaded_by uuid NOT NULL,
  version integer NOT NULL CHECK (version > 0),
  note text NOT NULL DEFAULT '' CHECK (length(note) <= 5000),
  submitted_at timestamptz NOT NULL DEFAULT now(),
  due_at_snapshot timestamptz NOT NULL,
  is_late boolean NOT NULL,
  FOREIGN KEY (task_id, group_id) REFERENCES tasks(id, group_id) ON DELETE RESTRICT,
  FOREIGN KEY (group_id, uploaded_by) REFERENCES group_members(group_id, student_id) ON DELETE RESTRICT,
  UNIQUE (task_id, version),
  UNIQUE (id, task_id)
);

CREATE TABLE submission_files (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  submission_id uuid NOT NULL REFERENCES submissions(id) ON DELETE RESTRICT,
  file_no smallint NOT NULL CHECK (file_no BETWEEN 1 AND 5),
  original_name text NOT NULL CHECK (length(trim(original_name)) BETWEEN 1 AND 255),
  storage_key text NOT NULL UNIQUE CHECK (length(storage_key) BETWEEN 1 AND 500 AND storage_key !~ '(^/|(^|/)\.\.(/|$))'),
  media_type text NOT NULL CHECK (media_type IN ('application/pdf', 'application/zip', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document')),
  size_bytes integer NOT NULL CHECK (size_bytes BETWEEN 1 AND 20971520),
  sha256 text NOT NULL CHECK (sha256 ~ '^[0-9a-f]{64}$'),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (submission_id, file_no)
);

CREATE TABLE reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  submission_id uuid NOT NULL UNIQUE,
  task_id uuid NOT NULL,
  reviewer_id uuid NOT NULL,
  decision review_decision NOT NULL,
  feedback text NOT NULL CHECK (length(trim(feedback)) BETWEEN 1 AND 5000),
  created_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (submission_id, task_id) REFERENCES submissions(id, task_id) ON DELETE RESTRICT,
  FOREIGN KEY (task_id, reviewer_id) REFERENCES tasks(id, assigned_by) ON DELETE RESTRICT
);

CREATE FUNCTION validate_role() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE actor uuid; expected user_role;
BEGIN
  IF TG_TABLE_NAME = 'group_members' THEN actor := NEW.student_id; expected := 'student';
  ELSIF TG_TABLE_NAME = 'project_groups' THEN
    IF NOT EXISTS (SELECT 1 FROM users WHERE id = NEW.created_by AND role = 'student') THEN
      RAISE EXCEPTION 'Group creator must be a student' USING ERRCODE = '23514';
    END IF;
    actor := NEW.advisor_id; expected := 'advisor';
  ELSE actor := NEW.advisor_id; expected := 'advisor';
  END IF;
  IF actor IS NOT NULL AND NOT EXISTS (SELECT 1 FROM users WHERE id = actor AND role = expected) THEN
    RAISE EXCEPTION 'Invalid user role for %', TG_TABLE_NAME USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER group_role_check BEFORE INSERT OR UPDATE ON project_groups FOR EACH ROW EXECUTE FUNCTION validate_role();
CREATE TRIGGER member_role_check BEFORE INSERT OR UPDATE ON group_members FOR EACH ROW EXECUTE FUNCTION validate_role();
CREATE TRIGGER slot_role_check BEFORE INSERT OR UPDATE ON availability_slots FOR EACH ROW EXECUTE FUNCTION validate_role();

CREATE FUNCTION prevent_role_change() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.role <> OLD.role THEN RAISE EXCEPTION 'Role changes are outside MVP scope' USING ERRCODE = '23514'; END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER user_role_immutable BEFORE UPDATE ON users FOR EACH ROW EXECUTE FUNCTION prevent_role_change();

CREATE FUNCTION prepare_submission() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE deadline timestamptz; last_version integer; last_decision review_decision;
BEGIN
  SELECT due_at INTO deadline FROM tasks WHERE id = NEW.task_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Task does not exist' USING ERRCODE = '23503'; END IF;
  SELECT s.version, r.decision INTO last_version, last_decision
    FROM submissions s LEFT JOIN reviews r ON r.submission_id = s.id
    WHERE s.task_id = NEW.task_id ORDER BY s.version DESC LIMIT 1;
  IF last_version IS NOT NULL AND last_decision IS DISTINCT FROM 'revision_requested'::review_decision THEN
    RAISE EXCEPTION 'Only a revision request permits a new submission' USING ERRCODE = '23514';
  END IF;
  NEW.version := coalesce(last_version, 0) + 1;
  NEW.submitted_at := clock_timestamp();
  NEW.due_at_snapshot := deadline;
  NEW.is_late := NEW.submitted_at > deadline;
  RETURN NEW;
END $$;
CREATE TRIGGER submission_prepare BEFORE INSERT ON submissions FOR EACH ROW EXECUTE FUNCTION prepare_submission();

CREATE FUNCTION validate_review() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  PERFORM 1 FROM tasks WHERE id = NEW.task_id FOR UPDATE;
  IF NEW.submission_id IS DISTINCT FROM (SELECT id FROM submissions WHERE task_id = NEW.task_id ORDER BY version DESC LIMIT 1) THEN
    RAISE EXCEPTION 'Only the latest submission can be reviewed' USING ERRCODE = '23514';
  END IF;
  NEW.created_at := clock_timestamp();
  RETURN NEW;
END $$;
CREATE TRIGGER review_validate BEFORE INSERT ON reviews FOR EACH ROW EXECUTE FUNCTION validate_review();

CREATE FUNCTION preserve_history() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN RAISE EXCEPTION 'Submission history is immutable' USING ERRCODE = '23514'; END $$;
CREATE TRIGGER submissions_immutable BEFORE UPDATE OR DELETE ON submissions FOR EACH ROW EXECUTE FUNCTION preserve_history();
CREATE TRIGGER files_immutable BEFORE UPDATE OR DELETE ON submission_files FOR EACH ROW EXECUTE FUNCTION preserve_history();
CREATE TRIGGER reviews_immutable BEFORE UPDATE OR DELETE ON reviews FOR EACH ROW EXECUTE FUNCTION preserve_history();

CREATE FUNCTION require_submission_file() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM submission_files WHERE submission_id = NEW.id) THEN
    RAISE EXCEPTION 'Submission requires at least one file' USING ERRCODE = '23514';
  END IF;
  RETURN NULL;
END $$;
CREATE CONSTRAINT TRIGGER submission_has_file AFTER INSERT ON submissions
  DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION require_submission_file();

CREATE FUNCTION freeze_reviewed_files() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE submission_task uuid;
BEGIN
  SELECT task_id INTO submission_task FROM submissions WHERE id = NEW.submission_id;
  PERFORM 1 FROM tasks WHERE id = submission_task FOR UPDATE;
  IF EXISTS (SELECT 1 FROM reviews WHERE submission_id = NEW.submission_id) THEN
    RAISE EXCEPTION 'Reviewed submissions cannot receive new files' USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER files_review_lock BEFORE INSERT ON submission_files FOR EACH ROW EXECUTE FUNCTION freeze_reviewed_files();

CREATE VIEW task_progress AS
SELECT t.*, CASE
  WHEN r.decision = 'approved' THEN 'approved'
  WHEN r.decision = 'revision_requested' THEN 'revision_requested'
  WHEN s.id IS NOT NULL THEN 'submitted'
  WHEN t.work_started THEN 'in_progress' ELSE 'todo' END AS status
FROM tasks t
LEFT JOIN LATERAL (SELECT * FROM submissions WHERE task_id = t.id ORDER BY version DESC LIMIT 1) s ON true
LEFT JOIN reviews r ON r.submission_id = s.id;

-- This is a query helper, not authentication or RLS. Only a future trusted API
-- may choose actor_id after authentication; clients must never connect directly.
CREATE FUNCTION can_access_group(actor_id uuid, target_group_id uuid) RETURNS boolean
LANGUAGE sql STABLE AS $$
  SELECT EXISTS (SELECT 1 FROM group_members WHERE group_id = target_group_id AND student_id = actor_id)
    OR EXISTS (SELECT 1 FROM project_groups WHERE id = target_group_id AND advisor_id = actor_id)
$$;
