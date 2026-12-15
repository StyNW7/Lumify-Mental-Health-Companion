package app

import (
	"context"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"github.com/StyNW7/Lumify/backend/internal/platform"
	"github.com/StyNW7/Lumify/backend/internal/testutil"
)

func TestAssembledWebSessionCSRFAndLogout(t *testing.T) {
	p := testutil.Database(t)
	owner := testutil.Owner(t, p)
	cfg := testutil.Config()
	cfg.ObjectDirectory = t.TempDir()
	a, err := New(context.Background(), p, cfg)
	if err != nil {
		t.Fatal(err)
	}
	defer a.Close(context.Background())
	token := platform.Token()
	_, err = p.Exec(context.Background(), `INSERT INTO auth_sessions(id,owner_id,access_hash,client,authenticated_at,access_expires_at,refresh_expires_at) VALUES($1,$2,$3,'web',now(),now()+interval '1 hour',now()+interval '1 day')`, platform.ID(), owner, platform.Hash(token))
	if err != nil {
		t.Fatal(err)
	}
	send := func(method, path, body, csrf, origin string, cookie bool, want int) *httptest.ResponseRecorder {
		t.Helper()
		r := httptest.NewRequest(method, path, strings.NewReader(body))
		r.Header.Set("Content-Type", "application/json")
		r.Header.Set("Idempotency-Key", platform.ID())
		if csrf != "" {
			r.Header.Set("X-CSRF-Token", csrf)
		}
		if origin != "" {
			r.Header.Set("Origin", origin)
		}
		if cookie {
			r.AddCookie(&http.Cookie{Name: "lumify_session", Value: token})
		}
		w := httptest.NewRecorder()
		a.Handler.ServeHTTP(w, r)
		if w.Code != want {
			t.Fatalf("%s %s: got %d want %d: %s", method, path, w.Code, want, w.Body.String())
		}
		return w
	}
	send("GET", "/v1/me", "", "", "", false, 401)
	send("GET", "/v1/me", "", "", "", true, 200)
	w := send("GET", "/v1/auth/csrf", "", "", "", true, 200)
	var body map[string]string
	if err := json.Unmarshal(w.Body.Bytes(), &body); err != nil {
		t.Fatal(err)
	}
	csrf := body["token"]
	if csrf == "" {
		t.Fatal("CSRF token missing")
	}
	send("POST", "/v1/memories", `{"text":"Approved","category":"goal"}`, "", "https://app.lumify.test", true, 403)
	send("POST", "/v1/memories", `{"text":"Approved","category":"goal"}`, csrf, "https://attacker.test", true, 403)
	send("POST", "/v1/memories", `{"text":"Approved","category":"goal"}`, csrf, "https://app.lumify.test", true, 201)
	send("POST", "/v1/auth/logout", "", csrf, "https://app.lumify.test", true, 204)
	send("GET", "/v1/me", "", "", "", true, 401)
}

func TestAssembledPasswordSignUpLoginAndReauthenticate(t *testing.T) {
	p := testutil.Database(t)
	cfg := testutil.Config()
	cfg.ObjectDirectory = t.TempDir()
	a, err := New(context.Background(), p, cfg)
	if err != nil {
		t.Fatal(err)
	}
	defer a.Close(context.Background())
	origin := "https://app.lumify.test"
	var cookie *http.Cookie
	send := func(method, path, body, csrf string, want int) *httptest.ResponseRecorder {
		t.Helper()
		r := httptest.NewRequest(method, path, strings.NewReader(body))
		if body != "" {
			r.Header.Set("Content-Type", "application/json")
		}
		r.Header.Set("Idempotency-Key", platform.ID())
		r.Header.Set("Origin", origin)
		if csrf != "" {
			r.Header.Set("X-CSRF-Token", csrf)
		}
		if cookie != nil {
			r.AddCookie(cookie)
		}
		w := httptest.NewRecorder()
		a.Handler.ServeHTTP(w, r)
		if w.Code != want {
			t.Fatalf("%s %s: got %d want %d: %s", method, path, w.Code, want, w.Body.String())
		}
		for _, c := range w.Result().Cookies() {
			if c.Name == "lumify_session" {
				cookie = c
			}
		}
		return w
	}
	csrfToken := func() string {
		w := send("GET", "/v1/auth/csrf", "", "", 200)
		var body map[string]string
		_ = json.Unmarshal(w.Body.Bytes(), &body)
		return body["token"]
	}
	send("POST", "/v1/auth/signup", `{"email":"rani@example.com","password":"short","display_name":"Rani"}`, "", 400)
	send("POST", "/v1/auth/signup", `{"email":"rani@example.com","password":"tenang2026","display_name":"Rani","extra":true}`, "", 400)
	w := send("POST", "/v1/auth/signup", `{"email":"rani@example.com","password":"tenang2026","display_name":"Rani","locale":"id-ID"}`, "", 201)
	if !strings.Contains(w.Body.String(), `"email":"rani@example.com"`) || cookie == nil {
		t.Fatalf("sign-up response: %s", w.Body.String())
	}
	send("GET", "/v1/me", "", "", 200)
	csrf := csrfToken()
	send("POST", "/v1/auth/reauthenticate", `{"password":"wrong-pass1"}`, csrf, 400)
	send("POST", "/v1/auth/reauthenticate", `{"password":"tenang2026"}`, csrf, 204)
	send("POST", "/v1/auth/logout", "", csrf, 204)
	send("GET", "/v1/me", "", "", 401)
	cookie = nil
	send("POST", "/v1/auth/login", `{"email":"rani@example.com","password":"wrong-pass1"}`, "", 401)
	send("POST", "/v1/auth/login", `{"email":"Rani@Example.com","password":"tenang2026"}`, "", 200)
	send("GET", "/v1/me", "", "", 200)
	send("POST", "/v1/auth/password/forgot", `{"email":"nobody@example.com"}`, "", 404)
	// A login form posted from another site is refused.
	origin = "https://attacker.test"
	send("POST", "/v1/auth/login", `{"email":"rani@example.com","password":"tenang2026"}`, "", 403)
}
