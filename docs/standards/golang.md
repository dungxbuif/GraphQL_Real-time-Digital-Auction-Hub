# Go Coding Standards

Use these standards for `bidding-service`.

## Service Boundary

- Bidding owns bid acceptance, bid history, idempotency, and bid events.
- Postgres is the source of truth for accepted bids and current auction bid state.
- Redis is for Pub/Sub and support concerns only; it must not decide winners.
- Do not import NestJS service code or share database repository code with Node services.

## Package Shape

Prefer this structure:

```text
cmd/server/
  main.go
graph/
  schema.graphqls
  resolver.go
  model/
internal/
  auth/
  bidding/
  db/
  graphql/
  redis/
```

Use `internal/` for service internals. Keep generated GraphQL code separate from domain logic.

## Clean Go

- Keep functions small and named by behavior.
- Accept `context.Context` as the first argument for I/O and request-scoped operations.
- Return errors; do not panic for expected failures.
- Define small interfaces at the consumer side when they improve testability.
- Keep domain validation deterministic and unit-testable without Postgres or Redis.
- Prefer explicit structs over `map[string]any`.

## GraphQL

- gqlgen resolver methods should adapt GraphQL inputs to application calls.
- Resolver methods must not contain transaction scripts directly.
- Federation references must stay thin: `Auction` and `User` are references by id, not local copies.
- Cursor pagination must use `(createdAt, id)` and must not use offset for bid history.

## Transactions And Concurrency

- `placeBid` must validate inside the transaction after locking the relevant auction bid state.
- Accept only `amount >= currentPrice + minBidIncrement`.
- Insert the bid and update current price/current winner/bid count atomically.
- Publish Redis events only after commit succeeds.
- Duplicate idempotency keys must not create duplicate bids.
- Concurrent bid tests or scripts must prove stale bids are rejected.

## Errors

Use stable error codes for expected business failures:

- `AUCTION_NOT_OPEN`
- `BID_TOO_LOW`
- `DUPLICATE_IDEMPOTENCY_KEY`
- `UNAUTHENTICATED`
- `FORBIDDEN`
- `RATE_LIMITED`

Unexpected infrastructure failures should return a safe generic GraphQL error and log the detailed operational error.

## Data Access

- Use `pgx` for Postgres.
- Database tables and column names must strictly use `snake_case`.
- Keep migrations explicit and idempotent.
- Use parameterized SQL only.
- Keep row scanning near repositories, not resolvers.
- Use indexes that match bid history pagination and idempotency lookup.

## Redis

- Use Redis Pub/Sub for accepted bid events.
- Event payloads must include `auctionId`, `bidId`, `bidderId`, `amount`, and `createdAt`.
- Subscription code should handle context cancellation and close channels cleanly.

## Logging

Emit structured logs with:

- `timestamp`
- `level`
- `request_id`
- `user_id`
- `auction_id`
- `action`
- `duration_ms`
- `status`
- `message`

Do not log JWTs or raw authorization headers.

## Tests

- Unit test bid validation and cursor encoding/decoding.
- Integration test transaction behavior against Postgres.
- Test idempotency semantics.
- Test Redis publish path or cover it through the subscription demo.
- Run `go test ./...` before marking any Bidding story complete.
