// Package demo seeds two shared demo accounts so judges and visitors can try
// Lumify at once: Nadia, a university student using Lumify for herself, and
// Ratna, her mother, who supports her through the guardian view.
//
// All timestamps are relative to the moment of seeding, so the dashboards
// always show a recent, believable month. The daily cron reseeds the data,
// which also undoes any changes a visitor made.
package demo

import (
	"context"
	"errors"
	"fmt"
	"os"
	"strings"
	"time"

	"github.com/StyNW7/Lumify/backend/internal/auth"
	"github.com/StyNW7/Lumify/backend/internal/platform"
	"github.com/StyNW7/Lumify/backend/internal/wellbeing"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

const lockKey int64 = 0x4c554d44454d4f // "LUMDEMO"

// Enabled is true unless DEMO_ACCOUNTS=false.
func Enabled() bool {
	return !strings.EqualFold(strings.TrimSpace(os.Getenv("DEMO_ACCOUNTS")), "false")
}

// Ensure creates the demo accounts when they are missing. With maxAge > 0 it
// also reseeds them when they were last seeded more than maxAge ago.
func Ensure(ctx context.Context, pool *pgxpool.Pool, cfg platform.Config, maxAge time.Duration) error {
	if pool == nil {
		return errors.New("demo: nil pool")
	}
	tx, err := pool.Begin(ctx)
	if err != nil {
		return err
	}
	defer tx.Rollback(context.Background())
	if _, err = tx.Exec(ctx, `SELECT pg_advisory_xact_lock($1)`, lockKey); err != nil {
		return err
	}
	var exists bool
	var seeded *time.Time
	if err = tx.QueryRow(ctx, `SELECT EXISTS(SELECT 1 FROM profiles WHERE id=$1), (SELECT seeded_at FROM demo_state WHERE id=1)`, platform.DemoUserID).Scan(&exists, &seeded); err != nil {
		return err
	}
	if exists && (maxAge <= 0 || (seeded != nil && time.Since(*seeded) < maxAge)) {
		return nil
	}
	if _, err = tx.Exec(ctx, `DELETE FROM profiles WHERE id IN ($1,$2)`, platform.DemoUserID, platform.DemoGuardianID); err != nil {
		return err
	}
	if err = seed(ctx, tx, cfg, time.Now()); err != nil {
		return fmt.Errorf("demo: seed: %w", err)
	}
	if _, err = tx.Exec(ctx, `INSERT INTO demo_state(id,seeded_at) VALUES(1,now()) ON CONFLICT (id) DO UPDATE SET seeded_at=now()`); err != nil {
		return err
	}
	return tx.Commit(ctx)
}

type seeder struct {
	ctx  context.Context
	tx   pgx.Tx
	err  error
	now  time.Time
	zone *time.Location
}

func (s *seeder) exec(sql string, args ...any) {
	if s.err != nil {
		return
	}
	_, s.err = s.tx.Exec(s.ctx, sql, args...)
}

// at returns a local time `days` ago at hh:mm (Asia/Jakarta).
func (s *seeder) at(days, hour, minute int) time.Time {
	d := s.now.In(s.zone).AddDate(0, 0, -days)
	return time.Date(d.Year(), d.Month(), d.Day(), hour, minute, 0, 0, s.zone)
}

func seed(ctx context.Context, tx pgx.Tx, cfg platform.Config, now time.Time) error {
	zone, err := time.LoadLocation("Asia/Jakarta")
	if err != nil {
		zone = time.FixedZone("WIB", 7*3600)
	}
	policy := cfg.PolicyVersion
	if policy == "" {
		policy = "pilot-v1"
	}
	hash, err := auth.HashPassword(platform.DemoPassword)
	if err != nil {
		return err
	}
	s := &seeder{ctx: ctx, tx: tx, now: now, zone: zone}
	user, guardian := platform.DemoUserID, platform.DemoGuardianID

	// Accounts.
	for _, p := range []struct {
		id, name, email, role string
		joined                int
	}{{user, "Nadia", platform.DemoUserEmail, "user", 45}, {guardian, "Ratna", platform.DemoGuardianEmail, "guardian", 40}} {
		joined := s.at(p.joined, 19, 10)
		s.exec(`INSERT INTO profiles(id,issuer,identity_subject,display_name,locale,timezone,roles,age_band,eligibility,processing_policy_version,processing_granted_at,created_at,updated_at)
			VALUES($1,'lumify',$6,$2,'id-ID','Asia/Jakarta',ARRAY[$3]::text[],'18_plus','allowed',$4,$5,$5,$5)`, p.id, p.name, p.role, policy, joined, p.id)
		s.exec(`INSERT INTO preferences(owner_id,personality,voice,listen_first,memory_enabled,mood_history_enabled) VALUES($1,'friendly','marin',true,true,true)`, p.id)
		s.exec(`INSERT INTO password_credentials(owner_id,email,password_hash,created_at,updated_at) VALUES($1,$2,$3,$4,$4)`, p.id, p.email, hash, joined)
	}

	// Safety plan.
	s.exec(`INSERT INTO safety_plans(owner_id,steps) VALUES($1,$2)`, user, []string{
		"Tarik napas 4-4-6 selama satu menit.",
		"Telepon Ibu atau kirim pesan ke Dimas.",
		"Keluar kamar sebentar, jalan kaki tanpa ponsel.",
		"Tulis apa yang kurasakan di jurnal Lumify.",
		"Jika merasa tidak aman, hubungi 112 atau SEJIWA 119 ext. 8.",
	})
	s.exec(`INSERT INTO safety_plans(owner_id,steps) VALUES($1,$2)`, guardian, []string{})

	// A month of evening check-ins: a heavy exam fortnight, then a steady recovery.
	moods := map[int]string{
		29: "neutral", 28: "good", 27: "neutral", 25: "good", 24: "neutral", 23: "low",
		22: "low", 21: "very_low", 20: "low", 18: "neutral", 17: "very_low", 16: "low", 15: "low",
		14: "neutral", 13: "neutral", 12: "good", 10: "neutral", 9: "good", 8: "good",
		7: "good", 6: "neutral", 5: "good", 3: "very_good", 2: "good", 1: "very_good",
	}
	for days, label := range moods {
		when := s.at(days, 20+days%3, (days*7)%60)
		s.exec(`INSERT INTO mood_entries(id,owner_id,label,source,occurred_at,timezone,created_at,updated_at) VALUES($1,$2,$3,'check_in',$4,'Asia/Jakarta',$4,$4)`, platform.ID(), user, label, when)
	}

	// Wellbeing checks: WHO-5 and digital balance improving over the month.
	for _, c := range []struct {
		kind    string
		answers []any
		days    int
	}{
		{"who5", []any{2.0, 2.0, 2.0, 1.0, 2.0}, 26},
		{"digital_balance", []any{1.0, 1.0, 2.0, 1.0, 2.0, 1.0}, 24},
		{"who5", []any{1.0, 1.0, 2.0, 1.0, 1.0}, 17},
		{"digital_balance", []any{2.0, 2.0, 2.0, 2.0, 3.0, 2.0}, 12},
		{"who5", []any{3.0, 2.0, 2.0, 2.0, 3.0}, 10},
		{"digital_balance", []any{3.0, 3.0, 2.0, 3.0, 3.0, 3.0}, 3},
		{"who5", []any{3.0, 3.0, 3.0, 3.0, 4.0}, 2},
	} {
		answers, score, band, e := wellbeing.ScoreCheck(c.kind, c.answers)
		if e != nil {
			return e
		}
		when := s.at(c.days, 21, 5)
		s.exec(`INSERT INTO wellbeing_checks(id,owner_id,kind,answers,score,band,created_at,updated_at) VALUES($1,$2,$3,$4,$5,$6,$7,$7)`, platform.ID(), user, c.kind, answers, score, band, when)
	}

	// Focus sessions this week and last.
	for _, f := range []struct{ days, hour, minutes int }{
		{9, 9, 25}, {8, 10, 25}, {8, 14, 50}, {6, 9, 25}, {5, 13, 25}, {4, 9, 50},
		{3, 10, 25}, {3, 15, 25}, {2, 9, 25}, {1, 8, 25}, {1, 9, 25}, {1, 14, 50},
	} {
		when := s.at(f.days, f.hour, 35)
		s.exec(`INSERT INTO focus_sessions(id,owner_id,minutes,completed_at,created_at,updated_at) VALUES($1,$2,$3,$4,$4,$4)`, platform.ID(), user, f.minutes, when)
	}

	// Reflections the user chose to keep.
	for _, j := range []struct {
		days        int
		topic, text string
		insights    []string
	}{
		{18, "Minggu UTS yang menguras tenaga", "Tiga ujian dalam empat hari dan aku hampir tidak tidur. Aku sadar aku terus membuka ponsel setiap kali panik, padahal itu membuatku makin cemas. Malam ini aku coba napas 4-4-6 sebelum tidur, dan rasanya sedikit lebih tenang.", []string{"Saat panik, aku refleks membuka ponsel.", "Latihan napas membantuku tenang sebelum tidur."}},
		{13, "Akhirnya cerita ke Ibu", "Aku menelepon Ibu dan bilang aku sedang capek sekali. Ternyata Ibu tidak menghakimi, malah mengingatkanku untuk makan teratur dan tidak memaksakan diri. Lega rasanya bisa jujur.", []string{"Bercerita ke orang terdekat meringankan beban."}},
		{9, "Belajar bilang tidak", "Aku menolak satu kepanitiaan tambahan. Awalnya merasa bersalah, tapi sekarang jadwalku lebih masuk akal dan aku punya waktu untuk istirahat.", []string{"Menjaga batas adalah bentuk merawat diri."}},
		{5, "Malam tanpa scrolling", "Ponsel kutaruh di meja belajar pukul 22.15. Butuh waktu untuk terbiasa, tapi aku tertidur lebih cepat dan bangun lebih segar.", []string{"Digital sunset membuat tidurku lebih nyenyak.", "Kebiasaan kecil terasa berat di awal, lalu jadi mudah."}},
		{1, "Pagi yang lebih tenang", "Pagi ini aku sarapan tanpa membuka media sosial, lalu mengerjakan revisi proposal dengan sesi fokus 25 menit. Dua sesi selesai sebelum jam sepuluh. Aku bangga pada diriku.", []string{"Sesi fokus pendek membantuku memulai."}},
	} {
		when := s.at(j.days, 22, 10)
		s.exec(`INSERT INTO journals(id,owner_id,topic,reflection,insights,created_at,updated_at) VALUES($1,$2,$3,$4,$5,$6,$6)`, platform.ID(), user, j.topic, j.text, j.insights, when)
	}

	// Approved memories that personalise Talk to Lumify.
	for i, m := range []struct{ category, text string }{
		{"preference", "Suka belajar ditemani musik instrumental atau suara hujan."},
		{"person", "Ibu adalah orang yang paling nyaman untuk diajak bercerita."},
		{"goal", "Tidur sebelum pukul 23.00 di hari kuliah."},
		{"event", "Seminar proposal skripsi bulan depan."},
	} {
		when := s.at(20-i*4, 21, 30)
		s.exec(`INSERT INTO memories(id,owner_id,text,category,created_at,updated_at) VALUES($1,$2,$3,$4,$5,$5)`, platform.ID(), user, m.text, m.category, when)
	}

	// Circle of Trust, with an active guardian link to Ratna.
	mother, friend, sister := platform.ID(), platform.ID(), platform.ID()
	s.exec(`INSERT INTO contacts(id,owner_id,display_name,relationship,created_at,updated_at) VALUES($1,$2,'Ibu Ratna','family',$3,$3),($4,$2,'Dimas Arya','friend',$5,$5),($6,$2,'Kak Laras','family',$7,$7)`,
		mother, user, s.at(22, 19, 0), friend, s.at(21, 19, 5), sister, s.at(14, 20, 0))
	link := platform.ID()
	linked := s.at(20, 19, 30)
	s.exec(`INSERT INTO links(id,owner_id,recipient_id,contact_id,kind,state,created_at,updated_at) VALUES($1,$2,$3,$4,'guardian','active',$5,$5)`, link, user, guardian, mother, linked)
	var alertGrant string
	for _, scope := range []string{"wellbeing_pulse", "mood_trend", "safety_alerts", "trusted_contacts", "safety_plan", "referral_status"} {
		id := platform.ID()
		if scope == "safety_alerts" {
			alertGrant = id
		}
		s.exec(`INSERT INTO grants(id,owner_id,link_id,scope,policy_version,created_at,updated_at) VALUES($1,$2,$3,$4,$5,$6,$6)`, id, user, link, scope, policy, linked)
	}

	// Safety alerts Ratna received over the month. Most follow the heavy exam
	// fortnight; some Nadia sent herself, others followed a Lumify safety
	// prompt she agreed to. One went unanswered and expired, and the newest is
	// still open so the guardian view always has something to act on.
	for _, a := range []struct {
		days, hour, minute int
		reason, state      string
		answered           time.Duration // 0 = never acknowledged
		signal             string        // safety_events reason code for safety prompts
	}{
		{25, 21, 15, "user_request", "acknowledged", 12 * time.Minute, ""},
		{22, 23, 5, "safety_prompt", "acknowledged", 38 * time.Minute, "help_requested"},
		{21, 1, 20, "safety_prompt", "acknowledged", 64 * time.Minute, "serious_signal"},
		{17, 22, 40, "user_request", "acknowledged", 25 * time.Minute, ""},
		{15, 19, 30, "user_request", "expired", 0, ""},
		{12, 20, 50, "safety_prompt", "acknowledged", 9 * time.Minute, "help_requested"},
		{6, 21, 45, "user_request", "acknowledged", 6 * time.Minute, ""},
	} {
		created := s.at(a.days, a.hour, a.minute)
		var event any
		if a.signal != "" {
			id := platform.ID()
			event = id
			s.exec(`INSERT INTO safety_events(id,owner_id,policy_version,reason_code,created_at,expires_at) VALUES($1,$2,$3,$4,$5,$6)`, id, user, policy, a.signal, created.Add(-2*time.Minute), created.Add(24*time.Hour))
		}
		var acknowledged any
		updated := created.Add(24 * time.Hour)
		if a.answered > 0 {
			acknowledged = created.Add(a.answered)
			updated = created.Add(a.answered)
		}
		s.exec(`INSERT INTO support_requests(id,owner_id,contact_id,link_id,grant_id,safety_event_id,state,reason,confirmed_at,acknowledged_at,expires_at,created_at,updated_at)
			VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$9,$12)`, platform.ID(), user, mother, link, alertGrant, event, a.state, a.reason, created, acknowledged, created.Add(24*time.Hour), updated)
	}
	// Tonight's request is still waiting for Ratna. It stays open until the
	// next daily reseed.
	waiting := now.Add(-95 * time.Minute)
	s.exec(`INSERT INTO support_requests(id,owner_id,contact_id,link_id,grant_id,state,reason,confirmed_at,expires_at,created_at,updated_at)
		VALUES($1,$2,$3,$4,$5,'queued','user_request',$6,$7,$6,$6)`, platform.ID(), user, mother, link, alertGrant, waiting, now.Add(26*time.Hour))

	// Professional support she is considering.
	s.exec(`INSERT INTO referrals(id,owner_id,resource_id,state,created_at,updated_at) VALUES($1,$2,'00000000-0000-4000-9000-000000000022','contacted',$3,$4),($5,$2,'00000000-0000-4000-9000-000000000024','considering',$6,$6)`,
		platform.ID(), user, s.at(15, 20, 0), s.at(11, 19, 0), platform.ID(), s.at(8, 21, 0))
	return s.err
}
