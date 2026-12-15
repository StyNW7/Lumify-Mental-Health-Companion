# Build the API, migration, and offline admin binaries in a reproducible Go image.
FROM golang:1.27.1-bookworm AS build

WORKDIR /src/backend
COPY backend/go.mod backend/go.sum ./
RUN go mod download
COPY backend/ ./

RUN CGO_ENABLED=0 GOOS=linux go build -trimpath -ldflags='-s -w' -o /out/lumify-api ./cmd/api \
    && CGO_ENABLED=0 GOOS=linux go build -trimpath -ldflags='-s -w' -o /out/lumify-migrate ./cmd/migrate \
    && CGO_ENABLED=0 GOOS=linux go build -trimpath -ldflags='-s -w' -o /out/lumify-admin ./cmd/admin \
    && mkdir -p /out/private-data \
    && chmod 0700 /out/private-data

FROM gcr.io/distroless/static-debian12:nonroot

WORKDIR /app
COPY --from=build /out/lumify-api /app/lumify-api
COPY --from=build /out/lumify-migrate /app/lumify-migrate
COPY --from=build /out/lumify-admin /app/lumify-admin
COPY --from=build --chown=65532:65532 /out/private-data /app/private-data
# Owner-reviewed English voice fallback pack. Used only when VOICE_ENABLED=true
# and CONTENT_PACK_PATH points at it.
COPY backend/content/voice-fallback.en-US.json /app/content/voice-fallback.en-US.json

USER nonroot:nonroot
ENTRYPOINT ["/app/lumify-api"]
