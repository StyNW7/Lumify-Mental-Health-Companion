package wellbeing

import (
	"context"
	"testing"

	"github.com/StyNW7/Lumify/backend/internal/testutil"
)

func TestScoreCheck(t *testing.T) {
	cases := []struct {
		kind    string
		answers []any
		score   int
		band    string
	}{
		{"who5", []any{5.0, 5.0, 5.0, 5.0, 5.0}, 100, "good"},
		{"who5", []any{2.0, 2.0, 3.0, 2.0, 3.0}, 48, "fair"},
		{"who5", []any{1.0, 1.0, 1.0, 1.0, 2.0}, 24, "low"},
		{"digital_balance", []any{4.0, 4.0, 4.0, 4.0, 4.0, 4.0}, 100, "good"},
		{"digital_balance", []any{1.0, 1.0, 1.0, 1.0, 1.0, 1.0}, 25, "low"},
	}
	for _, c := range cases {
		_, score, band, err := scoreCheck(c.kind, c.answers)
		if err != nil || score != c.score || band != c.band {
			t.Fatalf("%s %v: got %d %s %v, want %d %s", c.kind, c.answers, score, band, err, c.score, c.band)
		}
	}
	for _, bad := range []struct {
		kind    string
		answers any
	}{{"who5", []any{1.0, 2.0}}, {"who5", []any{6.0, 1.0, 1.0, 1.0, 1.0}}, {"digital_balance", []any{5.0, 1.0, 1.0, 1.0, 1.0, 1.0}}, {"mystery", []any{1.0}}, {"who5", "nope"}} {
		if _, _, _, err := scoreCheck(bad.kind, bad.answers); err == nil {
			t.Fatalf("accepted %v", bad)
		}
	}
}

func TestCreateAndListChecks(t *testing.T) {
	pool := testutil.Database(t)
	owner := testutil.Owner(t, pool)
	s := &Service{Pool: pool, Config: testutil.Config()}
	r := testutil.Request(t, pool, owner)
	r.Body = map[string]any{"kind": "who5", "answers": []any{3.0, 3.0, 3.0, 3.0, 3.0}}
	created, err := s.createCheck(context.Background(), r)
	if err != nil {
		t.Fatal(err)
	}
	if err = r.Tx.Commit(context.Background()); err != nil {
		t.Fatal(err)
	}
	if item := created.Body.(map[string]any); item["score"] != float64(60) || item["band"] != "good" {
		t.Fatalf("unexpected check: %#v", item)
	}
	listed, err := s.listChecks(context.Background(), testutil.Request(t, pool, owner))
	if err != nil {
		t.Fatal(err)
	}
	if items := listed.Body.(map[string]any)["items"].([]map[string]any); len(items) != 1 {
		t.Fatalf("listed %d checks", len(items))
	}
}
