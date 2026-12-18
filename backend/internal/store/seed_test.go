package store_test

import (
	"context"
	"testing"

	"github.com/StyNW7/Lumify/backend/internal/testutil"
)

// A fresh deployment must show toolkit, parent-coach and support content.
func TestStarterContentIsSeeded(t *testing.T) {
	p := testutil.Database(t)
	ctx := context.Background()
	for _, locale := range []string{"en-US", "id-ID"} {
		var toolkit, coach int
		if err := p.QueryRow(ctx, `SELECT count(*) FILTER (WHERE kind<>'coach'), count(*) FILTER (WHERE kind='coach') FROM content_items WHERE locale=$1 AND review_status='approved' AND review_expires_at>now()`, locale).Scan(&toolkit, &coach); err != nil {
			t.Fatal(err)
		}
		if toolkit < 4 || coach < 12 {
			t.Fatalf("%s starter content toolkit=%d coach=%d", locale, toolkit, coach)
		}
	}
	var resources int
	if err := p.QueryRow(ctx, `SELECT count(*) FROM support_resources WHERE review_expires_at>now()`).Scan(&resources); err != nil || resources < 3 {
		t.Fatalf("support resources=%d err=%v", resources, err)
	}
}
