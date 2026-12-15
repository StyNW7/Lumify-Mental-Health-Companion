-- Serverless hosting keeps no state in process memory between requests.
-- Unsaved review drafts (encrypted), live safety offers and encrypted export
-- objects therefore live here, each with an expiry that retention enforces.
CREATE TABLE session_drafts (
 session_id uuid PRIMARY KEY REFERENCES conversation_sessions(id) ON DELETE CASCADE,
 owner_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
 generation bigint NOT NULL,
 payload bytea NOT NULL,
 key_version text NOT NULL,
 expires_at timestamptz NOT NULL
);
CREATE INDEX session_drafts_owner ON session_drafts(owner_id);

CREATE TABLE pending_safety_events (
 id uuid PRIMARY KEY,
 owner_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
 session_id uuid,
 reason_code text NOT NULL CHECK(reason_code IN ('help_requested','serious_signal')),
 expires_at timestamptz NOT NULL
);
CREATE INDEX pending_safety_events_owner ON pending_safety_events(owner_id);

CREATE TABLE private_objects (
 key uuid PRIMARY KEY,
 data bytea NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now()
);
