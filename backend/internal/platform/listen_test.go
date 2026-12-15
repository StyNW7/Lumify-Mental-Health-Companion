package platform

import "testing"

func TestListenAddrPrefersHTTPAddrThenPort(t *testing.T) {
	t.Setenv("HTTP_ADDR", "")
	t.Setenv("PORT", "")
	if got := listenAddr(); got != "127.0.0.1:8080" {
		t.Fatalf("default listen address = %q", got)
	}
	t.Setenv("PORT", "10000")
	if got := listenAddr(); got != ":10000" {
		t.Fatalf("PORT listen address = %q", got)
	}
	t.Setenv("PORT", "not-a-port")
	if got := listenAddr(); got != "127.0.0.1:8080" {
		t.Fatalf("invalid PORT must be ignored, got %q", got)
	}
	t.Setenv("HTTP_ADDR", ":9090")
	t.Setenv("PORT", "10000")
	if got := listenAddr(); got != ":9090" {
		t.Fatalf("HTTP_ADDR must win, got %q", got)
	}
}
