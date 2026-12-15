package wellbeing

import (
	"context"
	"encoding/json"

	"github.com/StyNW7/Lumify/backend/internal/platform"
)

// Wellbeing checks are self-reflection tools, never a diagnosis.
//
//   - who5: the WHO-5 Well-Being Index. Five items scored 0-5; the raw sum
//     times four gives 0-100. A score of 50 or below suggests low wellbeing
//     and 28 or below is a common cut-off for further support.
//   - digital_balance: six items about screen habits (sleep, breaks,
//     notifications, scrolling, focus, offline time), each 0-4 where higher
//     is healthier, scaled to 0-100.
const checkProjection = `jsonb_build_object('id',id,'kind',kind,'answers',answers,'score',score,'band',band,'created_at',created_at)`

type checkSpec struct {
	items, max int
	band       func(score int) string
}

var checkSpecs = map[string]checkSpec{
	"who5": {items: 5, max: 5, band: func(score int) string {
		switch {
		case score <= 28:
			return "low"
		case score <= 50:
			return "fair"
		default:
			return "good"
		}
	}},
	"digital_balance": {items: 6, max: 4, band: func(score int) string {
		switch {
		case score < 40:
			return "low"
		case score < 70:
			return "fair"
		default:
			return "good"
		}
	}},
}

// ScoreCheck validates answers and returns the 0-100 score and band.
func ScoreCheck(kind string, raw any) ([]int, int, string, error) { return scoreCheck(kind, raw) }

// scoreCheck validates the answers and returns the 0-100 score and band.
func scoreCheck(kind string, raw any) ([]int, int, string, error) {
	spec, ok := checkSpecs[kind]
	if !ok {
		return nil, 0, "", platform.Invalid("Unknown check.")
	}
	values, ok := raw.([]any)
	if !ok || len(values) != spec.items {
		return nil, 0, "", platform.Invalid("Answer every question.")
	}
	answers := make([]int, len(values))
	sum := 0
	for i, v := range values {
		var n int
		switch x := v.(type) {
		case float64:
			if x != float64(int(x)) {
				return nil, 0, "", platform.Invalid("Answers must be whole numbers.")
			}
			n = int(x)
		case json.Number:
			parsed, err := x.Int64()
			if err != nil {
				return nil, 0, "", platform.Invalid("Answers must be whole numbers.")
			}
			n = int(parsed)
		case int:
			n = x
		default:
			return nil, 0, "", platform.Invalid("Answers must be whole numbers.")
		}
		if n < 0 || n > spec.max {
			return nil, 0, "", platform.Invalid("An answer is out of range.")
		}
		answers[i] = n
		sum += n
	}
	score := (sum*100 + spec.items*spec.max/2) / (spec.items * spec.max)
	return answers, score, spec.band(score), nil
}

func (s *Service) listChecks(ctx context.Context, r *platform.Request) (platform.Result, error) {
	n, cursor, err := page(r, s.Config.CursorKey, "wellbeing-checks")
	if err != nil {
		return platform.Result{}, err
	}
	stamp, id := pageStart(cursor)
	items, err := platform.Rows(ctx, readQuery(r, s.Pool), `SELECT `+checkProjection+` FROM wellbeing_checks
		WHERE owner_id=$1 AND (created_at,id)<($2,$3::uuid)
		ORDER BY created_at DESC,id DESC LIMIT $4`, r.Owner(), stamp, id, n+1)
	if err != nil {
		return platform.Result{}, err
	}
	next := nextCursor(s.Config.CursorKey, r.Owner(), "wellbeing-checks", items, n, "created_at")
	return platform.OK(map[string]any{"items": itemsOrEmpty(items, n), "next_cursor": next}), nil
}

func (s *Service) createCheck(ctx context.Context, r *platform.Request) (platform.Result, error) {
	kind := r.String("kind")
	answers, score, band, err := scoreCheck(kind, r.Body["answers"])
	if err != nil {
		return platform.Result{}, err
	}
	id := platform.ID()
	if _, err = r.Tx.Exec(ctx, `INSERT INTO wellbeing_checks(id,owner_id,kind,answers,score,band) VALUES($1,$2,$3,$4,$5,$6)`, id, r.Owner(), kind, answers, score, band); err != nil {
		return platform.Result{}, err
	}
	item, err := platform.Row(ctx, r.Tx, `SELECT `+checkProjection+` FROM wellbeing_checks WHERE id=$1 AND owner_id=$2`, id, r.Owner())
	return platform.Created(item), err
}
