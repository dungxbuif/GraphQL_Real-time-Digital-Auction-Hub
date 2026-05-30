package db

import (
	"context"
	"fmt"
	"os"

	"github.com/jackc/pgx/v5/pgxpool"
)

func ConnectPostgres(ctx context.Context) (*pgxpool.Pool, error) {
	host := os.Getenv("DB_HOST")
	if host == "" {
		host = "localhost"
	}
	port := os.Getenv("DB_PORT")
	if port == "" {
		port = "5432"
	}
	user := os.Getenv("DB_USERNAME")
	if user == "" {
		user = "auction"
	}
	pass := os.Getenv("DB_PASSWORD")
	if pass == "" {
		pass = "auction"
	}
	dbname := os.Getenv("DB_DATABASE")
	if dbname == "" {
		dbname = "auction_hub"
	}

	dsn := fmt.Sprintf("postgres://%s:%s@%s:%s/%s?sslmode=disable", user, pass, host, port, dbname)

	config, err := pgxpool.ParseConfig(dsn)
	if err != nil {
		return nil, fmt.Errorf("unable to parse connection config: %w", err)
	}

	pool, err := pgxpool.NewWithConfig(ctx, config)
	if err != nil {
		return nil, fmt.Errorf("unable to create connection pool: %w", err)
	}

	// Ping connection to verify it's active
	if err := pool.Ping(ctx); err != nil {
		pool.Close()
		return nil, fmt.Errorf("unable to ping database: %w", err)
	}

	return pool, nil
}

// Migrate automatically runs migrations for the bidding tables.
func Migrate(ctx context.Context, pool *pgxpool.Pool) error {
	_, err := pool.Exec(ctx, `
		CREATE TABLE IF NOT EXISTS bidding.idempotency_keys (
			idempotency_key text PRIMARY KEY,
			user_id uuid NOT NULL,
			auction_id uuid NOT NULL,
			result_bid_id uuid,
			created_at timestamptz NOT NULL DEFAULT now()
		);
		CREATE TABLE IF NOT EXISTS bidding.bids (
			id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
			auction_id uuid NOT NULL,
			bidder_id uuid NOT NULL,
			amount numeric(12,2) NOT NULL,
			accepted boolean NOT NULL,
			idempotency_key text NOT NULL UNIQUE,
			created_at timestamptz NOT NULL DEFAULT now()
		);
		CREATE INDEX IF NOT EXISTS bidding_bids_auction_created_idx ON bidding.bids(auction_id, created_at DESC, id DESC);
	`)
	return err
}
