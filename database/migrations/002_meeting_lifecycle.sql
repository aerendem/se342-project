CREATE FUNCTION validate_meeting_lifecycle() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.status <> 'pending' THEN RAISE EXCEPTION 'New meeting must be pending' USING ERRCODE = '23514'; END IF;
    IF EXISTS (SELECT 1 FROM availability_slots WHERE id = NEW.slot_id AND starts_at <= clock_timestamp()) THEN
      RAISE EXCEPTION 'Cannot request a past meeting' USING ERRCODE = '23514';
    END IF;
  ELSE
    IF (NEW.group_id,NEW.slot_id,NEW.advisor_id,NEW.requested_by,NEW.note,NEW.created_at)
       IS DISTINCT FROM (OLD.group_id,OLD.slot_id,OLD.advisor_id,OLD.requested_by,OLD.note,OLD.created_at) THEN
      RAISE EXCEPTION 'Meeting identity and original request are immutable' USING ERRCODE = '23514';
    END IF;
    IF NEW.status <> OLD.status AND NOT (
      (OLD.status = 'pending' AND NEW.status IN ('approved','rejected','cancelled')) OR
      (OLD.status = 'approved' AND NEW.status = 'cancelled')
    ) THEN RAISE EXCEPTION 'Invalid meeting transition' USING ERRCODE = '23514'; END IF;
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER meeting_lifecycle BEFORE INSERT OR UPDATE ON meetings FOR EACH ROW EXECUTE FUNCTION validate_meeting_lifecycle();

CREATE FUNCTION freeze_slot_with_meeting() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF EXISTS (SELECT 1 FROM meetings WHERE slot_id = OLD.id) THEN
    RAISE EXCEPTION 'Requested slots are immutable; cancel and create another slot' USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER slot_freeze BEFORE UPDATE ON availability_slots FOR EACH ROW EXECUTE FUNCTION freeze_slot_with_meeting();
