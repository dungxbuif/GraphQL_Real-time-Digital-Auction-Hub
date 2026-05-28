# Design

## Domain Model

`Bid` is owned by Bidding and has `id`, `auction`, `bidder`, `amount`, `accepted`, and `createdAt`. `Auction` and `User` are referenced through federated entity keys. A bid is accepted only when it meets the latest current price plus minimum increment inside the transaction.

## Application Flow

`placeBid` validates JWT claims, bidder role, auction open state, bid increment, and idempotency key. It opens a Postgres transaction, locks the auction's bid state, inserts an accepted bid, updates auction current price/current winner/bid count atomically, commits, then publishes a Redis `bidPlaced` event.

`auctionBidHistory` returns Relay-style connection data using `(createdAt, id)` cursors. `bidPlaced(auctionId)` streams Redis-backed events.

## Interface Contract

GraphQL operations:

- `placeBid(input: { auctionId, amount, idempotencyKey })`
- `auctionBidHistory(auctionId, first, after)`
- `bidPlaced(auctionId)`

Typed errors:

- `AUCTION_NOT_OPEN`
- `BID_TOO_LOW`
- `DUPLICATE_IDEMPOTENCY_KEY`
- `UNAUTHENTICATED`
- `FORBIDDEN`
- `RATE_LIMITED`

## Data Model

Tables:

- `bidding.bids`
- `bidding.idempotency_keys`

Indexes:

- bid history index on `(auction_id, created_at desc, id desc)`
- unique idempotency key index

Catalog table fields updated transactionally:

- `current_price`
- `current_winner_id`
- `bid_count`

## UI / Platform Impact

No UI. Demo scripts exercise mutation and subscription behavior.

## Observability

Logs must include request id, user id, auction id, action, bid amount, outcome code, duration, and status. Redis publish failures after commit should be logged as operational errors.

## Alternatives Considered

1. Redis as source of truth: rejected because auction correctness must live in Postgres transactions.
2. In-memory Pub/Sub: rejected because it fails when scaling service instances.
3. Node bidding service: rejected because Phase 1 intentionally uses Go for the concurrency-critical service.
