// Command vercel-local serves the API exactly as the Vercel function does
// (serverless mode, browser speech, no background workers) on HTTP_ADDR or
// 127.0.0.1:8080. It reads ../.env and .env when present, so on any OS:
//
//	cd backend && go run ./cmd/vercel-local
//
// Pair it with `npm run dev` in frontend for a local copy of production.
package main

import (
	"bufio"
	"log"
	"net/http"
	"os"
	"strings"
	"time"

	"github.com/StyNW7/Lumify/backend/serverless"
)

func main() {
	for _, path := range []string{".env", "../.env"} {
		loadEnv(path)
	}
	addr := os.Getenv("HTTP_ADDR")
	if addr == "" || strings.HasPrefix(addr, ":") {
		addr = "127.0.0.1:8080"
	}
	log.Printf("Lumify API (Vercel mode) on http://%s", addr)
	server := &http.Server{
		Addr:              addr,
		Handler:           http.HandlerFunc(serverless.Handler),
		ReadHeaderTimeout: 10 * time.Second,
	}
	log.Fatal(server.ListenAndServe())
}

// loadEnv sets KEY=VALUE lines that are not already set in the environment.
func loadEnv(path string) {
	f, err := os.Open(path)
	if err != nil {
		return
	}
	defer f.Close()
	scanner := bufio.NewScanner(f)
	for scanner.Scan() {
		line := strings.TrimSpace(scanner.Text())
		if line == "" || strings.HasPrefix(line, "#") {
			continue
		}
		key, value, ok := strings.Cut(line, "=")
		key = strings.TrimSpace(strings.TrimPrefix(key, "export "))
		if !ok || key == "" {
			continue
		}
		value = strings.Trim(strings.TrimSpace(value), `"'`)
		if _, exists := os.LookupEnv(key); !exists {
			_ = os.Setenv(key, value)
		}
	}
}
