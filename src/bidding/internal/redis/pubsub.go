package redis

import (
	"context"
	"encoding/json"

	goredis "github.com/redis/go-redis/v9"
)

type BidPlacedEvent struct {
	AuctionID string  `json:"auctionId"`
	BidID     string  `json:"bidId"`
	BidderID  string  `json:"bidderId"`
	Amount    float64 `json:"amount"`
	CreatedAt string  `json:"createdAt"`
}

type PubSub struct {
	Client *goredis.Client
}

func NewPubSub(redisURL string) (*PubSub, error) {
	options, err := goredis.ParseURL(redisURL)
	if err != nil {
		return nil, err
	}
	return &PubSub{Client: goredis.NewClient(options)}, nil
}

func (p *PubSub) PublishBidPlaced(ctx context.Context, event BidPlacedEvent) error {
	bytes, err := json.Marshal(event)
	if err != nil {
		return err
	}
	return p.Client.Publish(ctx, "auction:"+event.AuctionID+":bidPlaced", bytes).Err()
}

func (p *PubSub) SubscribeBidPlaced(ctx context.Context, auctionID string) (<-chan *BidPlacedEvent, error) {
	pubsub := p.Client.Subscribe(ctx, "auction:"+auctionID+":bidPlaced")

	ch := make(chan *BidPlacedEvent)

	go func() {
		defer pubsub.Close()
		defer close(ch)

		redisCh := pubsub.Channel()
		for {
			select {
			case <-ctx.Done():
				return
			case msg, ok := <-redisCh:
				if !ok {
					return
				}
				var event BidPlacedEvent
				if err := json.Unmarshal([]byte(msg.Payload), &event); err == nil {
					select {
					case ch <- &event:
					case <-ctx.Done():
						return
					}
				}
			}
		}
	}()

	return ch, nil
}
