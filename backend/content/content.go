// Package content embeds owner-reviewed content packs so every deployment,
// including single-binary serverless functions, ships with them.
package content

import _ "embed"

// VoiceFallbackEnUS is the owner-authorized English fallback pack for voice.
//
//go:embed voice-fallback.en-US.json
var VoiceFallbackEnUS []byte

// VoiceFallbackIdID is the owner-authorized Indonesian fallback pack, used
// when a person sets their language to Bahasa Indonesia.
//
//go:embed voice-fallback.id-ID.json
var VoiceFallbackIdID []byte
