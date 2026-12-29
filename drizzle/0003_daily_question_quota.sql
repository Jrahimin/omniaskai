-- Who asked, so today's answers can be counted: 'user:<id>' or 'guest:<cookie id>'.
-- Empty on questions asked before this change.
ALTER TABLE conversation_turn_operation ADD COLUMN asker_id text;

CREATE INDEX conversation_turn_operation_asker_started_idx
  ON conversation_turn_operation (asker_id, started_at)
  WHERE asker_id IS NOT NULL;
