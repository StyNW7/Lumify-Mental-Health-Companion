# Store migrations

The SQL files are embedded by the Go migration runner. `001_initial.sql` is
the authoritative database DDL.
It retains the source file's outer `BEGIN` and `COMMIT`; the runner removes
only those two script-level statements and applies the effective body inside
one transaction together with its `schema_migrations` record.

`002_mobile_auth_time.sql` and `001_initial.sql` describe the original mobile
login handoff tables. They stay byte-for-byte unchanged because applied
migrations are checksummed; `009` removes those tables.

`009_password_auth.sql` drops `auth_flows` and `mobile_login_codes`. Lumify owns
sign-in: `password_credentials` holds each account's email and argon2id password
hash. There is no email-based password reset; signed-in people change their
password in Settings.
