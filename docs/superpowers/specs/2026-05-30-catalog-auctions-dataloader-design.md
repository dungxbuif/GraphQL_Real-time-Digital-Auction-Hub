# Design Spec: US-003 Catalog Auctions & DataLoader

## Status
- **Date:** 2026-05-30
- **Status:** Draft (Relay Connection Approved)

## Context
Implementation of the Catalog service to manage auction items and metadata. Key requirements include efficient discovery via Relay-style pagination and proof of DataLoader efficiency for relationship resolution.

## Architecture

### Framework & Libraries
- **Platform:** NestJS (Application `catalog` in monorepo)
- **GraphQL:** `@nestjs/graphql`, `dataloader`, `graphql-relay`
- **Database:** PostgreSQL with TypeORM
- **Rules:** Follow `GEMINI.md` (Split Entity/Model, Absolute Aliases, Modules directory).

### Subgraph Schema (Code-First)
- **Types:**
    - `Auction`: Federated entity `@key(fields: "id")`.
        - `id: ID!`
        - `item: AuctionItem!` (Resolved via DataLoader)
        - `seller: User!` (Federated reference)
        - `status: AuctionStatus!`
        - `createdAt: String!`
    - `AuctionItem`: Federated entity `@key(fields: "id")`.
        - `id: ID!`
        - `title: String!`
        - `description: String!`
        - `startingPrice: Float!`
    - `AuctionConnection`: Relay-style connection.
        - `edges: [AuctionEdge!]!`
        - `pageInfo: PageInfo!`
- **Enums:**
    - `AuctionStatus`: `OPEN`, `CLOSED`, `CANCELLED`
- **Queries:**
    - `auctionsList(first: Int, after: String): AuctionConnection!`

### Data Model (`catalog`)
#### `catalog.auctions`
- `id`: UUID (PK)
- `status`: TEXT (Default: `OPEN`)
- `seller_id`: UUID (Reference to User)
- `created_at`: TIMESTAMPTZ (Default: `now()`)

#### `catalog.auction_items`
- `id`: UUID (PK)
- `auction_id`: UUID (FK, Unique)
- `title`: TEXT
- `description`: TEXT
- `starting_price`: DECIMAL

### Pagination & DataLoader
1.  **Cursor:** Stable `(createdAt, id)` base64 encoded cursor.
2.  **AuctionItemLoader:** A scoped DataLoader that batches `auctionId`s to fetch `AuctionItemEntity` records in a single query:
    `SELECT * FROM catalog.auction_items WHERE auction_id IN (...)`
3.  **Proof of Efficiency:** Logging to confirm that querying 10 auctions results in only 1 SQL call for their items.

## Verification Strategy

### Unit Tests
- `CursorService`: Round-trip encoding/decoding tests.
- `AuctionItemLoader`: Batching logic verification with mocked repository.

### E2E / Integration Tests
- `auctionsList` with cursor round-trip.
- Verify `AuctionItem` resolution via DataLoader.
- Federated `User` reference output (sellerId).

## Success Criteria
1. Catalog service runs as a federated subgraph.
2. `auctionsList` supports stable Relay-style pagination.
3. DataLoader proof: 1 SQL call for items regardless of list size.
4. Schema and DB compatible with future Bidding updates.
