# Architecture

Real-time Digital Auction Hub is a backend-first GraphQL learning lab. The selected architecture is a production-shaped, local-first federated graph with polyglot subgraphs.

## System Shape

```text
GraphQL client / scripts / future UI
  -> Apollo Router
      -> Identity Service (NestJS)
      -> Catalog Service (NestJS)
      -> Bidding Service (Go + gqlgen)
          -> Postgres
          -> Redis
```

## Product Surfaces

Phase 1 exposes:

- Federated GraphQL API through Apollo Router.
- Subgraph GraphQL endpoints for local development.
- Demo scripts for seed data, concurrent bidding, and subscription listening.
- Health endpoints per service.
- Product docs and story packets as the learning/validation surface.

Phase 1 does not include a polished browser UI.

## Runtime Stack

| Area | Stack |
| --- | --- |
| Supergraph | Apollo Router |
| Identity | NestJS, Apollo Federation, PostgreSQL |
| Catalog | NestJS, Apollo Federation, DataLoader, PostgreSQL |
| Bidding | Go, gqlgen, pgx, Redis, PostgreSQL |
| Infrastructure | Docker Compose, Postgres 16, Redis 7 |
| Validation | Jest, Go test, Node test, demo scripts |

## Core Domains

### Identity

Owns users, registration, login, JWT issuance, role claims, email privacy, and federated `User`.

### Catalog

Owns auction items, auction lifecycle metadata, auction discovery, seller references, and DataLoader proof for N+1-sensitive relationships.

### Bidding

Owns bid placement, bid validation, bid history, idempotency, transaction-safe current winner updates, and Redis-backed bid subscriptions.

### Supergraph

Owns graph composition and public routing. Apollo Router must not become a business logic layer.

## Data Ownership

Use one local Postgres instance with service-owned schemas:

- `identity.*`
- `catalog.*`
- `bidding.*`

The shared database is a learning/runtime simplification, not permission to blur service ownership. A service may reference another service's entity id, but it must not own another service's domain behavior.

Postgres is the source of truth for accepted business state. Redis is used for Pub/Sub, cache support, rate-limit support, and idempotency support. Redis must not decide auction winners.

## Dependency Rule

Inside each service, keep the dependency direction:

```text
domain
  <- application
      <- infrastructure
          <- interface
```

Rules:

- Domain code does not depend on GraphQL, NestJS, gqlgen, Postgres clients, Redis clients, or environment variables.
- Application services orchestrate domain rules and repository interfaces.
- Infrastructure implements repositories, logging, Redis, and database access.
- Interface code adapts GraphQL/HTTP inputs to application calls.
- Resolvers must not become transaction scripts or business rule containers.

## Boundary Rules

Parse unknown data at boundaries before it enters inner code:

- GraphQL input objects.
- JWT claims.
- Environment variables.
- Database rows.
- Redis event payloads.
- Cursor strings.
- Headers and request metadata.

Boundary parsing should produce typed values such as `UserId`, `AuctionId`, `BidId`, `Role`, cursor payloads, or validated command objects.

## Command And Query Boundary

Commands mutate state and own side effects:

- `register`
- `login`
- `createAuction`
- `placeBid`

Queries read and shape state:

- `me`
- `auctionsList`
- `auction`
- `auctionBidHistory`

Subscriptions broadcast accepted state changes:

- `bidPlaced`

Subscriptions are update signals. Clients must be able to refetch canonical state after reconnects or missed messages.

## Bidding Correctness

`placeBid` must:

1. Verify JWT claims and bidder role.
2. Validate auction status and time window.
3. Check idempotency key.
4. Open a Postgres transaction.
5. Lock the auction bid state.
6. Re-read current price inside the lock.
7. Accept only `amount >= currentPrice + minBidIncrement`.
8. Insert accepted bid and update current price/current winner/bid count atomically.
9. Commit.
10. Publish Redis bid event after commit.

## Observability Contract

Every service should emit one canonical structured log per request/operation with:

- timestamp
- level
- request_id
- user_id when known
- action
- duration_ms
- status
- message

Bidding logs should also include `auction_id` and bid outcome code when available.

Do not log passwords, password hashes, JWTs, raw authorization headers, or sensitive email values beyond explicit debug-free business fields.

## Standards

Implementation must follow:

- `docs/standards/nestjs.md`
- `docs/standards/golang.md`

These standards are part of the architecture contract for Phase 1.
