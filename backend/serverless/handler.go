// Package serverless runs the Lumify API as a single HTTP function (Vercel).
//
// Each function instance assembles the application once, on its first
// request, and then reuses it while the instance stays warm. Nothing depends
// on the instance living on: there are no background goroutines, transient
// conversation state lives in PostgreSQL, and periodic work runs either
// opportunistically on requests or from the daily cron endpoint.
package serverless

import (
	"context"
	"crypto/subtle"
	"encoding/json"
	"errors"
	"log"
	"net/http"
	"os"
	"path/filepath"
	"strings"
	"sync"
	"time"

	"github.com/StyNW7/Lumify/backend/content"
	"github.com/StyNW7/Lumify/backend/internal/app"
	"github.com/StyNW7/Lumify/backend/internal/demo"
	"github.com/StyNW7/Lumify/backend/internal/platform"
	"github.com/StyNW7/Lumify/backend/internal/store"
)

// PathParam carries the original path when a host rewrite sends every API
// route to one function (see vercel.json).
const PathParam = "__lumify_path"

var (
	mu       sync.Mutex
	instance *app.App
	lastTick time.Time
)

// Handler is the function entry point.
func Handler(w http.ResponseWriter, r *http.Request) {
	restorePath(r)
	if r.URL.Path == "/api/cron" || r.URL.Path == "/v1/internal/cron" {
		cron(w, r)
		return
	}
	a, err := get(r.Context())
	if err != nil {
		log.Printf("lumify: start-up failed: %v", err)
		w.Header().Set("Content-Type", "application/json")
		w.Header().Set("Cache-Control", "no-store")
		w.Header().Set("Retry-After", "5")
		w.WriteHeader(http.StatusServiceUnavailable)
		body := map[string]any{"code": "dependency_unavailable", "message": "Lumify is starting. Please try again in a moment.", "request_id": platform.ID(), "fields": []any{}}
		var se *startupError
		if errors.As(err, &se) {
			// Stage and (for configuration and migrations) the message name
			// what to fix; they never include secret values or connection
			// strings (store errors are already sanitised).
			body["stage"] = se.stage
			if se.stage == "config" || se.stage == "migration" {
				body["detail"] = se.err.Error()
			}
		}
		_ = json.NewEncoder(w).Encode(body)
		return
	}
	if strings.HasPrefix(r.URL.Path, "/v1/") {
		maybeTick(r.Context(), a)
	}
	a.Handler.ServeHTTP(w, r)
}

// restorePath undoes the single-function rewrite: /api/index?__lumify_path=/v1/me
// becomes /v1/me again, so the application router sees the public route.
func restorePath(r *http.Request) {
	q := r.URL.Query()
	original := q.Get(PathParam)
	if original == "" || !strings.HasPrefix(original, "/") {
		return
	}
	q.Del(PathParam)
	r.URL.Path = original
	r.URL.RawPath = ""
	r.URL.RawQuery = q.Encode()
	r.RequestURI = r.URL.RequestURI()
}

func get(ctx context.Context) (*app.App, error) {
	mu.Lock()
	defer mu.Unlock()
	if instance != nil {
		return instance, nil
	}
	applyHostDefaults()
	cfg, err := platform.LoadConfig()
	if err != nil {
		return nil, &startupError{"config", err}
	}
	cfg.Serverless = true
	// Assembly must survive the first request being cancelled.
	ctx, cancel := context.WithTimeout(context.WithoutCancel(ctx), 25*time.Second)
	defer cancel()
	pool, err := store.OpenWithLimits(ctx, cfg.DatabaseURL, 4, 0)
	if err != nil {
		return nil, &startupError{"database", err}
	}
	if err = store.Migrate(ctx, pool); err != nil {
		pool.Close()
		return nil, &startupError{"migration", err}
	}
	a, err := app.New(ctx, pool, cfg)
	if err != nil {
		pool.Close()
		return nil, &startupError{"app", err}
	}
	// Shared demo accounts for judges and visitors (DEMO_ACCOUNTS=false turns them off).
	if demo.Enabled() {
		if err := demo.Ensure(ctx, pool, cfg, 0); err != nil {
			log.Printf("lumify: demo accounts unavailable: %v", err)
		}
	}
	instance = a
	return a, nil
}

// startupError records which start-up stage failed, so a 503 can say what
// to fix (configuration, database, migration) without exposing secrets.
type startupError struct {
	stage string
	err   error
}

