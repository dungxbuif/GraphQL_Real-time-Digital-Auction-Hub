# Real-time Digital Auction Hub Design

Date: 2026-05-28

## Purpose

Build a senior-level GraphQL learning project that proves production-shaped backend skills through a small, end-to-end auction system. The project is not a generic CRUD marketplace. It is a learning lab for Apollo Federation, polyglot subgraphs, realtime subscriptions, DataLoader, authentication, authorization, concurrency, pagination, query safety, and operational proof.

Phase 1 prioritizes a backend/API vertical slice. A browser UI is intentionally out of scope, but GraphQL operations and contracts must be stable enough for a future React/Apollo Client UI.

## Approved Approach

Use a production-shaped MVP in a monorepo:

- Apollo Router as the supergraph entrypoint.
- `identity-service` built with NestJS and Apollo Federation.
- `catalog-service` built with NestJS and Apollo Federation.
- `bidding-service` built with Go and gqlgen Federation.
- One shared Postgres instance, with service-owned schemas/tables.
- Redis for Pub/Sub, caching support, rate-limit support, and idempotency support.
- Docker Compose for local infrastructure and service orchestration.

This approach is intentionally polyglot. It teaches federation across real runtime boundaries rather than only across TypeScript modules.

## Phase 1 Scope

Phase 1 must deliver a small but complete API slice:

- Register and login demo users.
- Issue and validate JWTs.
- Query the current user.
- Seed demo users and auctions.
- Query auctions through the supergraph.
- Create auctions with role-based authorization.
- Place bids through a federated mutation.
- Reject invalid, stale, unauthorized, or duplicate bids with typed errors.
- Subscribe to accepted bid events through Redis-backed realtime delivery.
- Query bid history with cursor pagination.
- Run scripts that demonstrate concurrent bid correctness and subscription behavior.
- Provide learning docs that explain the GraphQL concepts being exercised.

Out of scope for Phase 1:

- A polished browser application.
- Separate physical databases per service.
- Full CI/CD.
- Full monitoring dashboards.
- Payments, settlement, disputes, KYC, NFT minting, or marketplace search.

APQ and whole-query caching are stretch goals. They may be added only after the core slice, tests, and learning proof are stable.

## Architecture

```text
GraphQL client
  -> Apollo Router
      -> Identity Service (NestJS)
      -> Catalog Service (NestJS)
      -> Bidding Service (Go + gqlgen)
          -> Postgres
          -> Redis
```

The Apollo Router owns the public graph entrypoint and composes the subgraphs. Services own business behavior and expose federated schemas. Postgres is the source of truth for accepted business state. Redis is never the source of truth for auction winners; it is used for Pub/Sub, cache/rate-limit support, and idempotency support.

## Services

### Identity Service

Runtime: NestJS.

Responsibilities:

- Register users.
- Login users.
- Issue JWTs.
- Expose `me`.
- Own federated `User`.
- Enforce role and sensitive-field policy for identity-owned fields.

Roles:

- `BIDDER`
- `SELLER`
- `ADMIN`

`User.email` must not be freely exposed to every caller. The field is either restricted to the current user/admin or masked according to an explicit field policy.

### Catalog Service

Runtime: NestJS.

Responsibilities:

- Own auction items.
- Own auction lifecycle metadata.
- Expose auction discovery.
- Expose auction detail.
- Create auctions for authorized sellers/admins.
- Use DataLoader for federated entity references and relationship loading.

Catalog owns the canonical `Auction` entity shape, including schedule, status, starting price, minimum bid increment, seller, and item.

### Bidding Service

Runtime: Go with gqlgen.

Responsibilities:

- Own bids.
- Own bid history.
- Process `placeBid`.
- Enforce bidding correctness in transaction.
- Support idempotent bid submission.
- Publish accepted bid events to Redis.
- Expose Redis-backed subscription stream.
- Expose bid history with Relay-style cursor pagination.

Bidding is implemented in Go because this service is the concurrency and correctness center of the system.

## GraphQL Domain

Core types:

- `User`: `id`, `email`, `displayName`, `roles`, `createdAt`.
- `AuctionItem`: `id`, `title`, `description`, `seller`, `mediaUrl`, `createdAt`.
- `Auction`: `id`, `item`, `seller`, `status`, `startsAt`, `endsAt`, `startingPrice`, `minBidIncrement`, `currentPrice`, `currentWinner`, `bidCount`.
- `Bid`: `id`, `auction`, `bidder`, `amount`, `createdAt`, `accepted`.

Core operations:

