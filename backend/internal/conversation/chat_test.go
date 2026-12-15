package conversation

import (
	"context"
	"net/http/httptest"
	"testing"

	"github.com/StyNW7/Lumify/backend/internal/platform"
	"github.com/StyNW7/Lumify/backend/internal/safety"
	"github.com/StyNW7/Lumify/backend/internal/testutil"
)

type fakeResponder struct {
	route  safety.Route
	signal safety.Signal
	seen   safety.ConversationRequest
}

func (f *fakeResponder) Respond(_ context.Context, r safety.ConversationRequest) (safety.ConversationResult, error) {
	f.seen = r
	route := f.route
	if route == "" {
		route = safety.RouteNormal
	}
	return safety.ConversationResult{Text: "I hear you. Tell me more.", Route: route, ApprovedForSpeech: true, Assessment: safety.Assessment{Signal: f.signal}}, nil
}

func (f *fakeResponder) Draft(context.Context, safety.DraftRequest) (safety.Draft, error) {
	return safety.Draft{Mood: "okay", Topic: "A long week", Reflection: "You named what felt heavy.", Insights: []string{"Rest helps"}, MemoryCandidates: []safety.MemoryCandidate{{Text: "Evening walks help", Category: "goal"}}}, nil
}

func chatRequest(t *testing.T, s *Service, owner, id string, body map[string]any) *platform.Request {
	t.Helper()
	r := testutil.Request(t, s.Pool, owner)
	r.HTTP = httptest.NewRequest("POST", "/", nil)
	if id != "" {
		r.HTTP.SetPathValue("id", id)
	}
	r.Body = body
	return r
}

func commit(t *testing.T, r *platform.Request) {
	t.Helper()
	if e := r.Tx.Commit(context.Background()); e != nil {
		t.Fatal(e)
	}
	for _, fn := range r.AfterCommit {
		fn()
	}
}

func TestChatConversationPersistsOnlyAnEncryptedDraft(t *testing.T) {
	p := testutil.Database(t)
	owner := testutil.Owner(t, p)
	if _, e := p.Exec(context.Background(), `UPDATE profiles SET locale='en-US' WHERE id=$1`, owner); e != nil {
		t.Fatal(e)
	}
	cfg := testutil.Config()
	cfg.VoiceEnabled = true
	s := &Service{Pool: p, Config: cfg, Guards: &platform.Guards{}}
	ai := &fakeResponder{}
	chat := &Chat{Service: s, AI: ai}
	ctx := context.Background()

	r := chatRequest(t, s, owner, "", map[string]any{"mode": "personal"})
	started, e := chat.start(ctx, r)
	if e != nil {
		t.Fatal(e)
	}
	commit(t, r)
	id := started.Body.(map[string]any)["session_id"].(string)

	r = chatRequest(t, s, owner, id, map[string]any{"text": "It has been a heavy week.", "recent": []any{map[string]any{"role": "assistant", "text": "Hi, I am here."}}})
	turn, e := chat.turn(ctx, r)
	if e != nil {
		t.Fatal(e)
	}
	commit(t, r)
	reply := turn.Body.(map[string]any)
	if reply["reply"] != "I hear you. Tell me more." || reply["mode"] != "normal" {
		t.Fatalf("unexpected turn %#v", reply)
	}
	if len(ai.seen.Recent) != 2 || ai.seen.Recent[1].Text != "It has been a heavy week." {
		t.Fatalf("history not passed: %#v", ai.seen.Recent)
	}

	r = chatRequest(t, s, owner, id, map[string]any{"recent": []any{map[string]any{"role": "user", "text": "It has been a heavy week."}, map[string]any{"role": "assistant", "text": "I hear you."}}})
	ended, e := chat.end(ctx, r)
	if e != nil {
		t.Fatal(e)
	}
	commit(t, r)
	if ended.Body.(map[string]any)["draft_ready"] != true {
		t.Fatal("draft not prepared")
	}

	// The draft must be readable by a fresh instance (empty memory) and stored
	// encrypted, never as plain text.
	var payload []byte
	if e = p.QueryRow(ctx, `SELECT payload FROM session_drafts WHERE session_id=$1`, id).Scan(&payload); e != nil {
		t.Fatal(e)
	}
	if string(payload) == "" || containsText(payload, "A long week") {
		t.Fatal("draft payload is not encrypted")
	}
	fresh := &Service{Pool: p, Config: cfg, Guards: &platform.Guards{}}
	r = chatRequest(t, fresh, owner, id, nil)
	draft, e := fresh.getDraft(ctx, r)
	if e != nil {
		t.Fatal(e)
	}
	d := draft.Body.(Draft)
	if d.Topic != "A long week" || len(d.Memories) != 1 {
		t.Fatalf("unexpected draft %#v", d)
	}

	r = chatRequest(t, fresh, owner, id, map[string]any{"version": float64(1), "save_journal": true, "save_mood": false, "mood": "okay", "memory_candidate_ids": []any{d.Memories[0].ID}})
	if _, e = fresh.save(ctx, r); e != nil {
		t.Fatal(e)
	}
	commit(t, r)
	for table, want := range map[string]int{"journals": 1, "memories": 1, "session_drafts": 0} {
		var count int
		column := "owner_id"
		if e = p.QueryRow(ctx, "SELECT count(*) FROM "+table+" WHERE "+column+"=$1", owner).Scan(&count); e != nil || count != want {
			t.Fatalf("%s count=%d err=%v", table, count, e)
		}
	}
}