func (e *startupError) Error() string { return e.stage + ": " + e.err.Error() }
func (e *startupError) Unwrap() error { return e.err }

// applyHostDefaults derives settings from the hosting platform so a fresh
// Vercel project needs as few variables as possible. Explicit values win.
func applyHostDefaults() {
	setDefault("LUMIFY_SERVERLESS", "true")
	setDefault("APP_ENV", "production")
	// The Neon integration provides a pooled URL and an unpooled one. Prefer
	// the direct connection: migrations and transactions need session state.
	for _, name := range []string{"DATABASE_URL_UNPOOLED", "POSTGRES_URL_NON_POOLING"} {
		if v := os.Getenv(name); v != "" {
			_ = os.Setenv("DATABASE_URL", v)
			break
		}
	}
	setDefault("DATABASE_URL", os.Getenv("POSTGRES_URL"))
	if host := strings.TrimSuffix(os.Getenv("VERCEL_PROJECT_PRODUCTION_URL"), "/"); host != "" {
		setDefault("PUBLIC_BASE_URL", "https://"+host)
		// A custom domain is often served on both the apex and www (one
		// redirecting to the other); browsers send whichever one is open.
		origins := []string{"https://" + host}
		if !strings.HasSuffix(host, ".vercel.app") {
			if bare, ok := strings.CutPrefix(host, "www."); ok {
				origins = append(origins, "https://"+bare)
			} else {
				origins = append(origins, "https://www."+host)
			}
		}
		setDefault("ALLOWED_WEB_ORIGINS", strings.Join(origins, ","))
	}
	setDefault("CONTENT_PACK_PATH", contentPack())
	setDefault("TEXT_PROVIDER", "groq")
	setDefault("POLICY_VERSION", "pilot-v1")
}

func setDefault(name, value string) {
	if value != "" && strings.TrimSpace(os.Getenv(name)) == "" {
		_ = os.Setenv(name, value)
	}
}

// contentPack writes the embedded reviewed pack to the function's writable
// temp directory, where the loader reads and validates it.
func contentPack() string {
	path := filepath.Join(os.TempDir(), "lumify-voice-fallback.en-US.json")
	if err := os.WriteFile(path, content.VoiceFallbackEnUS, 0o600); err != nil {
		return ""
	}
	return path
}

// maybeTick runs queued data jobs and support housekeeping at most every few
// seconds per instance. Each pass is bounded and safe to run concurrently.
func maybeTick(ctx context.Context, a *app.App) {
	mu.Lock()
	due := time.Since(lastTick) >= 5*time.Second
	if due {
		lastTick = time.Now()
	}
	mu.Unlock()
	if !due {
		return
	}
	ctx, cancel := context.WithTimeout(context.WithoutCancel(ctx), 8*time.Second)
	defer cancel()
	a.Voice.Expire()
	a.Jobs.Tick(ctx)
	a.Support.Tick(ctx)
}

// cron is called once a day by Vercel Cron with CRON_SECRET as a bearer token.
func cron(w http.ResponseWriter, r *http.Request) {
	secret := os.Getenv("CRON_SECRET")
	given := strings.TrimPrefix(r.Header.Get("Authorization"), "Bearer ")
	w.Header().Set("Content-Type", "application/json")
	w.Header().Set("Cache-Control", "no-store")
	if secret == "" || subtle.ConstantTimeCompare([]byte(secret), []byte(given)) != 1 {
		w.WriteHeader(http.StatusUnauthorized)
		_, _ = w.Write([]byte(`{"status":"unauthorized"}`))
		return
	}
	a, err := get(r.Context())
	if err != nil {
		w.WriteHeader(http.StatusServiceUnavailable)
		_, _ = w.Write([]byte(`{"status":"unavailable"}`))
		return
	}
	ctx, cancel := context.WithTimeout(context.WithoutCancel(r.Context()), 50*time.Second)
	defer cancel()
	a.Jobs.Retention(ctx)
	if demo.Enabled() {
		// Daily refresh keeps the demo month current and undoes visitor changes.
		if err := demo.Ensure(ctx, a.Pool, a.Config, 20*time.Hour); err != nil {
			log.Printf("lumify: demo refresh failed: %v", err)
		}
	}
	for i := 0; i < 10 && ctx.Err() == nil; i++ {
		a.Jobs.Tick(ctx)
	}
	a.Support.Tick(ctx)
	_, _ = w.Write([]byte(`{"status":"ok"}`))
}
