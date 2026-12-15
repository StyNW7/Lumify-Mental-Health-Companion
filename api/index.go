// Package handler is the Vercel Go function that serves the whole Lumify API.
// vercel.json rewrites /v1/* and /health/* here; see backend/serverless.
package handler

import (
	"net/http"

	"github.com/StyNW7/Lumify/backend/serverless"
)

// Handler is invoked by the Vercel Go runtime for every API request.
func Handler(w http.ResponseWriter, r *http.Request) {
	serverless.Handler(w, r)
}
