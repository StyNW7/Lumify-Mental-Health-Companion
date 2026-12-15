package auth

import (
	"context"
	"errors"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"github.com/StyNW7/Lumify/backend/internal/platform"
	"github.com/StyNW7/Lumify/backend/internal/testutil"
)

func apiCode(err error) string {
	var api *platform.Error
	if errors.As(err, &api) {
		return api.Code
	}
	return ""
}

func cookieToken(t *testing.T, result platform.Result) string {
	t.Helper()
	header := result.Headers.Get("Set-Cookie")
	response := http.Response{Header: http.Header{"Set-Cookie": []string{header}}}
	for _, c := range response.Cookies() {
		if c.Name == "lumify_session" && c.Value != "" {
			if !c.HttpOnly || !c.Secure || c.SameSite != http.SameSiteLaxMode {
				t.Fatalf("session cookie flags are weak: %q", header)
			}
			return c.Value
		}
	}
	t.Fatalf("no session cookie in %q", header)
	return ""
}

func principalFor(t *testing.T, s *Service, token string) platform.Principal {
	t.Helper()
	r := httptest.NewRequest(http.MethodGet, "https://app.lumify.test/v1/me", nil)
	r.AddCookie(&http.Cookie{Name: "lumify_session", Value: token})
	p, err := s.Authenticate(context.Background(), r)
	if err != nil {
		t.Fatalf("session was not accepted: %v", err)
	}
	return p
}

func TestPasswordHashRoundTrip(t *testing.T) {
	hash, err := hashPassword("correct horse 42")
	if err != nil {
		t.Fatal(err)
	}
	if !strings.HasPrefix(hash, "$argon2id$v=19$m=19456,t=2,p=1$") {
		t.Fatalf("unexpected hash format: %s", hash)
	}
	if ok, err := verifyPassword("correct horse 42", hash); err != nil || !ok {
		t.Fatalf("correct password rejected: %v", err)
	}
	if ok, _ := verifyPassword("correct horse 43", hash); ok {
		t.Fatal("wrong password accepted")
	}
	if _, err := verifyPassword("x", "$bcrypt$nope"); err == nil {
		t.Fatal("malformed hash accepted")
	}
	other, _ := hashPassword("correct horse 42")
	if other == hash {
		t.Fatal("hashes are not salted")
	}
}

func TestEmailAndPasswordPolicy(t *testing.T) {
	for _, good := range []string{"a@b.co", "  Person@Example.COM "} {
		if _, err := normalizeEmail(good); err != nil {
			t.Fatalf("rejected %q: %v", good, err)
		}
	}
	if got, _ := normalizeEmail("  Person@Example.COM "); got != "person@example.com" {
		t.Fatalf("email not normalised: %q", got)
	}
	for _, bad := range []string{"", "plain", "a@b", "Name <a@b.co>", "a@@b.co"} {
		if _, err := normalizeEmail(bad); err == nil {
			t.Fatalf("accepted %q", bad)
		}
	}
	for _, bad := range []string{"short1", "onlyletters", "12345678"} {
		if err := validatePassword(bad); apiCode(err) != "weak_password" {
			t.Fatalf("accepted weak password %q", bad)
		}
	}
	if err := validatePassword("tenang2026"); err != nil {
		t.Fatal(err)
	}
}

