package auth

import (
	"context"
	"net/http"
	"net/http/httptest"
	"testing"
	"time"

	"github.com/StyNW7/Lumify/backend/internal/platform"
	"github.com/StyNW7/Lumify/backend/internal/testutil"
)

func TestProfilePreferencesAndConsentUseOwnerTransaction(t *testing.T) {
	pool := testutil.Database(t)
	owner := testutil.Owner(t, pool)
	cfg := testutil.Config()
	cancelled := 0
	service := &Service{Pool: pool, Config: cfg, CancelOwner: func(string) { cancelled++ }}

	r := testutil.Request(t, pool, owner)
	r.Body = map[string]any{
		"display_name": "  Updated Person  ",
		"locale":       "en-US",
		"timezone":     "Asia/Jakarta",
		"roles":        []any{"user"},
		"age_band":     "18_plus",
		"version":      float64(1),
		"shared_phone": nil,
	}
	result, err := service.Handlers()["updateProfile"](context.Background(), r)
	if err != nil {
		t.Fatal(err)
	}
	if result.Status != http.StatusOK {
		t.Fatalf("unexpected profile status: %d", result.Status)
	}
	if err = r.Tx.Commit(context.Background()); err != nil {
		t.Fatal(err)
	}

	value, err := service.Handlers()["getProfile"](context.Background(), &platform.Request{Principal: platform.Principal{OwnerID: owner}})
	if err != nil {
		t.Fatal(err)
	}
	profile, ok := value.Body.(map[string]any)
	if !ok || profile["display_name"] != "Updated Person" || profile["eligibility"] != "allowed" {
		t.Fatalf("unexpected profile: %#v", value.Body)
	}

	r = testutil.Request(t, pool, owner)
	r.Body = map[string]any{
		"personality":          "friendly",
		"voice":                "cedar",
		"listen_first":         false,
		"memory_enabled":       true,
		"mood_history_enabled": true,
		"version":              float64(1),
	}
	if _, err = service.Handlers()["setPreferences"](context.Background(), r); err != nil {
		t.Fatal(err)
	}
	if err = r.Tx.Commit(context.Background()); err != nil {
		t.Fatal(err)
	}
	for _, callback := range r.AfterCommit {
		callback()
	}
	var moodEnabled bool
	if err := pool.QueryRow(context.Background(), `SELECT mood_history_enabled FROM preferences WHERE owner_id=$1`, owner).Scan(&moodEnabled); err != nil || !moodEnabled {
		t.Fatalf("mood preference did not persist: %v", err)
	}
	if cancelled != 1 {
		t.Fatalf("preference update did not cancel active owner context: %d", cancelled)
	}

	r = testutil.Request(t, pool, owner)
	r.Body = map[string]any{"accepted": false, "policy_version": cfg.PolicyVersion}
	if _, err = service.Handlers()["setProcessingConsent"](context.Background(), r); err != nil {
		t.Fatal(err)
	}
	if err = r.Tx.Commit(context.Background()); err != nil {
		t.Fatal(err)
	}
	for _, callback := range r.AfterCommit {
		callback()
	}
	if cancelled != 2 {
		t.Fatalf("consent withdrawal did not cancel active owner context: %d", cancelled)
	}
	var revoked time.Time
	if err = pool.QueryRow(context.Background(), `SELECT processing_revoked_at FROM profiles WHERE id=$1`, owner).Scan(&revoked); err != nil {
		t.Fatal(err)
	}
	if revoked.IsZero() {
		t.Fatal("consent withdrawal was not stored")
	}
}

func TestWebCookieCsrfAndLogout(t *testing.T) {
	pool := testutil.Database(t)
	owner := testutil.Owner(t, pool)
	cancelled := 0
	service := &Service{Pool: pool, Config: testutil.Config(), CancelOwner: func(string) { cancelled++ }}
	sessionToken := platform.Token()
	sessionID := platform.ID()
	now := time.Now().UTC()
	_, err := pool.Exec(context.Background(), `INSERT INTO auth_sessions(id,owner_id,access_hash,client,authenticated_at,last_used_at,access_expires_at,refresh_expires_at) VALUES($1,$2,$3,'web',$4,$4,$5,$5)`, sessionID, owner, platform.Hash(sessionToken), now, now.Add(7*24*time.Hour))
	if err != nil {
		t.Fatal(err)
	}
	cookieRequest := httptest.NewRequest(http.MethodGet, "https://app.lumify.test/v1/me", nil)
	cookieRequest.AddCookie(&http.Cookie{Name: "lumify_session", Value: sessionToken})
	principal, err := service.Authenticate(context.Background(), cookieRequest)
	if err != nil || principal.Client != "web" {
		t.Fatalf("cookie authentication failed: %#v %v", principal, err)
	}

	csrf, err := service.Handlers()["getCsrfToken"](context.Background(), &platform.Request{Principal: principal})
	if err != nil {
		t.Fatal(err)
	}
	csrfBody := csrf.Body.(map[string]any)
	if len(csrfBody["token"].(string)) < 43 {
		t.Fatal("csrf token is too short")
	}

	tx, err := pool.Begin(context.Background())
	if err != nil {
		t.Fatal(err)
	}
	logoutRequest := &platform.Request{Principal: principal, Tx: tx}
	logout, err := service.Handlers()["logout"](context.Background(), logoutRequest)
	if err != nil {
		_ = tx.Rollback(context.Background())
		t.Fatal(err)
	}
	if err = tx.Commit(context.Background()); err != nil {
		t.Fatal(err)
	}
	for _, callback := range logoutRequest.AfterCommit {
		callback()
	}
	if cancelled != 1 {
		t.Fatalf("logout did not cancel owner context: %d", cancelled)
	}
	if logout.Status != http.StatusNoContent || logout.Headers.Get("Set-Cookie") == "" {
		t.Fatalf("logout did not clear cookie: %#v", logout)
	}
	if _, err = service.Authenticate(context.Background(), cookieRequest); err == nil {
		t.Fatal("revoked web cookie was accepted")
	}
}
