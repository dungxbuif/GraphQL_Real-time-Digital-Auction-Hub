package main

import (
	"context"
	"log"
	"os"
	"time"

	"github.com/bxcodec/go-clean-arch/bidding-service/internal/db"
)

func main() {
	log.Println("Starting bidding service...")

	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()

	pool, err := db.ConnectPostgres(ctx)
	if err != nil {
		log.Fatalf("Failed to connect to Postgres: %v", err)
	}
	defer pool.Close()

	log.Println("Successfully connected to database with schema 'bidding'")

	// Setup port
	port := os.Getenv("BIDDING_PORT")
	if port == "" {
		port = "4003"
	}

	log.Printf("Bidding service base code ready on port %s", port)
}
