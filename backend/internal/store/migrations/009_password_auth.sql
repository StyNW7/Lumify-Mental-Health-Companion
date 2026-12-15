-- Lumify owns sign-in. The old login handoff tables are gone; accounts now sign in
-- with an email address and a password hashed with argon2id.
DROP TABLE IF EXISTS mobile_login_codes;
DROP TABLE IF EXISTS auth_flows;

CREATE TABLE password_credentials (
 owner_id uuid PRIMARY KEY REFERENCES profiles(id) ON DELETE CASCADE,
 email varchar(254) NOT NULL CHECK (email = lower(email) AND position('@' in email) > 1),
 password_hash text NOT NULL,
 failed_attempts integer NOT NULL DEFAULT 0 CHECK (failed_attempts >= 0),
 locked_until timestamptz,
 created_at timestamptz NOT NULL DEFAULT now(),
 updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX password_credentials_email ON password_credentials(email);
