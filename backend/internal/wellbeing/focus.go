package wellbeing

import (
	"context"

	"github.com/StyNW7/Lumify/backend/internal/platform"
)

const focusProjection = `jsonb_build_object('id',id,'minutes',minutes,'completed_at',completed_at)`

func (s *Service) listFocus(ctx context.Context, r *platform.Request) (platform.Result, error) {
	n, cursor, err := page(r, s.Config.CursorKey, "focus-sessions")
	if err != nil {
		return platform.Result{}, err
	}
	stamp, id := pageStart(cursor)
	items, err := platform.Rows(ctx, readQuery(r, s.Pool), `SELECT `+focusProjection+` FROM focus_sessions
		WHERE owner_id=$1 AND (completed_at,id)<($2,$3::uuid)
		ORDER BY completed_at DESC,id DESC LIMIT $4`, r.Owner(), stamp, id, n+1)
	if err != nil {
		return platform.Result{}, err
	}
	next := nextCursor(s.Config.CursorKey, r.Owner(), "focus-sessions", items, n, "completed_at")
	return platform.OK(map[string]any{"items": itemsOrEmpty(items, n), "next_cursor": next}), nil
}

func (s *Service) createFocus(ctx context.Context, r *platform.Request) (platform.Result, error) {
	minutes := r.Int("minutes")
	if minutes < 1 || minutes > 180 {
		return platform.Result{}, platform.Invalid("Focus minutes must be between 1 and 180.")
	}
	id := platform.ID()
	if _, err := r.Tx.Exec(ctx, `INSERT INTO focus_sessions(id,owner_id,minutes) VALUES($1,$2,$3)`, id, r.Owner(), minutes); err != nil {
		return platform.Result{}, err
	}
	item, err := platform.Row(ctx, r.Tx, `SELECT `+focusProjection+` FROM focus_sessions WHERE id=$1 AND owner_id=$2`, id, r.Owner())
	return platform.Created(item), err
}
