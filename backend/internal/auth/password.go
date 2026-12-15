package auth

import (
	"crypto/rand"
	"crypto/subtle"
	"encoding/base64"
	"errors"
	"fmt"
	"net/mail"
	"strings"
	"unicode"
	"unicode/utf8"

	"github.com/StyNW7/Lumify/backend/internal/platform"
	"golang.org/x/crypto/argon2"
)

// argon2id parameters follow the OWASP Password Storage Cheat Sheet
// (m=19 MiB, t=2, p=1). They are stored with every hash, so they can be
// raised later without invalidating existing passwords.
const (
	argonTime    uint32 = 2
	argonMemory  uint32 = 19 * 1024
	argonThreads uint8  = 1
	argonKeyLen  uint32 = 32
	argonSaltLen        = 16

	minPasswordLength = 8
	maxPasswordLength = 128
)

var errMalformedHash = errors.New("auth: malformed password hash")

// HashPassword returns a PHC-formatted argon2id hash (used by demo seeding).
func HashPassword(password string) (string, error) { return hashPassword(password) }

// hashPassword returns a PHC-formatted argon2id hash.
func hashPassword(password string) (string, error) {
	salt := make([]byte, argonSaltLen)
	if _, err := rand.Read(salt); err != nil {
		return "", err
	}
	key := argon2.IDKey([]byte(password), salt, argonTime, argonMemory, argonThreads, argonKeyLen)
	return fmt.Sprintf("$argon2id$v=%d$m=%d,t=%d,p=%d$%s$%s", argon2.Version, argonMemory, argonTime, argonThreads,
		base64.RawStdEncoding.EncodeToString(salt), base64.RawStdEncoding.EncodeToString(key)), nil
}

// verifyPassword compares a password with a stored hash in constant time.
func verifyPassword(password, encoded string) (bool, error) {
	parts := strings.Split(encoded, "$")
	if len(parts) != 6 || parts[1] != "argon2id" {
		return false, errMalformedHash
	}
	var version int
	if _, err := fmt.Sscanf(parts[2], "v=%d", &version); err != nil || version != argon2.Version {
		return false, errMalformedHash
	}
	var memory, iterations uint32
	var threads uint8
	if _, err := fmt.Sscanf(parts[3], "m=%d,t=%d,p=%d", &memory, &iterations, &threads); err != nil || memory == 0 || iterations == 0 || threads == 0 {
		return false, errMalformedHash
	}
	salt, err := base64.RawStdEncoding.DecodeString(parts[4])
	if err != nil {
		return false, errMalformedHash
	}
	want, err := base64.RawStdEncoding.DecodeString(parts[5])
	if err != nil || len(want) == 0 {
		return false, errMalformedHash
	}
	got := argon2.IDKey([]byte(password), salt, iterations, memory, threads, uint32(len(want)))
	return subtle.ConstantTimeCompare(got, want) == 1, nil
}

// dummyHash is verified when an email is unknown, so a failed sign-in takes
// the same time whether or not the account exists.
var dummyHash, _ = hashPassword("lumify-timing-equaliser")

// normalizeEmail lower-cases and validates a bare email address.
func normalizeEmail(raw string) (string, error) {
	email := strings.ToLower(strings.TrimSpace(raw))
	if email == "" || len(email) > 254 || !utf8.ValidString(email) {
		return "", platform.Invalid("Enter a valid email address.")
	}
	parsed, err := mail.ParseAddress(email)
	if err != nil || parsed.Address != email || parsed.Name != "" {
		return "", platform.Invalid("Enter a valid email address.")
	}
	at := strings.LastIndexByte(email, '@')
	if at < 1 || !strings.Contains(email[at+1:], ".") {
		return "", platform.Invalid("Enter a valid email address.")
	}
	return email, nil
}

// validatePassword applies a simple, humane policy: 8 to 128 characters,
// with at least one letter and one digit.
func validatePassword(password string) error {
	n := utf8.RuneCountInString(password)
	if !utf8.ValidString(password) || n < minPasswordLength || n > maxPasswordLength {
		return platform.Fail(400, "weak_password", "Use 8 to 128 characters for your password.")
	}
	var letter, digit bool
	for _, r := range password {
		switch {
		case unicode.IsLetter(r):
			letter = true
		case unicode.IsDigit(r):
			digit = true
		}
	}
	if !letter || !digit {
		return platform.Fail(400, "weak_password", "Use at least one letter and one number in your password.")
	}
	return nil
}
