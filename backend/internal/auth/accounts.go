package auth

import (
	"context"
	"errors"
	"net/http"
	"time"

	"github.com/StyNW7/Lumify/backend/internal/platform"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgconn"
)

const (
	maxFailedAttempts  = 8
	lockoutDuration    = 15 * time.Minute
	localAccountIssuer = "lumify"
)

func invalidCredentials() error {
	return platform.Fail(http.StatusUnauthorized, "invalid_credentials", "The email or password is incorrect.")
}

func wrongPassword() error {
	return platform.Fail(http.StatusBadRequest, "invalid_credentials", "That password is not correct.")
}

func emailTaken() error {
	return platform.Fail(http.StatusConflict, "email_taken", "An account with this email already exists. Sign in instead.")
}

// createWebSession stores a new browser session and returns its cookie.
func createWebSession(ctx context.Context, tx pgx.Tx, owner string) (string, error) {
	token := platform.Token()
	now := time.Now().UTC()
	expires := now.Add(webSessionLifetime)
	if _, err := tx.Exec(ctx, `INSERT INTO auth_sessions(id,owner_id,access_hash,client,authenticated_at,last_used_at,access_expires_at,refresh_expires_at) VALUES($1,$2,$3,'web',$4,$4,$5,$5)`, platform.ID(), owner, platform.Hash(token), now, expires); err != nil {
		return "", err
	}
	// Keep the session table small: drop this account's ended sessions.
	if _, err := tx.Exec(ctx, `DELETE FROM auth_sessions WHERE owner_id=$1 AND (revoked_at IS NOT NULL OR access_expires_at<now())`, owner); err != nil {
		return "", err
	}
	return sessionCookie(token, expires, false), nil
}

func (s *Service) signUp(ctx context.Context, r *platform.Request) (platform.Result, error) {
	rawEmail, err := requestString(r, "email")
	if err != nil {
		return platform.Result{}, err
	}
	email, err := normalizeEmail(rawEmail)
	if err != nil {
		return platform.Result{}, err
	}
	password, err := requestString(r, "password")
	if err != nil {
		return platform.Result{}, err
	}
	if err = validatePassword(password); err != nil {
		return platform.Result{}, err
	}
	rawName, err := requestString(r, "display_name")
	if err != nil {
		return platform.Result{}, err
	}
	name, err := validateDisplayName(rawName)
	if err != nil {
		return platform.Result{}, err
	}
	locale := "en-US"
	if v, ok := r.Body["locale"].(string); ok && v != "" {
		if err = validateLocale(v); err != nil {
			return platform.Result{}, err
		}
		locale = v
	}
	timezone := "Asia/Jakarta"
	if v, ok := r.Body["timezone"].(string); ok && v != "" && validateTimezone(v) == nil {
		timezone = v
	}
	hash, err := hashPassword(password)
	if err != nil {
		return platform.Result{}, err
	}
	tx, err := s.begin(ctx)
	if err != nil {
		return platform.Result{}, err
	}
	defer tx.Rollback(context.Background())
	var exists bool
	if err = tx.QueryRow(ctx, `SELECT EXISTS(SELECT 1 FROM password_credentials WHERE email=$1)`, email).Scan(&exists); err != nil {
		return platform.Result{}, err
	}
	if exists {
		return platform.Result{}, emailTaken()
	}
	owner := platform.ID()
	if _, err = tx.Exec(ctx, `INSERT INTO profiles(id,issuer,identity_subject,display_name,locale,timezone) VALUES($1,$2,$3,$4,$5,$6)`, owner, localAccountIssuer, owner, name, locale, timezone); err != nil {
		return platform.Result{}, err
	}
	if _, err = tx.Exec(ctx, `INSERT INTO preferences(owner_id) VALUES($1)`, owner); err != nil {
		return platform.Result{}, err
	}
	if _, err = tx.Exec(ctx, `INSERT INTO safety_plans(owner_id) VALUES($1) ON CONFLICT (owner_id) DO NOTHING`, owner); err != nil {
		return platform.Result{}, err
	}
	if _, err = tx.Exec(ctx, `INSERT INTO password_credentials(owner_id,email,password_hash) VALUES($1,$2,$3)`, owner, email, hash); err != nil {
		var pg *pgconn.PgError
		if errors.As(err, &pg) && pg.Code == "23505" {
			return platform.Result{}, emailTaken()
		}
		return platform.Result{}, err
	}
	cookie, err := createWebSession(ctx, tx, owner)
	if err != nil {
		return platform.Result{}, err
	}
	profile, err := platform.Row(ctx, tx, `SELECT `+profileJSON+` FROM profiles WHERE id=$1`, owner)
	if err != nil {
		return platform.Result{}, err
	}
	if err = tx.Commit(ctx); err != nil {
		return platform.Result{}, err
	}
	return platform.Result{Status: http.StatusCreated, Body: profile, Headers: http.Header{"Set-Cookie": []string{cookie}}}, nil
}

