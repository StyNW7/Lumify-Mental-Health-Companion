package demo

import (
	"context"
	"testing"
	"time"

	"github.com/StyNW7/Lumify/backend/internal/auth"
	"github.com/StyNW7/Lumify/backend/internal/platform"
	"github.com/StyNW7/Lumify/backend/internal/testutil"
)

func TestDemoAccountsSeedSignInAndRefresh(t *testing.T) {
	pool := testutil.Database(t)
	cfg := testutil.Config()
	ctx := context.Background()
	if err := Ensure(ctx, pool, cfg, 0); err != nil {
		t.Fatal(err)
	}
	count := func(sql string) int {
		t.Helper()
		var n int
		if err := pool.QueryRow(ctx, sql, platform.DemoUserID).Scan(&n); err != nil {
			t.Fatal(err)
		}
		return n
	}
	if n := count(`SELECT count(*) FROM mood_entries WHERE owner_id=$1`); n < 20 {
		t.Fatalf("only %d mood entries", n)
	}
	if n := count(`SELECT count(*) FROM grants WHERE owner_id=$1 AND revoked_at IS NULL`); n != 6 {
		t.Fatalf("%d guardian grants", n)
	}
	if n := count(`SELECT count(*) FROM support_requests WHERE owner_id=$1`); n < 8 {
		t.Fatalf("only %d safety alerts", n)
	}
	if n := count(`SELECT count(*) FROM support_requests WHERE owner_id=$1 AND state='queued' AND expires_at>now()`); n != 1 {
		t.Fatalf("%d open safety alerts", n)
	}
	firstID := ""
	_ = pool.QueryRow(ctx, `SELECT id FROM journals WHERE owner_id=$1 ORDER BY created_at LIMIT 1`, platform.DemoUserID).Scan(&firstID)

	s := &auth.Service{Pool: pool, Config: cfg}
	for _, email := range []string{platform.DemoUserEmail, platform.DemoGuardianEmail} {
		result, err := s.Handlers()["logIn"](ctx, &platform.Request{Body: map[string]any{"email": email, "password": platform.DemoPassword}})
		if err != nil {
			t.Fatalf("%s cannot sign in: %v", email, err)
		}
		if profile := result.Body.(map[string]any); profile["demo"] != true || profile["eligibility"] != "allowed" {
			t.Fatalf("unexpected demo profile: %#v", profile)
		}
	}

	// Fresh data is left alone; stale data is reseeded.
	if err := Ensure(ctx, pool, cfg, time.Hour); err != nil {
		t.Fatal(err)
	}
	again := ""
	_ = pool.QueryRow(ctx, `SELECT id FROM journals WHERE owner_id=$1 ORDER BY created_at LIMIT 1`, platform.DemoUserID).Scan(&again)
	if again != firstID {
		t.Fatal("fresh demo data was reseeded")
	}
	if _, err := pool.Exec(ctx, `UPDATE demo_state SET seeded_at=now()-interval '1 day' WHERE $1<>''`, platform.DemoUserID); err != nil {
		t.Fatal(err)
	}
	if err := Ensure(ctx, pool, cfg, 20*time.Hour); err != nil {
		t.Fatal(err)
	}
	_ = pool.QueryRow(ctx, `SELECT id FROM journals WHERE owner_id=$1 ORDER BY created_at LIMIT 1`, platform.DemoUserID).Scan(&again)
	if again == firstID {
		t.Fatal("stale demo data was not reseeded")
	}

	// Password change is refused for the shared account.
	tx, _ := pool.Begin(ctx)
	defer tx.Rollback(ctx)
	_, err := s.Handlers()["changePassword"](ctx, &platform.Request{Principal: platform.Principal{OwnerID: platform.DemoUserID}, Tx: tx, Body: map[string]any{"current_password": platform.DemoPassword, "new_password": "another2027x"}})
	if err == nil {
		t.Fatal("demo password could be changed")
	}
}
