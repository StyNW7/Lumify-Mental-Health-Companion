package safety

import (
	"context"
	"errors"
	"testing"
	"time"
)

func TestAlternatePackServesItsLanguage(t *testing.T) {
	now := time.Now()
	english := testReviewedContent(now)
	english.Locale = "en-US"
	english.GeneralText = "Let us pause and breathe."
	indonesian := testReviewedContent(now)
	indonesian.Locale = "id-ID"
	model := &fakeModel{assessErr: errors.New("offline")}
	p := NewPipeline(PipelineConfig{Model: model, Reviewed: english, Alternates: []ReviewedContent{indonesian}, Now: func() time.Time { return now }})
	for locale, want := range map[string]string{"en-US": english.SeriousText, "id-ID": indonesian.SeriousText} {
		got, err := p.Respond(context.Background(), ConversationRequest{Locale: locale, Transcript: "halo"})
		if err != nil || got.Text != want {
			t.Fatalf("%s: got %q %v, want %q", locale, got.Text, err, want)
		}
	}
	if _, err := p.Respond(context.Background(), ConversationRequest{Locale: "fr-FR", Transcript: "bonjour"}); !errors.Is(err, ErrNoReviewedContent) {
		t.Fatalf("unsupported language was served: %v", err)
	}
}