func TestChatSafetyOfferIsVisibleToAnotherInstance(t *testing.T) {
	p := testutil.Database(t)
	owner := testutil.Owner(t, p)
	if _, e := p.Exec(context.Background(), `UPDATE profiles SET locale='en-US' WHERE id=$1`, owner); e != nil {
		t.Fatal(e)
	}
	cfg := testutil.Config()
	cfg.VoiceEnabled = true
	s := &Service{Pool: p, Config: cfg, Guards: &platform.Guards{}}
	chat := &Chat{Service: s, AI: &fakeResponder{route: safety.RouteSafetyFallback, signal: safety.SignalSerious}}
	ctx := context.Background()
	r := chatRequest(t, s, owner, "", map[string]any{"mode": "private"})
	started, e := chat.start(ctx, r)
	if e != nil {
		t.Fatal(e)
	}
	commit(t, r)
	id := started.Body.(map[string]any)["session_id"].(string)
	r = chatRequest(t, s, owner, id, map[string]any{"text": "I do not feel safe.", "recent": []any{}})
	turn, e := chat.turn(ctx, r)
	if e != nil {
		t.Fatal(e)
	}
	commit(t, r)
	body := turn.Body.(map[string]any)
	eventID, _ := body["safety_event_id"].(string)
	if body["mode"] != "safety" || eventID == "" {
		t.Fatalf("expected safety offer, got %#v", body)
	}
	fresh := &Service{Pool: p, Config: cfg}
	event, ok := fresh.SafetyEvent(owner, eventID)
	if !ok || event.ReasonCode != "serious_signal" || event.SessionID != id {
		t.Fatalf("safety event not shared: %#v %v", event, ok)
	}
	if _, ok = fresh.SafetyEvent(testutil.Owner(t, p), eventID); ok {
		t.Fatal("another owner can read the safety event")
	}
}

func TestChatRejectsEndedAndForeignSessions(t *testing.T) {
	p := testutil.Database(t)
	owner := testutil.Owner(t, p)
	other := testutil.Owner(t, p)
	for _, id := range []string{owner, other} {
		if _, e := p.Exec(context.Background(), `UPDATE profiles SET locale='en-US' WHERE id=$1`, id); e != nil {
			t.Fatal(e)
		}
	}
	cfg := testutil.Config()
	cfg.VoiceEnabled = true
	s := &Service{Pool: p, Config: cfg, Guards: &platform.Guards{}}
	chat := &Chat{Service: s, AI: &fakeResponder{}}
	ctx := context.Background()
	r := chatRequest(t, s, owner, "", map[string]any{"mode": "private"})
	started, e := chat.start(ctx, r)
	if e != nil {
		t.Fatal(e)
	}
	commit(t, r)
	id := started.Body.(map[string]any)["session_id"].(string)
	r = chatRequest(t, s, other, id, map[string]any{"text": "hello", "recent": []any{}})
	if _, e = chat.turn(ctx, r); e == nil {
		t.Fatal("foreign owner used the session")
	}
	_ = r.Tx.Rollback(ctx)
	// A new conversation supersedes the old one.
	r = chatRequest(t, s, owner, "", map[string]any{"mode": "private"})
	if _, e = chat.start(ctx, r); e != nil {
		t.Fatal(e)
	}
	commit(t, r)
	r = chatRequest(t, s, owner, id, map[string]any{"text": "hello", "recent": []any{}})
	if _, e = chat.turn(ctx, r); e == nil {
		t.Fatal("superseded session still accepted turns")
	}
	_ = r.Tx.Rollback(ctx)
}

func containsText(b []byte, text string) bool {
	for i := 0; i+len(text) <= len(b); i++ {
		if string(b[i:i+len(text)]) == text {
			return true
		}
	}
	return false
}