func (s *Service) logIn(ctx context.Context, r *platform.Request) (platform.Result, error) {
	rawEmail, err := requestString(r, "email")
	if err != nil {
		return platform.Result{}, err
	}
	password, err := requestString(r, "password")
	if err != nil {
		return platform.Result{}, err
	}
	email, err := normalizeEmail(rawEmail)
	if err != nil {
		_, _ = verifyPassword(password, dummyHash)
		return platform.Result{}, invalidCredentials()
	}
	tx, err := s.begin(ctx)
	if err != nil {
		return platform.Result{}, err
	}
	defer tx.Rollback(context.Background())
	var owner, hash string
	var failed int
	var locked *time.Time
	var deleting bool
	err = tx.QueryRow(ctx, `SELECT c.owner_id,c.password_hash,c.failed_attempts,c.locked_until,p.deleting FROM password_credentials c JOIN profiles p ON p.id=c.owner_id WHERE c.email=$1 FOR UPDATE OF c`, email).Scan(&owner, &hash, &failed, &locked, &deleting)
	if errors.Is(err, pgx.ErrNoRows) {
		_, _ = verifyPassword(password, dummyHash)
		return platform.Result{}, invalidCredentials()
	}
	if err != nil {
		return platform.Result{}, err
	}
	now := time.Now().UTC()
	if locked != nil && now.Before(*locked) {
		return platform.Result{}, platform.Fail(http.StatusTooManyRequests, "account_locked", "Too many sign-in attempts. Wait 15 minutes and try again.")
	}
	ok, err := verifyPassword(password, hash)
	if err != nil {
		return platform.Result{}, err
	}
	if !ok {
		failed++
		var lockUntil any
		if failed >= maxFailedAttempts {
			lockUntil = now.Add(lockoutDuration)
			failed = 0
		}
		if _, err = tx.Exec(ctx, `UPDATE password_credentials SET failed_attempts=$2,locked_until=$3 WHERE owner_id=$1`, owner, failed, lockUntil); err != nil {
			return platform.Result{}, err
		}
		if err = tx.Commit(ctx); err != nil {
			return platform.Result{}, err
		}
		return platform.Result{}, invalidCredentials()
	}
	if deleting {
		return platform.Result{}, policyBlocked()
	}
	if _, err = tx.Exec(ctx, `UPDATE password_credentials SET failed_attempts=0,locked_until=NULL WHERE owner_id=$1`, owner); err != nil {
		return platform.Result{}, err
	}
	cookie, err := createWebSession(ctx, tx, owner)
	if err != nil {
		return platform.Result{}, err
	}
	profile, err := platform.Row(ctx, tx, `SELECT `+profileJSON+` FROM profiles WHERE id=$1`, owner)
	if err != nil {
		return platform.Result{}, err
	}
	if err = tx.Commit(ctx); err != nil {
		return platform.Result{}, err
	}
	return platform.Result{Status: http.StatusOK, Body: profile, Headers: http.Header{"Set-Cookie": []string{cookie}}}, nil
}

// checkPassword verifies the signed-in account's current password.
func (s *Service) checkPassword(ctx context.Context, r *platform.Request, password string) error {
	var hash string
	err := r.Tx.QueryRow(ctx, `SELECT password_hash FROM password_credentials WHERE owner_id=$1 FOR UPDATE`, r.Owner()).Scan(&hash)
	if errors.Is(err, pgx.ErrNoRows) {
		return platform.Fail(http.StatusBadRequest, "no_password", "This account has no password.")
	}
	if err != nil {
		return err
	}
	ok, err := verifyPassword(password, hash)
	if err != nil {
		return err
	}
	if !ok {
		return wrongPassword()
	}
	return nil
}

func (s *Service) changePassword(ctx context.Context, r *platform.Request) (platform.Result, error) {
	if r.Tx == nil {
		return platform.Result{}, errors.New("password change requires the request transaction")
	}
	if platform.IsDemoAccount(r.Owner()) {
		return platform.Result{}, platform.DemoLocked()
	}
	current, err := requestString(r, "current_password")
	if err != nil {
		return platform.Result{}, err
	}
	next, err := requestString(r, "new_password")
	if err != nil {
		return platform.Result{}, err
	}
	if err = s.checkPassword(ctx, r, current); err != nil {
		return platform.Result{}, err
	}
	if err = validatePassword(next); err != nil {
		return platform.Result{}, err
	}
	if current == next {
		return platform.Result{}, platform.Fail(http.StatusBadRequest, "weak_password", "Choose a password different from your current one.")
	}
	hash, err := hashPassword(next)
	if err != nil {
		return platform.Result{}, err
	}
	if _, err = r.Tx.Exec(ctx, `UPDATE password_credentials SET password_hash=$2,failed_attempts=0,locked_until=NULL,updated_at=now() WHERE owner_id=$1`, r.Owner(), hash); err != nil {
		return platform.Result{}, err
	}
	// Sign out every other device; keep this session and mark it fresh.
	if _, err = r.Tx.Exec(ctx, `UPDATE auth_sessions SET revoked_at=now() WHERE owner_id=$1 AND id<>$2 AND revoked_at IS NULL`, r.Owner(), r.Principal.SessionID); err != nil {
		return platform.Result{}, err
	}
	if _, err = r.Tx.Exec(ctx, `UPDATE auth_sessions SET authenticated_at=now() WHERE id=$1 AND owner_id=$2`, r.Principal.SessionID, r.Owner()); err != nil {
		return platform.Result{}, err
	}
	return platform.NoContent(), nil
}

// reauthenticate confirms the password again before sensitive actions
// (data export, account deletion), which require a sign-in within 5 minutes.
func (s *Service) reauthenticate(ctx context.Context, r *platform.Request) (platform.Result, error) {
	if r.Tx == nil {
		return platform.Result{}, errors.New("reauthentication requires the request transaction")
	}
	password, err := requestString(r, "password")
	if err != nil {
		return platform.Result{}, err
	}
	if err = s.checkPassword(ctx, r, password); err != nil {
		return platform.Result{}, err
	}
	tag, err := r.Tx.Exec(ctx, `UPDATE auth_sessions SET authenticated_at=now() WHERE id=$1 AND owner_id=$2 AND revoked_at IS NULL`, r.Principal.SessionID, r.Owner())
	if err != nil {
		return platform.Result{}, err
	}
	if tag.RowsAffected() == 0 {
		return platform.Result{}, authRequired()
	}
	return platform.NoContent(), nil
}