func TestSignUpLoginChangeAndReauthenticate(t *testing.T) {
	pool := testutil.Database(t)
	cfg := testutil.Config()
	cfg.PublicURL = "https://app.lumify.test"
	s := &Service{Pool: pool, Config: cfg}
	ctx := context.Background()
	h := s.Handlers()

	created, err := h["signUp"](ctx, &platform.Request{Body: map[string]any{"email": " Ayu@Example.com ", "password": "tenang2026", "display_name": "Ayu", "locale": "id-ID", "timezone": "Asia/Jakarta"}})
	if err != nil {
		t.Fatal(err)
	}
	profile := created.Body.(map[string]any)
	if created.Status != http.StatusCreated || profile["email"] != "ayu@example.com" || profile["locale"] != "id-ID" || profile["eligibility"] != "pending" {
		t.Fatalf("unexpected sign-up result: %d %#v", created.Status, profile)
	}
	principalFor(t, s, cookieToken(t, created))

	if _, err = h["signUp"](ctx, &platform.Request{Body: map[string]any{"email": "ayu@example.com", "password": "another2026", "display_name": "Copy"}}); apiCode(err) != "email_taken" {
		t.Fatalf("duplicate email accepted: %v", err)
	}
	if _, err = h["logIn"](ctx, &platform.Request{Body: map[string]any{"email": "ayu@example.com", "password": "wrong-pass1"}}); apiCode(err) != "invalid_credentials" {
		t.Fatalf("wrong password signed in: %v", err)
	}
	if _, err = h["logIn"](ctx, &platform.Request{Body: map[string]any{"email": "nobody@example.com", "password": "tenang2026"}}); apiCode(err) != "invalid_credentials" {
		t.Fatalf("unknown account signed in: %v", err)
	}
	loggedIn, err := h["logIn"](ctx, &platform.Request{Body: map[string]any{"email": "AYU@example.com", "password": "tenang2026"}})
	if err != nil || loggedIn.Status != http.StatusOK {
		t.Fatalf("login failed: %v", err)
	}
	second := principalFor(t, s, cookieToken(t, loggedIn))
	var failed int
	if err = pool.QueryRow(ctx, `SELECT failed_attempts FROM password_credentials WHERE email='ayu@example.com'`).Scan(&failed); err != nil || failed != 0 {
		t.Fatalf("failed attempts were not reset: %d %v", failed, err)
	}

	// Reauthenticate refreshes authenticated_at; a wrong password does not.
	tx, _ := pool.Begin(ctx)
	if _, err = h["reauthenticate"](ctx, &platform.Request{Principal: second, Tx: tx, Body: map[string]any{"password": "nope-nope1"}}); apiCode(err) != "invalid_credentials" {
		t.Fatalf("wrong reauth password accepted: %v", err)
	}
	_ = tx.Rollback(ctx)
	tx, _ = pool.Begin(ctx)
	if _, err = h["reauthenticate"](ctx, &platform.Request{Principal: second, Tx: tx, Body: map[string]any{"password": "tenang2026"}}); err != nil {
		t.Fatal(err)
	}
	if err = tx.Commit(ctx); err != nil {
		t.Fatal(err)
	}

	again, err := h["logIn"](ctx, &platform.Request{Body: map[string]any{"email": "ayu@example.com", "password": "tenang2026"}})
	if err != nil {
		t.Fatalf("login failed: %v", err)
	}
	third := principalFor(t, s, cookieToken(t, again))

	// Change password keeps this session and ends the others.
	other, err := h["logIn"](ctx, &platform.Request{Body: map[string]any{"email": "ayu@example.com", "password": "tenang2026"}})
	if err != nil {
		t.Fatal(err)
	}
	otherPrincipal := principalFor(t, s, cookieToken(t, other))
	tx, _ = pool.Begin(ctx)
	if _, err = h["changePassword"](ctx, &platform.Request{Principal: third, Tx: tx, Body: map[string]any{"current_password": "tenang2026", "new_password": "ketiga-tenang9"}}); err != nil {
		t.Fatal(err)
	}
	if err = tx.Commit(ctx); err != nil {
		t.Fatal(err)
	}
	var thirdRevoked, otherRevoked bool
	_ = pool.QueryRow(ctx, `SELECT revoked_at IS NOT NULL FROM auth_sessions WHERE id=$1`, third.SessionID).Scan(&thirdRevoked)
	_ = pool.QueryRow(ctx, `SELECT revoked_at IS NOT NULL FROM auth_sessions WHERE id=$1`, otherPrincipal.SessionID).Scan(&otherRevoked)
	if thirdRevoked || !otherRevoked {
		t.Fatalf("change password sessions: current revoked=%v other revoked=%v", thirdRevoked, otherRevoked)
	}
	if _, err = h["logIn"](ctx, &platform.Request{Body: map[string]any{"email": "ayu@example.com", "password": "tenang2026"}}); apiCode(err) != "invalid_credentials" {
		t.Fatalf("old password still works: %v", err)
	}
	if _, err = h["logIn"](ctx, &platform.Request{Body: map[string]any{"email": "ayu@example.com", "password": "ketiga-tenang9"}}); err != nil {
		t.Fatalf("new password rejected: %v", err)
	}
}

func TestRepeatedFailuresLockTheAccount(t *testing.T) {
	pool := testutil.Database(t)
	s := &Service{Pool: pool, Config: testutil.Config()}
	ctx := context.Background()
	h := s.Handlers()
	if _, err := h["signUp"](ctx, &platform.Request{Body: map[string]any{"email": "lock@example.com", "password": "tenang2026", "display_name": "Lock"}}); err != nil {
		t.Fatal(err)
	}
	for i := 0; i < maxFailedAttempts; i++ {
		if _, err := h["logIn"](ctx, &platform.Request{Body: map[string]any{"email": "lock@example.com", "password": "wrong-pass1"}}); apiCode(err) != "invalid_credentials" {
			t.Fatalf("attempt %d: %v", i, err)
		}
	}
	if _, err := h["logIn"](ctx, &platform.Request{Body: map[string]any{"email": "lock@example.com", "password": "tenang2026"}}); apiCode(err) != "account_locked" {
		t.Fatalf("account was not locked: %v", err)
	}
}
