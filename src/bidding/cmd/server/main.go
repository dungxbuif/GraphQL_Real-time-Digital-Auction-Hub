package main

import (
	"context"
	"log"
	"net/http"
	"os"
	"time"

	"github.com/99designs/gqlgen/graphql/handler"
	"github.com/99designs/gqlgen/graphql/playground"
	"github.com/bxcodec/go-clean-arch/bidding-service/graph"
	"github.com/bxcodec/go-clean-arch/bidding-service/graph/generated"
	"github.com/bxcodec/go-clean-arch/bidding-service/internal/auth"
	"github.com/bxcodec/go-clean-arch/bidding-service/internal/db"
	"github.com/bxcodec/go-clean-arch/bidding-service/internal/redis"
)

func main() {
	log.Println("Starting bidding service...")

	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()

	// 1. Connect Postgres
	pool, err := db.ConnectPostgres(ctx)
	if err != nil {
		log.Fatalf("Failed to connect to Postgres: %v", err)
	}
	defer pool.Close()

	log.Println("Successfully connected to database with schema 'bidding'")

	// 2. Run database migrations
	if err := db.Migrate(context.Background(), pool); err != nil {
		log.Fatalf("Failed to run bidding migrations: %v", err)
	}
	log.Println("Bidding schema and tables migrated successfully.")

	// 3. Connect Redis
	redisURL := os.Getenv("REDIS_URL")
	if redisURL == "" {
		redisURL = "redis://localhost:6379"
	}
	pubSub, err := redis.NewPubSub(redisURL)
	if err != nil {
		log.Fatalf("Failed to connect to Redis: %v", err)
	}
	log.Println("Connected to Redis successfully.")

	// 4. JWT Secret
	jwtSecret := os.Getenv("JWT_SECRET")
	if os.Getenv("NODE_ENV") == "production" && (jwtSecret == "" || jwtSecret == "secret") {
		log.Fatalf("FATAL: JWT_SECRET environment variable is missing or insecure in production mode!")
	}
	if jwtSecret == "" {
		jwtSecret = "secret"
	}

	// 5. Setup gqlgen resolver and server
	resolver := &graph.Resolver{
		DB:        pool,
		PubSub:    pubSub,
		JWTSecret: jwtSecret,
	}

	server := handler.NewDefaultServer(generated.NewExecutableSchema(generated.Config{Resolvers: resolver}))

	// 6. Wrap server handler with Auth Context Middleware
	authHandler := auth.Middleware(jwtSecret)(server)

	// Setup port
	port := os.Getenv("BIDDING_PORT")
	if port == "" {
		port = "4003"
	}

	// 7. Handlers mapping
	http.Handle("/", playground.Handler("Bidding", "/query"))
	http.Handle("/query", authHandler)
	http.HandleFunc("/health", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		_, _ = w.Write([]byte(`{"status":"ok","service":"bidding"}`))
	})

	log.Printf("Bidding service listening on :%s", port)
	log.Fatal(http.ListenAndServe(":"+port, nil))
}
