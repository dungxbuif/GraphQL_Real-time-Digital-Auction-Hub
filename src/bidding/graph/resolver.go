package graph

import (
	"context"
	"log"
	"strings"
	"time"

	"github.com/bxcodec/go-clean-arch/bidding-service/graph/generated"
	"github.com/bxcodec/go-clean-arch/bidding-service/graph/model"
	"github.com/bxcodec/go-clean-arch/bidding-service/internal/auth"
	"github.com/bxcodec/go-clean-arch/bidding-service/internal/bidding"
	"github.com/bxcodec/go-clean-arch/bidding-service/internal/graphql"
	"github.com/bxcodec/go-clean-arch/bidding-service/internal/redis"
	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

type Resolver struct {
	DB        *pgxpool.Pool
	PubSub    *redis.PubSub
	JWTSecret string
}

// FindAuctionByID is the resolver for the findAuctionByID field.
func (r *entityResolver) FindAuctionByID(ctx context.Context, id string) (*model.Auction, error) {
	return &model.Auction{ID: id}, nil
}

// FindBidByID is the resolver for the findBidByID field.
func (r *entityResolver) FindBidByID(ctx context.Context, id string) (*model.Bid, error) {
	var bid model.Bid
	var auctionId, bidderId string
	var createdAt time.Time
	err := r.DB.QueryRow(ctx, "SELECT id, auction_id, bidder_id, amount, accepted, created_at FROM bidding.bids WHERE id = $1", id).
		Scan(&bid.ID, &auctionId, &bidderId, &bid.Amount, &bid.Accepted, &createdAt)
	if err != nil {
		return nil, err
	}
	bid.Auction = &model.Auction{ID: auctionId}
	bid.Bidder = &model.User{ID: bidderId}
	bid.CreatedAt = createdAt.Format(time.RFC3339)
	return &bid, nil
}

// FindUserByID is the resolver for the findUserByID field.
func (r *entityResolver) FindUserByID(ctx context.Context, id string) (*model.User, error) {
	return &model.User{ID: id}, nil
}

// PlaceBid is the resolver for the placeBid field.
func (r *mutationResolver) PlaceBid(ctx context.Context, input model.PlaceBidInput) (*model.PlaceBidPayload, error) {
	claims, ok := auth.ClaimsFromContext(ctx)
	if !ok {
		code := model.BidErrorCodeUnauthenticated
		return &model.PlaceBidPayload{Code: &code}, nil
	}

	if !auth.HasRole(claims, "BIDDER") {
		code := model.BidErrorCodeForbidden
		return &model.PlaceBidPayload{Code: &code}, nil
	}

	// 1. Idempotency Key check: has this idempotencyKey been processed?
	var existingBid model.Bid
	var existingAuctionID, existingBidderID string
	var existingCreatedAt time.Time
	err := r.DB.QueryRow(ctx, "SELECT id, auction_id, bidder_id, amount, accepted, created_at FROM bidding.bids WHERE idempotency_key = $1", input.IdempotencyKey).
		Scan(&existingBid.ID, &existingAuctionID, &existingBidderID, &existingBid.Amount, &existingBid.Accepted, &existingCreatedAt)
	if err == nil {
		// Idempotent hit: return the already created bid!
		existingBid.Auction = &model.Auction{ID: existingAuctionID}
		existingBid.Bidder = &model.User{ID: existingBidderID}
		existingBid.CreatedAt = existingCreatedAt.Format(time.RFC3339)

		// Fetch auction details to return currentPrice
		var currentPrice float64
		_ = r.DB.QueryRow(ctx, "SELECT current_price FROM catalog.auctions WHERE id = $1", existingAuctionID).Scan(&currentPrice)

		return &model.PlaceBidPayload{
			Bid:            &existingBid,
			CurrentPrice:   currentPrice,
			MinimumNextBid: currentPrice,
		}, nil
	}

	// 2. Start pgx transaction
	tx, err := r.DB.Begin(ctx)
	if err != nil {
		return nil, err
	}
	defer tx.Rollback(ctx)

	// 3. Lock catalog auction row for write (Prevent race conditions)
	var status string
	var currentPrice, minIncrement float64
	var sellerID string
	err = tx.QueryRow(ctx, "SELECT status, current_price, min_bid_increment, seller_id FROM catalog.auctions WHERE id = $1 FOR UPDATE", input.AuctionID).
		Scan(&status, &currentPrice, &minIncrement, &sellerID)
	if err != nil {
		code := model.BidErrorCodeAuctionNotOpen
		return &model.PlaceBidPayload{Code: &code}, nil
	}

	// 4. Validate auction open status
	if strings.ToUpper(status) != "OPEN" {
		code := model.BidErrorCodeAuctionNotOpen
		return &model.PlaceBidPayload{Code: &code, CurrentPrice: currentPrice, MinimumNextBid: currentPrice + minIncrement}, nil
	}

	// 5. Validate amount >= currentPrice + minIncrement
	validation := bidding.ValidateBid(currentPrice, minIncrement, input.Amount)
	if validation.Code != "" {
		code := model.BidErrorCodeBidTooLow
		return &model.PlaceBidPayload{
			Code:           &code,
			CurrentPrice:   validation.CurrentPrice,
			MinimumNextBid: validation.MinimumNextBid,
		}, nil
	}

	// 6. Insert new bid into bidding.bids
	bidID := uuid.NewString()
	now := time.Now()
	_, err = tx.Exec(ctx, `
		INSERT INTO bidding.bids (id, auction_id, bidder_id, amount, accepted, idempotency_key, created_at)
		VALUES ($1, $2, $3, $4, $5, $6, $7)
	`, bidID, input.AuctionID, claims.UserID, input.Amount, true, input.IdempotencyKey, now)
	if err != nil {
		if strings.Contains(err.Error(), "unique constraint") || strings.Contains(err.Error(), "duplicate key") {
			code := model.BidErrorCodeDuplicateIdempotencyKey
			return &model.PlaceBidPayload{Code: &code}, nil
		}
		return nil, err
	}

	// 7. Update catalog.auctions table atomically
	_, err = tx.Exec(ctx, `
		UPDATE catalog.auctions
		SET current_price = $1, current_winner_id = $2, bid_count = bid_count + 1
		WHERE id = $3
	`, input.Amount, claims.UserID, input.AuctionID)
	if err != nil {
		return nil, err
	}

	// 8. Commit pgx transaction
	if err := tx.Commit(ctx); err != nil {
		return nil, err
	}

	// 9. Construct and publish Redis event asynchronously
	bidPayload := &model.Bid{
		ID:        bidID,
		Auction:   &model.Auction{ID: input.AuctionID},
		Bidder:    &model.User{ID: claims.UserID},
		Amount:    input.Amount,
		Accepted:  true,
		CreatedAt: now.Format(time.RFC3339),
	}

	event := redis.BidPlacedEvent{
		AuctionID: input.AuctionID,
		BidID:     bidID,
		BidderID:  claims.UserID,
		Amount:    input.Amount,
		CreatedAt: now.Format(time.RFC3339),
	}

	go func() {
		pubContext, pubCancel := context.WithTimeout(context.Background(), 5*time.Second)
		defer pubCancel()
		if pubErr := r.PubSub.PublishBidPlaced(pubContext, event); pubErr != nil {
			log.Printf("Structured Log: Redis publish failed: %v", pubErr)
		}
	}()

	// Structured logging for audit trails
	log.Printf("Structured Log: user_id=%s, auction_id=%s, action=placeBid, amount=%.2f, status=completed", claims.UserID, input.AuctionID, input.Amount)

	return &model.PlaceBidPayload{
		Bid:            bidPayload,
		CurrentPrice:   input.Amount,
		MinimumNextBid: input.Amount + minIncrement,
	}, nil
}

// AuctionBidHistory is the resolver for the auctionBidHistory field.
func (r *queryResolver) AuctionBidHistory(ctx context.Context, auctionID string, first int, after *string) (*model.BidConnection, error) {
	limit := first + 1
	type rRow struct {
		ID        string
		BidderID  string
		Amount    float64
		Accepted  bool
		CreatedAt time.Time
	}
	var rows []rRow

	var dbRows pgx.Rows
	var err error

	if after != nil && *after != "" {
		createdAtStr, lastID, decodeErr := graphql.DecodeCursor(*after)
		if decodeErr != nil {
			return nil, decodeErr
		}
		createdAt, parseErr := time.Parse(time.RFC3339, createdAtStr)
		if parseErr != nil {
			createdAt, parseErr = time.Parse("2006-01-02 15:04:05.999999-07:00", createdAtStr)
			if parseErr != nil {
				createdAt, parseErr = time.Parse("2006-01-02 15:04:05.999999", createdAtStr)
				if parseErr != nil {
					return nil, parseErr
				}
			}
		}

		dbRows, err = r.DB.Query(ctx, `
			SELECT id, bidder_id, amount, accepted, created_at FROM bidding.bids
			WHERE auction_id = $1 AND (created_at < $2 OR (created_at = $2 AND id < $3))
			ORDER BY created_at DESC, id DESC
			LIMIT $4
		`, auctionID, createdAt, lastID, limit)
	} else {
		dbRows, err = r.DB.Query(ctx, `
			SELECT id, bidder_id, amount, accepted, created_at FROM bidding.bids
			WHERE auction_id = $1
			ORDER BY created_at DESC, id DESC
			LIMIT $2
		`, auctionID, limit)
	}

	if err != nil {
		return nil, err
	}
	defer dbRows.Close()

	for dbRows.Next() {
		var row rRow
		if scanErr := dbRows.Scan(&row.ID, &row.BidderID, &row.Amount, &row.Accepted, &row.CreatedAt); scanErr == nil {
			rows = append(rows, row)
		}
	}

	hasNextPage := len(rows) > first
	nodes := rows
	if hasNextPage {
		nodes = rows[:first]
	}

	edges := make([]*model.BidEdge, len(nodes))
	for i, n := range nodes {
		createdAtStr := n.CreatedAt.Format(time.RFC3339)
		cursor := graphql.EncodeCursor(createdAtStr, n.ID)
		edges[i] = &model.BidEdge{
			Cursor: cursor,
			Node: &model.Bid{
				ID:        n.ID,
				Auction:   &model.Auction{ID: auctionID},
				Bidder:    &model.User{ID: n.BidderID},
				Amount:    n.Amount,
				Accepted:  n.Accepted,
				CreatedAt: createdAtStr,
			},
		}
	}

	var endCursor *string
	if len(edges) > 0 {
		endCursor = &edges[len(edges)-1].Cursor
	}

	return &model.BidConnection{
		Edges: edges,
		PageInfo: &model.PageInfo{
			HasNextPage: hasNextPage,
			EndCursor:   endCursor,
		},
	}, nil
}

// BidPlaced is the resolver for the bidPlaced field.
func (r *subscriptionResolver) BidPlaced(ctx context.Context, auctionID string) (<-chan *model.BidPlacedEvent, error) {
	redisCh, err := r.PubSub.SubscribeBidPlaced(ctx, auctionID)
	if err != nil {
		return nil, err
	}

	ch := make(chan *model.BidPlacedEvent)
	go func() {
		defer close(ch)
		for {
			select {
			case <-ctx.Done():
				return
			case event, ok := <-redisCh:
				if !ok {
					return
				}
				graphqlEvent := &model.BidPlacedEvent{
					AuctionID: event.AuctionID,
					BidID:     event.BidID,
					BidderID:  event.BidderID,
					Amount:    event.Amount,
					CreatedAt: event.CreatedAt,
				}
				select {
				case ch <- graphqlEvent:
				case <-ctx.Done():
					return
				}
			}
		}
	}()

	return ch, nil
}

// Entity returns generated.EntityResolver implementation.
func (r *Resolver) Entity() generated.EntityResolver { return &entityResolver{r} }

// Mutation returns generated.MutationResolver implementation.
func (r *Resolver) Mutation() generated.MutationResolver { return &mutationResolver{r} }

// Query returns generated.QueryResolver implementation.
func (r *Resolver) Query() generated.QueryResolver { return &queryResolver{r} }

// Subscription returns generated.SubscriptionResolver implementation.
func (r *Resolver) Subscription() generated.SubscriptionResolver { return &subscriptionResolver{r} }

type entityResolver struct{ *Resolver }
type mutationResolver struct{ *Resolver }
type queryResolver struct{ *Resolver }
type subscriptionResolver struct{ *Resolver }
