// Command vercel runs the Lumify API.
//
// On Vercel it is the entrypoint of the "backend" service (vercel.json) and
// listens on $PORT, as Vercel requires. Locally, run it from this directory:
//
//	go run ./cmd/vercel
//
// It then reads ../.env (and .env) and listens on 127.0.0.1:8080, where the
// Vite dev server proxies /v1 and /health.
//
// Every instance is stateless (package serverless): the API is assembled on
// the first request, there are no background workers, and transient
// conversation state is stored in PostgreSQL, so any number can run at once.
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
	addr := ""
	if port := os.Getenv("PORT"); port != "" {
		addr = ":" + port
	} else {
		// Local development: load .env files without overriding real variables.
		for _, path := range []string{".env", "../.env"} {
			loadEnv(path)
		}
		addr = os.Getenv("HTTP_ADDR")
		if addr == "" || strings.HasPrefix(addr, ":") {
			addr = "127.0.0.1:8080"
		}
	}
	server := &http.Server{
		Addr:              addr,
		Handler:           http.HandlerFunc(serverless.Handler),
		ReadHeaderTimeout: 10 * time.Second,
		IdleTimeout:       60 * time.Second,
	}
	log.Printf("Lumify API listening on %s", addr)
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
