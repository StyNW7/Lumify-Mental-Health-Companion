package conversation

import (
	"context"
	"encoding/json"
	"time"

	"github.com/StyNW7/Lumify/backend/internal/platform"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgconn"
)

// dbtx is the subset of pgx used by both a pool and a transaction.
type dbtx interface {
	Exec(context.Context, string, ...any) (pgconn.CommandTag, error)
	QueryRow(context.Context, string, ...any) pgx.Row
}

// Unsaved drafts and live safety offers are written through to PostgreSQL so
// any instance can serve the follow-up request. Process memory is only a cache.

func (s *Service) storeDraft(ctx context.Context, q dbtx, entry storedDraft) error {
	s.mu.Lock()
	s.init()
	s.drafts[entry.Draft.SessionID] = entry
	s.mu.Unlock()
	if q == nil || len(s.Config.DataKey) == 0 {
		return nil
	}
	plain, err := json.Marshal(entry.Draft)
	if err != nil {
		return err
	}
	sealed, err := platform.Encrypt(s.Config.DataKey, plain)
	if err != nil {
		return err
	}
	_, err = q.Exec(ctx, `INSERT INTO session_drafts(session_id,owner_id,generation,payload,key_version,expires_at) VALUES($1,$2,$3,$4,$5,$6)
		ON CONFLICT (session_id) DO UPDATE SET payload=EXCLUDED.payload,key_version=EXCLUDED.key_version,expires_at=EXCLUDED.expires_at,generation=EXCLUDED.generation`,
		entry.Draft.SessionID, entry.Owner, entry.Generation, sealed, s.Config.KeyVersion, entry.Draft.ExpiresAt)
	return err
}

func (s *Service) loadDraft(ctx context.Context, q dbtx, id string) (storedDraft, bool) {
	s.mu.Lock()
	s.init()
	entry, ok := s.drafts[id]
	s.mu.Unlock()
	if ok {
		return entry, true
	}
	if q == nil || len(s.Config.DataKey) == 0 {
		return storedDraft{}, false
	}
	var sealed []byte
	if err := q.QueryRow(ctx, `SELECT owner_id::text,generation,payload FROM session_drafts WHERE session_id=$1 AND expires_at>now()`, id).Scan(&entry.Owner, &entry.Generation, &sealed); err != nil {
		return storedDraft{}, false
	}
	plain, err := platform.Decrypt(s.Config.DataKey, sealed)
	if err != nil || json.Unmarshal(plain, &entry.Draft) != nil {
		return storedDraft{}, false
	}
	return entry, true
}

func (s *Service) forgetDraft(ctx context.Context, q dbtx, id string) error {
	s.mu.Lock()
	s.init()
	delete(s.drafts, id)
	s.mu.Unlock()
	if q == nil {
		return nil
	}
	_, err := q.Exec(ctx, `DELETE FROM session_drafts WHERE session_id=$1`, id)
	return err
}

func (s *Service) rememberEvent(ctx context.Context, event SafetyEvent) {
	s.mu.Lock()
	s.init()
	s.events[event.ID] = event
	s.mu.Unlock()
	if s.Pool == nil {
		return
	}
	var session any
	if event.SessionID != "" {
		session = event.SessionID
	}
	c, stop := context.WithTimeout(context.WithoutCancel(ctx), 3*time.Second)
	defer stop()
	_, _ = s.Pool.Exec(c, `INSERT INTO pending_safety_events(id,owner_id,session_id,reason_code,expires_at) VALUES($1,$2,$3,$4,$5) ON CONFLICT (id) DO NOTHING`,
		event.ID, event.Owner, session, event.ReasonCode, event.Expires)
}

func (s *Service) storedEvent(owner, id string) (SafetyEvent, bool) {
	if s.Pool == nil {
		return SafetyEvent{}, false
	}
	c, stop := context.WithTimeout(context.Background(), 3*time.Second)
	defer stop()
	event := SafetyEvent{ID: id, Owner: owner}
	var session *string
	if err := s.Pool.QueryRow(c, `SELECT session_id::text,reason_code,expires_at FROM pending_safety_events WHERE id=$1 AND owner_id=$2 AND expires_at>now()`, id, owner).Scan(&session, &event.ReasonCode, &event.Expires); err != nil {
		return SafetyEvent{}, false
	}
	if session != nil {
		event.SessionID = *session
	}
	return event, true
}

func (s *Service) sessionHadSafetyOffer(ctx context.Context, q dbtx, id string) bool {
	s.mu.Lock()
	for _, event := range s.events {
		if event.SessionID == id {
			s.mu.Unlock()
			return true
		}
	}
	s.mu.Unlock()
	if q == nil {
		return false
	}
	var offered bool
	_ = q.QueryRow(ctx, `SELECT EXISTS(SELECT 1 FROM pending_safety_events WHERE session_id=$1)`, id).Scan(&offered)
	return offered
}

// forgetOwner removes persisted transient state when an owner's history is
// cleared or the account is closing.
func (s *Service) forgetOwner(owner string, drafts bool) {
	if s.Pool == nil {
		return
	}
	c, stop := context.WithTimeout(context.Background(), 5*time.Second)
	defer stop()
	_, _ = s.Pool.Exec(c, `DELETE FROM pending_safety_events WHERE owner_id=$1`, owner)
	if drafts {
		_, _ = s.Pool.Exec(c, `DELETE FROM session_drafts WHERE owner_id=$1`, owner)
	}
}
