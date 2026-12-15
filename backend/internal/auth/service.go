// Package auth implements Lumify identity (email and password accounts),
// sessions, profile, preference, and processing-consent operations. Lumify
// owns sign-in end to end: no third-party identity provider is involved.
package auth

import (
	"context"
	"crypto/hmac"
	"encoding/json"
	"errors"
	"net/http"
	"regexp"
	"strings"
	"time"
	"unicode/utf8"

	"github.com/StyNW7/Lumify/backend/internal/platform"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

const (
	webSessionLifetime    = 7 * 24 * time.Hour
	webInactivityLifetime = 12 * time.Hour

	profileJSON = `jsonb_build_object('id',id,'display_name',display_name,'email',(SELECT c.email FROM password_credentials c WHERE c.owner_id=profiles.id),'locale',locale,'timezone',timezone,'roles',roles,'eligibility',eligibility,'age_band',age_band,'deleting',deleting,'version',version,'shared_phone',shared_phone,'demo',id IN ('`+platform.DemoUserID+`','`+platform.DemoGuardianID+`'))`
	prefsJSON   = `jsonb_build_object('personality',p.personality,'voice',p.voice,'listen_first',p.listen_first,'memory_enabled',p.memory_enabled,'mood_history_enabled',p.mood_history_enabled,'version',p.version)`
)

var e164Pattern = regexp.MustCompile(`^\+[1-9][0-9]{6,14}$`)

// Service owns the auth database tables.
type Service struct {
	Pool              *pgxpool.Pool
	Config            platform.Config
	CancelOwner       func(string)
	CancelActiveOwner func(string)
}

// NewService is a convenience constructor for the application assembly.
func NewService(pool *pgxpool.Pool, cfg platform.Config, cancelOwner func(string)) *Service {
	return &Service{Pool: pool, Config: cfg, CancelOwner: cancelOwner}
}

// Handlers returns the operation IDs owned by this package.
func (s *Service) Handlers() map[string]platform.Handler {
	return map[string]platform.Handler{
		"signUp":               s.signUp,
		"logIn":                s.logIn,
		"changePassword":       s.changePassword,
		"reauthenticate":       s.reauthenticate,
		"logout":               s.logout,
		"getCsrfToken":         s.getCsrfToken,
		"getPolicy":            s.getPolicy,
		"getProfile":           s.getProfile,
		"updateProfile":        s.updateProfile,
		"setProcessingConsent": s.setProcessingConsent,
		"getPreferences":       s.getPreferences,
		"setPreferences":       s.setPreferences,
	}
}

func authRequired() error {
	return platform.Fail(http.StatusUnauthorized, "unauthenticated", "Authentication is required.")
}

func policyBlocked() error {
	return platform.Fail(http.StatusForbidden, "policy_blocked", "Account data is not available.")
}

func (s *Service) begin(ctx context.Context) (pgx.Tx, error) {
	if s.Pool == nil {
		return nil, errors.New("auth service has no database pool")
	}
	return s.Pool.Begin(ctx)
}

func requestString(r *platform.Request, key string) (string, error) {
	v, ok := r.Body[key]
	if !ok {
		return "", platform.Invalid("A required field is missing.")
	}
	s, ok := v.(string)
	if !ok {
		return "", platform.Invalid("The request field has an invalid type.")
	}
	return s, nil
}

func requestBool(r *platform.Request, key string) (bool, error) {
	v, ok := r.Body[key]
	if !ok {
		return false, platform.Invalid("A required field is missing.")
	}
	b, ok := v.(bool)
	if !ok {
		return false, platform.Invalid("The request field has an invalid type.")
	}
	return b, nil
}

func requestVersion(r *platform.Request, key string) (int64, error) {
	v, ok := r.Body[key]
	if !ok {
		return 0, platform.Invalid("A required version is missing.")
	}
	var n int64
	switch x := v.(type) {
	case float64:
		if x != float64(int64(x)) {
			return 0, platform.Invalid("The version is invalid.")
		}
		n = int64(x)
	case int:
		n = int64(x)
	case int32:
		n = int64(x)
	case int64:
		n = x
	case json.Number:
		parsed, err := x.Int64()
		if err != nil {
			return 0, platform.Invalid("The version is invalid.")
		}
		n = parsed
	default:
		return 0, platform.Invalid("The version is invalid.")
	}
	if n < 1 {
		return 0, platform.Invalid("The version is invalid.")
	}
	return n, nil
}

func parseRoles(v any) ([]string, error) {
	var values []any
	switch x := v.(type) {
	case []any:
		values = x
	case []string:
		values = make([]any, len(x))
		for i := range x {
			values[i] = x[i]
		}
	default:
		return nil, platform.Invalid("Roles are invalid.")
	}
	if len(values) == 0 || len(values) > 2 {
		return nil, platform.Invalid("At least one role is required.")
	}
	seen := map[string]bool{}
	roles := make([]string, 0, len(values))
	for _, value := range values {
		role, ok := value.(string)
		if !ok || (role != "user" && role != "guardian") || seen[role] {
			return nil, platform.Invalid("Roles are invalid.")
		}
		seen[role] = true
		roles = append(roles, role)
	}
	return roles, nil
}

func validateDisplayName(name string) (string, error) {
	name = strings.TrimSpace(name)
	if !utf8.ValidString(name) || utf8.RuneCountInString(name) < 1 || utf8.RuneCountInString(name) > 80 {
		return "", platform.Invalid("Display name must contain 1 to 80 characters.")
	}
	return name, nil
}

func validatePhone(v any) (*string, error) {
	if v == nil {
		return nil, nil
	}
	phone, ok := v.(string)
	if !ok || !e164Pattern.MatchString(phone) {
		return nil, platform.Invalid("The shared phone number is invalid.")
	}
	return &phone, nil
}

func validateLocale(locale string) error {
	if locale != "en-US" && locale != "id-ID" {
		return platform.Invalid("Locale is invalid.")
	}
	return nil
}

func validateTimezone(name string) error {
	if !utf8.ValidString(name) || utf8.RuneCountInString(name) < 1 || utf8.RuneCountInString(name) > 64 {
		return platform.Invalid("Timezone is invalid.")
	}
	if _, err := time.LoadLocation(name); err != nil {
		return platform.Invalid("Timezone is invalid.")
	}
	return nil
}

func validateAgeBand(age string) error {
	if age != "under_18" && age != "18_plus" && age != "unknown" {
		return platform.Invalid("Age band is invalid.")
	}
	return nil
}

func eligibilityFor(age string) string {
	switch age {
	case "18_plus":
		return "allowed"
	case "under_18":
		return "blocked"
	default:
		return "pending"
	}
}

func sessionCookie(token string, expiry time.Time, clear bool) string {
	cookie := &http.Cookie{Name: "lumify_session", Path: "/", HttpOnly: true, Secure: true, SameSite: http.SameSiteLaxMode}
	if clear {
		cookie.Value = ""
		cookie.MaxAge = -1
		cookie.Expires = time.Unix(0, 0).UTC()
	} else {
		cookie.Value = token
		cookie.Expires = expiry.UTC()
	}
	return cookie.String()
}

func secureEqual(a, b []byte) bool {
	return len(a) == len(b) && hmac.Equal(a, b)
}

func nullableString(value string) any {
	if value == "" {
		return nil
	}
	return value
}

func (s *Service) Authenticate(ctx context.Context, request *http.Request) (platform.Principal, error) {
	if s.Pool == nil || request == nil {
		return platform.Principal{}, authRequired()
	}
	var token, expectedClient string
	authorization := request.Header.Get("Authorization")
	if authorization != "" {
		if !strings.HasPrefix(authorization, "Bearer ") {
			return platform.Principal{}, authRequired()
		}
		token = strings.TrimSpace(strings.TrimPrefix(authorization, "Bearer "))
		if token == "" || strings.ContainsAny(token, " \t\r\n") {
			return platform.Principal{}, authRequired()
		}
		expectedClient = "mobile"
	} else {
		cookie, err := request.Cookie("lumify_session")
		if err != nil || cookie.Value == "" {
			return platform.Principal{}, authRequired()
		}
		token = cookie.Value
		expectedClient = "web"
	}
	var owner, sessionID, client string
	var authenticatedAt, lastUsed, accessExpiry time.Time
	var deleting bool
	err := s.Pool.QueryRow(ctx, `SELECT s.owner_id,s.id,s.client,s.authenticated_at,s.last_used_at,s.access_expires_at,p.deleting FROM auth_sessions s JOIN profiles p ON p.id=s.owner_id WHERE s.access_hash=$1 AND s.revoked_at IS NULL`, platform.Hash(token)).Scan(&owner, &sessionID, &client, &authenticatedAt, &lastUsed, &accessExpiry, &deleting)
	if errors.Is(err, pgx.ErrNoRows) {
		return platform.Principal{}, authRequired()
	}
	if err != nil {
		return platform.Principal{}, err
	}
	if client != expectedClient || deleting || !time.Now().UTC().Before(accessExpiry) || client == "web" && time.Since(lastUsed) > webInactivityLifetime {
		return platform.Principal{}, authRequired()
	}
	if _, err = s.Pool.Exec(ctx, `UPDATE auth_sessions SET last_used_at=now() WHERE id=$1 AND revoked_at IS NULL`, sessionID); err != nil {
		return platform.Principal{}, err
	}
	return platform.Principal{OwnerID: owner, SessionID: sessionID, Client: client, AuthenticatedAt: authenticatedAt}, nil
}

func (s *Service) logout(ctx context.Context, r *platform.Request) (platform.Result, error) {
	if r.Tx == nil {
		return platform.Result{}, errors.New("logout requires the request transaction")
	}
	if r.Principal.SessionID == "" {
		return platform.Result{}, authRequired()
	}
	tag, err := r.Tx.Exec(ctx, `UPDATE auth_sessions SET revoked_at=now() WHERE id=$1 AND owner_id=$2 AND revoked_at IS NULL`, r.Principal.SessionID, r.Owner())
	if err != nil {
		return platform.Result{}, err
	}
	if tag.RowsAffected() == 0 {
		return platform.Result{}, authRequired()
	}
	if s.CancelOwner != nil {
		r.AfterCommit = append(r.AfterCommit, func() { s.CancelOwner(r.Owner()) })
	}
	return platform.Result{Status: http.StatusNoContent, Headers: http.Header{"Set-Cookie": []string{sessionCookie("", time.Time{}, true)}}}, nil
}

func (s *Service) getCsrfToken(ctx context.Context, r *platform.Request) (platform.Result, error) {
	if r.Principal.SessionID == "" {
		return platform.Result{}, authRequired()
	}
	tx, err := s.begin(ctx)
	if err != nil {
		return platform.Result{}, err
	}
	defer tx.Rollback(context.Background())
	token := platform.Token()
	tag, err := tx.Exec(ctx, `UPDATE auth_sessions SET csrf_hash=$2,last_used_at=now() WHERE id=$1 AND owner_id=$3 AND revoked_at IS NULL AND access_expires_at>now()`, r.Principal.SessionID, platform.Hash(token), r.Owner())
	if err != nil {
		return platform.Result{}, err
	}
	if tag.RowsAffected() == 0 {
		return platform.Result{}, authRequired()
	}
	if err = tx.Commit(ctx); err != nil {
		return platform.Result{}, err
	}
	return platform.OK(map[string]any{"token": token}), nil
}

func (s *Service) getPolicy(context.Context, *platform.Request) (platform.Result, error) {
	version := s.Config.PolicyVersion
	if version == "" {
		version = "pilot-v1"
	}
	publishedAt := s.Config.PolicyPublishedAt
	if publishedAt.IsZero() {
		publishedAt = time.Date(2026, time.September, 7, 0, 0, 0, 0, time.UTC)
	}
	return platform.OK(map[string]any{
		"version":                  version,
		"speech_processing_text":   "Lumify processes voice input to provide transcription, safety checks, and an empathetic response. Processing uses the providers listed below. Lumify is not a medical device or emergency service.",
		"providers":                s.Config.VoiceProviders(),
		"minimum_age":              18,
		"minor_enrollment_enabled": false,
		"retention_days":           30,
		"published_at":             publishedAt.UTC(),
	}), nil
}

func (s *Service) getProfile(ctx context.Context, r *platform.Request) (platform.Result, error) {
	q := r.Q(s.Pool)
	var deleting bool
	if err := q.QueryRow(ctx, `SELECT deleting FROM profiles WHERE id=$1`, r.Owner()).Scan(&deleting); errors.Is(err, pgx.ErrNoRows) {
		return platform.Result{}, platform.NotFound()
	} else if err != nil {
		return platform.Result{}, err
	}
	if deleting {
		return platform.Result{}, policyBlocked()
	}
	value, err := platform.Row(ctx, q, `SELECT `+profileJSON+` FROM profiles WHERE id=$1`, r.Owner())
	return platform.OK(value), err
}

func (s *Service) updateProfile(ctx context.Context, r *platform.Request) (platform.Result, error) {
	if r.Tx == nil {
		return platform.Result{}, errors.New("profile update requires the request transaction")
	}
	if _, present := r.Body["eligibility"]; present {
		return platform.Result{}, platform.Invalid("Eligibility is computed by the service.")
	}
	name, err := requestString(r, "display_name")
	if err != nil {
		return platform.Result{}, err
	}
	name, err = validateDisplayName(name)
	if err != nil {
		return platform.Result{}, err
	}
	locale, err := requestString(r, "locale")
	if err != nil {
		return platform.Result{}, err
	}
	if err = validateLocale(locale); err != nil {
		return platform.Result{}, err
	}
	timezone, err := requestString(r, "timezone")
	if err != nil {
		return platform.Result{}, err
	}
	if err = validateTimezone(timezone); err != nil {
		return platform.Result{}, err
	}
	rolesValue, ok := r.Body["roles"]
	if !ok {
		return platform.Result{}, platform.Invalid("Roles are required.")
	}
	roles, err := parseRoles(rolesValue)
	if err != nil {
		return platform.Result{}, err
	}
	age, err := requestString(r, "age_band")
	if err != nil {
		return platform.Result{}, err
	}
	if err = validateAgeBand(age); err != nil {
		return platform.Result{}, err
	}
	version, err := requestVersion(r, "version")
	if err != nil {
		return platform.Result{}, err
	}
	if _, present := r.Body["shared_phone"]; !present {
		return platform.Result{}, platform.Invalid("Shared phone is required.")
	}
	phone, err := validatePhone(r.Body["shared_phone"])
	if err != nil {
		return platform.Result{}, err
	}
	var oldEligibility string
	var deleting bool
	if err = r.Tx.QueryRow(ctx, `SELECT eligibility,deleting FROM profiles WHERE id=$1 FOR UPDATE`, r.Owner()).Scan(&oldEligibility, &deleting); errors.Is(err, pgx.ErrNoRows) {
		return platform.Result{}, platform.NotFound()
	} else if err != nil {
		return platform.Result{}, err
	}
	if deleting {
		return platform.Result{}, policyBlocked()
	}
	value, err := platform.Row(ctx, r.Tx, `UPDATE profiles SET display_name=$2,locale=$3,timezone=$4,roles=$5,age_band=$6,eligibility=$7,shared_phone=$8 WHERE id=$1 AND version=$9 RETURNING `+profileJSON, r.Owner(), name, locale, timezone, roles, age, eligibilityFor(age), nullableStringPtr(phone), version)
	if err != nil {
		var apiErr *platform.Error
		if errors.As(err, &apiErr) && apiErr.Status == http.StatusNotFound {
			return platform.Result{}, platform.Conflict()
		}
		var exists bool
		if checkErr := r.Tx.QueryRow(ctx, `SELECT EXISTS(SELECT 1 FROM profiles WHERE id=$1)`, r.Owner()).Scan(&exists); checkErr == nil && exists {
			return platform.Result{}, platform.Conflict()
		}
		if errors.Is(err, pgx.ErrNoRows) {
			return platform.Result{}, platform.Conflict()
		}
		return platform.Result{}, err
	}
	if oldEligibility == "allowed" && eligibilityFor(age) != "allowed" && s.CancelOwner != nil {
		r.AfterCommit = append(r.AfterCommit, func() { s.CancelOwner(r.Owner()) })
	}
	return platform.OK(value), nil
}

func nullableStringPtr(v *string) any {
	if v == nil {
		return nil
	}
	return *v
}

func (s *Service) setProcessingConsent(ctx context.Context, r *platform.Request) (platform.Result, error) {
	if r.Tx == nil {
		return platform.Result{}, errors.New("processing consent requires the request transaction")
	}
	accepted, err := requestBool(r, "accepted")
	if err != nil {
		return platform.Result{}, err
	}
	policyVersion, err := requestString(r, "policy_version")
	if err != nil {
		return platform.Result{}, err
	}
	current := s.Config.PolicyVersion
	if current == "" {
		current = "pilot-v1"
	}
	if policyVersion != current {
		return platform.Result{}, platform.Fail(http.StatusConflict, "policy_blocked", "This policy is no longer current.")
	}
	var deleting bool
	if err = r.Tx.QueryRow(ctx, `SELECT deleting FROM profiles WHERE id=$1 FOR UPDATE`, r.Owner()).Scan(&deleting); errors.Is(err, pgx.ErrNoRows) {
		return platform.Result{}, platform.NotFound()
	} else if err != nil {
		return platform.Result{}, err
	}
	if deleting {
		return platform.Result{}, policyBlocked()
	}
	var value map[string]any
	if accepted {
		value, err = platform.Row(ctx, r.Tx, `UPDATE profiles SET processing_policy_version=$2,processing_granted_at=now(),processing_revoked_at=NULL WHERE id=$1 RETURNING `+profileJSON, r.Owner(), policyVersion)
	} else {
		value, err = platform.Row(ctx, r.Tx, `UPDATE profiles SET processing_revoked_at=now() WHERE id=$1 RETURNING `+profileJSON, r.Owner())
	}
	if err != nil {
		return platform.Result{}, err
	}
	if !accepted && s.CancelOwner != nil {
		r.AfterCommit = append(r.AfterCommit, func() { s.CancelOwner(r.Owner()) })
	}
	return platform.OK(value), nil
}

func (s *Service) getPreferences(ctx context.Context, r *platform.Request) (platform.Result, error) {
	q := r.Q(s.Pool)
	value, err := platform.Row(ctx, q, `SELECT `+prefsJSON+` FROM preferences p JOIN profiles f ON f.id=p.owner_id WHERE p.owner_id=$1 AND NOT f.deleting`, r.Owner())
	return platform.OK(value), err
}

func (s *Service) setPreferences(ctx context.Context, r *platform.Request) (platform.Result, error) {
	if r.Tx == nil {
		return platform.Result{}, errors.New("preferences update requires the request transaction")
	}
	personality, err := requestString(r, "personality")
	if err != nil {
		return platform.Result{}, err
	}
	if personality != "calm" && personality != "friendly" && personality != "encouraging" {
		return platform.Result{}, platform.Invalid("Personality is invalid.")
	}
	voice, err := requestString(r, "voice")
	if err != nil {
		return platform.Result{}, err
	}
	if voice != "marin" && voice != "cedar" {
		return platform.Result{}, platform.Invalid("Voice is invalid.")
	}
	listenFirst, err := requestBool(r, "listen_first")
	if err != nil {
		return platform.Result{}, err
	}
	memoryEnabled, err := requestBool(r, "memory_enabled")
	if err != nil {
		return platform.Result{}, err
	}
	var moodHistory *bool
	if _, ok := r.Body["mood_history_enabled"]; ok {
		value, e := requestBool(r, "mood_history_enabled")
		if e != nil {
			return platform.Result{}, e
		}
		moodHistory = &value
	}
	version, err := requestVersion(r, "version")
	if err != nil {
		return platform.Result{}, err
	}
	var deleting bool
	if err = r.Tx.QueryRow(ctx, `SELECT deleting FROM profiles WHERE id=$1 FOR UPDATE`, r.Owner()).Scan(&deleting); errors.Is(err, pgx.ErrNoRows) {
		return platform.Result{}, platform.NotFound()
	} else if err != nil {
		return platform.Result{}, err
	}
	if deleting {
		return platform.Result{}, policyBlocked()
	}
	value, err := platform.Row(ctx, r.Tx, `UPDATE preferences AS p SET personality=$2,voice=$3,listen_first=$4,memory_enabled=$5,mood_history_enabled=COALESCE($7,p.mood_history_enabled) WHERE p.owner_id=$1 AND p.version=$6 RETURNING `+prefsJSON, r.Owner(), personality, voice, listenFirst, memoryEnabled, version, moodHistory)
	if err != nil {
		var exists bool
		if checkErr := r.Tx.QueryRow(ctx, `SELECT EXISTS(SELECT 1 FROM preferences WHERE owner_id=$1)`, r.Owner()).Scan(&exists); checkErr == nil && exists {
			return platform.Result{}, platform.Conflict()
		}
		if errors.Is(err, pgx.ErrNoRows) {
			return platform.Result{}, platform.Conflict()
		}
		return platform.Result{}, err
	}
	cancel := s.CancelActiveOwner
	if cancel == nil {
		cancel = s.CancelOwner
	}
	if cancel != nil {
		r.AfterCommit = append(r.AfterCommit, func() { cancel(r.Owner()) })
	}
	return platform.OK(value), nil
}
