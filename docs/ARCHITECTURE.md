# Architecture

Real-time Digital Auction Hub is a highly optimized full-stack GraphQL learning lab. The selected architecture is a production-shaped, local-first federated graph with polyglot subgraphs and a premium glassmorphic React Vite dashboard.

## System Shape

```text
React Frontend / GraphQL Client (Port 5173 / Port 4000)
        │
        ▼ (Single Endpoint: http://localhost:4000/)
┌────────────────────────────────┐
│      Apollo Router (Gateway)   │
└────────────────┬───────────────┘
                 │ (Constructs Query Plan & Merges Data)
        ┌────────┼──────────────────────┐
        ▼        ▼                      ▼
┌──────────────┐┌──────────────┐┌──────────────┐
│   Identity   ││   Catalog    ││   Bidding    │  <── Subgraphs
│   Subgraph   ││   Subgraph   ││   Subgraph   │
│   (NestJS)   ││   (NestJS)   ││ (Go/gqlgen)  │
└───────┬──────┘└──────┬───────┘└──────┬───────┘
        └────────┐     │     ┌─────────┘
                 ▼     ▼     ▼
              ┌─────────────────┐
              │ Postgres Schema │
              │  - identity.*   │
              │  - catalog.*    │
              │  - bidding.*    │
              └────────┬────────┘
                       ▼
              ┌─────────────────┐
              │  Redis Pub/Sub  │
              └─────────────────┘
```

### Understanding Federated Subgraphs

In a monolithic architecture, a single service handles all database queries and structures the entire response. In a **Federated GraphQL Architecture**, each microservice acts as an independent **subgraph** owning its specific domain entities and database tables.

When a client sends a single nested query, the **Apollo Router (Gateway)** acts as the orchestrator. It executes a **Query Plan**, fetching data from each subgraph and stitching it together.

#### How Multi-Service Resolution Works (Mermaid Sequence Diagram)
If a client queries a list of auctions from the Catalog service and requests the seller's `displayName` (owned by Identity) and current bid history (owned by Bidding):

```mermaid
sequenceDiagram
    autonumber
    actor Client as GraphQL Client
    participant Router as Apollo Router (Gateway)
    participant Catalog as Catalog Subgraph (NestJS)
    participant Identity as Identity Subgraph (NestJS)
    participant Bidding as Bidding Subgraph (Go)

    Client->>Router: Query: auctionsList { item { title } seller { displayName } auctionBidHistory { amount } }
    
    Note over Router: 1. Construct Query Plan: Catalog owns auctionsList
    Router->>Catalog: Fetch auctions list & seller IDs (seller { id })
    Catalog-->>Router: Return auctions & federated references: { id: "auc-123", seller: { __typename: "User", id: "usr-999" } }

    Note over Router: 2. Identity owns User entity. Resolve "User" by id
    Router->>Identity: Query _entities(User: ["usr-999"]) { displayName }
    Identity-->>Router: Return user fields: { displayName: "Alice" }

    Note over Router: 3. Bidding owns bid history. Resolve "Auction" by id
    Router->>Bidding: Query _entities(Auction: ["auc-123"]) { auctionBidHistory }
    Bidding-->>Router: Return bid history: { edges: [...] }

    Note over Router: 4. Stitch data into a single nested JSON payload
    Router-->>Client: Complete stitched response
```

#### Key Rules of Subgraph Design:
1. **Boundary Fields**: A service only exposes fields it actually owns. For example, the Catalog service does not know a seller's `displayName` or email; it only stores the `seller_id` as a reference.
2. **`@key` Directive**: By adding `@key(fields: "id")` to a GraphQL type, a service allows other services to reference and extend that type.
3. **Thin Entity References**: In the Bidding and Catalog schemas, foreign entities (like `User`) are represented with only their key fields (`id`). This keeps domain boundaries absolute and clean.


## Product Surfaces

We expose:

- **Premium Frontend Dashboard** running at `http://localhost:5173/` utilizing Apollo Client, a mono-spaced milliseconds clock, and a live-updating concurrent bidding simulator.
- **Federated GraphQL API** through Apollo Router gateway on `http://localhost:4000/`.
- **Automated Playwright E2E Suite** under `web/playwright-verify.mjs` verifying full user journeys and capturing verified screenshots.
- **Subgraph GraphQL endpoints** for isolated local development (Ports 4001, 4002, 4003).
- **Demo scripts** for seed data, concurrent bidding, and subscription listening.
- **Health endpoints** per service.
- **Product docs and story packets** as the learning/validation surface.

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