- `register(input)`
- `login(input)`
- `me`
- `auctions(first, after, status)`
- `auction(id)`
- `createAuction(input)`
- `placeBid(input: { auctionId, amount, idempotencyKey })`
- `auctionBidHistory(auctionId, first, after)`
- `bidPlaced(auctionId)` subscription

Federation ownership:

- Identity owns `User @key(fields: "id")`.
- Catalog owns `Auction @key(fields: "id")` and `AuctionItem @key(fields: "id")`.
- Bidding owns `Bid @key(fields: "id")`.
- Catalog references `User` for seller/current winner.
- Bidding references `User` for bidder and `Auction` for bid context.

## Pagination

Use Relay-style cursor pagination for `auctions` and `auctionBidHistory`:

- `edges`
- `node`
- `cursor`
- `pageInfo`

Bid history cursors are based on `(createdAt, id)` to remain stable while new bids are inserted. Offset pagination is not used for bid history.

## Bidding Correctness Flow

`placeBid` follows this lifecycle:

1. Client sends `auctionId`, `amount`, `idempotencyKey`, and JWT.
2. Router forwards the request and auth context to Bidding.
3. Bidding validates role, auction status, auction time window, minimum increment, and idempotency key.
4. Bidding opens a Postgres transaction.
5. The transaction locks the auction's bid state.
6. The service reads current price and current winner inside the lock.
7. The service accepts only bids where `amount >= currentPrice + minBidIncrement`.
8. The service inserts the accepted bid and updates current price/current winner atomically.
9. After commit, the service publishes `auction:{id}:bidPlaced` to Redis.
10. Subscription listeners receive the event and can refetch canonical state if needed.

The subscription event is an update signal, not the winner source of truth.

Typed bid errors:

- `AUCTION_NOT_OPEN`
- `BID_TOO_LOW`, including `currentPrice` and `minimumNextBid`
- `DUPLICATE_IDEMPOTENCY_KEY`
- `UNAUTHENTICATED`
- `FORBIDDEN`
- `RATE_LIMITED`

For duplicate idempotency keys, if the original request succeeded, the repeated request returns the original successful result rather than creating a second bid.

## Security

Security requirements:

- JWT-based dev authentication is included in Phase 1.
- GraphQL context includes verified user id and roles.
- Seller/admin role is required to create auctions.
- Bidder role is required to place bids.
- Admin-only operations must be explicitly marked and tested.
- Query depth and/or complexity protection is enforced at the graph entrypoint.
- Sensitive fields such as email are restricted or masked.
- Auth failures use typed GraphQL errors instead of ambiguous generic failures.

Custom directives or framework guards may be used. The final implementation should choose the option that fits each runtime cleanly while keeping policy behavior consistent.

## Performance

Performance requirements:

- DataLoader is used for relationship and entity resolution paths that would otherwise create N+1 queries.
- The project includes a documented N+1 before/after explanation or instrumentation proof.
- Common cross-subgraph queries include captured or documented query plan examples.
- Auction discovery and bid history have database indexes matching their filters and cursors.
- Redis-backed Pub/Sub is used instead of in-memory Pub/Sub.

## Observability And Operations

Local operations:

- Docker Compose starts Postgres, Redis, Router, and services.
- Seed scripts create demo users, auctions, and initial data.
- Each service exposes a health endpoint or equivalent readiness check.
- Services emit structured JSON logs.

Canonical log fields:

- timestamp
- level
- request id
- user id when known
- action
- duration ms
- status/result
- message

## Testing And Proof

The project must include a proof ladder:

- Unit tests for domain validation, auth policy, cursor encoding/decoding, and bid rules.
- Integration tests for Bidding with Postgres and Redis.
- Gateway-level tests for federated query/mutation behavior.
- DataLoader batching proof through tests or instrumentation.
- Concurrent bid simulation showing that only valid bids are accepted and stale bids are rejected.
- Subscription listener demo showing accepted bid events.
- Learning docs explaining federation, DataLoader, subscriptions, query limits, cursor pagination, JWT auth, and bid concurrency.

Phase 1 is not complete if it only compiles. It must provide runnable evidence for the senior GraphQL concepts it claims to teach.

## Open Decisions For Implementation Planning

These choices remain for the implementation plan:

- Whether Apollo Router is configured from static supergraph SDL or composed through a local composition script.
- Whether service-owned Postgres boundaries use separate schemas or prefixed tables.
- Whether query complexity is enforced in Router, subgraphs, or both.
- Whether `User.email` uses strict authorization or a mask-by-default policy.
- Whether APQ/cache is included in baseline Phase 1 or deferred as stretch.

The implementation plan should resolve these before code scaffolding.
