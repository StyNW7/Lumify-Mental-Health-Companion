-- Short self-checks for the Detect stage: the WHO-5 Well-Being Index and a
-- Digital Balance check on screen habits. Scores are computed by the server.
CREATE TABLE wellbeing_checks (
 id uuid PRIMARY KEY,
 owner_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
 kind text NOT NULL CHECK (kind IN ('who5','digital_balance')),
 answers smallint[] NOT NULL CHECK (cardinality(answers) BETWEEN 5 AND 6),
 score smallint NOT NULL CHECK (score BETWEEN 0 AND 100),
 band text NOT NULL CHECK (band IN ('low','fair','good')),
 created_at timestamptz NOT NULL DEFAULT now(),
 updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX wellbeing_checks_owner ON wellbeing_checks(owner_id, created_at DESC, id DESC);

-- Completed focus sessions (Support: focus & mindful breaks).
CREATE TABLE focus_sessions (
 id uuid PRIMARY KEY,
 owner_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
 minutes smallint NOT NULL CHECK (minutes BETWEEN 1 AND 180),
 completed_at timestamptz NOT NULL DEFAULT now(),
 created_at timestamptz NOT NULL DEFAULT now(),
 updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX focus_sessions_owner ON focus_sessions(owner_id, completed_at DESC, id DESC);

-- When the shared demo accounts were last seeded (one row).
CREATE TABLE demo_state (
 id smallint PRIMARY KEY CHECK (id = 1),
 seeded_at timestamptz NOT NULL
);
