package serverless

import (
	"net/http/httptest"
	"os"
	"testing"
)

func TestRestorePathUndoesTheVercelRewrite(t *testing.T) {
	r := httptest.NewRequest("GET", "/api/index?"+PathParam+"=/v1/mood-entries&limit=100&cursor=abc", nil)
	restorePath(r)
	if r.URL.Path != "/v1/mood-entries" {
		t.Fatalf("path = %q", r.URL.Path)
	}
	q := r.URL.Query()
	if q.Get("limit") != "100" || q.Get("cursor") != "abc" || q.Has(PathParam) {
		t.Fatalf("query = %q", r.URL.RawQuery)
	}
	untouched := httptest.NewRequest("GET", "/v1/me", nil)
	restorePath(untouched)
	if untouched.URL.Path != "/v1/me" {
		t.Fatalf("direct path changed to %q", untouched.URL.Path)
	}
	evil := httptest.NewRequest("GET", "/api/index?"+PathParam+"=https://evil.test/x", nil)
	restorePath(evil)
	if evil.URL.Path != "/api/index" {
		t.Fatalf("absolute URL accepted as path: %q", evil.URL.Path)
	}
}

func TestHostDefaultsComeFromVercel(t *testing.T) {
	for _, k := range []string{"PUBLIC_BASE_URL", "ALLOWED_WEB_ORIGINS", "OIDC_REDIRECT_URI", "DATABASE_URL", "CONTENT_PACK_PATH", "APP_ENV"} {
		t.Setenv(k, "")
	}
	t.Setenv("VERCEL_PROJECT_PRODUCTION_URL", "lumify-demo.vercel.app")
	t.Setenv("DATABASE_URL_UNPOOLED", "postgresql://direct")
	t.Setenv("POSTGRES_URL", "postgresql://pooled")
	applyHostDefaults()
	want := map[string]string{
		"PUBLIC_BASE_URL":     "https://lumify-demo.vercel.app",
		"ALLOWED_WEB_ORIGINS": "https://lumify-demo.vercel.app",
		"OIDC_REDIRECT_URI":   "https://lumify-demo.vercel.app/v1/auth/callback",
		"DATABASE_URL":        "postgresql://direct",
		"APP_ENV":             "production",
	}
	for k, v := range want {
		if got := os.Getenv(k); got != v {
			t.Fatalf("%s = %q, want %q", k, got, v)
		}
	}
	if b, err := os.ReadFile(os.Getenv("CONTENT_PACK_PATH")); err != nil || len(b) == 0 {
		t.Fatalf("embedded content pack not written: %v", err)
	}
}
