package jobs

import (
	"context"
	"errors"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

// PostgresObjects stores encrypted export bytes in the private_objects table.
// Serverless hosts have no durable disk, so the database holds the ciphertext;
// retention removes objects whose export job has expired.
type PostgresObjects struct{ Pool *pgxpool.Pool }

func objectKey(key string) (uuid.UUID, error) {
	u, e := uuid.Parse(key)
	if e != nil || u.String() != key {
		return uuid.UUID{}, errors.New("invalid object key")
	}
	return u, nil
}

func (o PostgresObjects) Put(ctx context.Context, key string, b []byte) error {
	u, e := objectKey(key)
	if e != nil {
		return e
	}
	_, e = o.Pool.Exec(ctx, `INSERT INTO private_objects(key,data) VALUES($1,$2) ON CONFLICT (key) DO UPDATE SET data=EXCLUDED.data,created_at=now()`, u, b)
	return e
}

func (o PostgresObjects) Get(ctx context.Context, key string) ([]byte, error) {
	u, e := objectKey(key)
	if e != nil {
		return nil, e
	}
	var b []byte
	e = o.Pool.QueryRow(ctx, `SELECT data FROM private_objects WHERE key=$1`, u).Scan(&b)
	if errors.Is(e, pgx.ErrNoRows) {
		return nil, errors.New("object not found")
	}
	return b, e
}

func (o PostgresObjects) Delete(ctx context.Context, key string) error {
	u, e := objectKey(key)
	if e != nil {
		return e
	}
	_, e = o.Pool.Exec(ctx, `DELETE FROM private_objects WHERE key=$1`, u)
	return e
}

// Reconcile removes stored objects that no export job references any more.
func (o PostgresObjects) Reconcile(ctx context.Context, keep func(context.Context, string) (bool, error)) error {
	rows, e := o.Pool.Query(ctx, `SELECT key::text FROM private_objects WHERE created_at<now()-interval '1 hour'`)
	if e != nil {
		return e
	}
	keys := []string{}
	for rows.Next() {
		var k string
		if rows.Scan(&k) == nil {
			keys = append(keys, k)
		}
	}
	rows.Close()
	for _, k := range keys {
		ok, e := keep(ctx, k)
		if e != nil {
			return e
		}
		if !ok {
			if e = o.Delete(ctx, k); e != nil {
				return e
			}
		}
	}
	return nil
}
