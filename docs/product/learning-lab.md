# GraphQL Learning Lab Guide

This repository serves as a backend-first GraphQL learning lab, showcasing advanced production-grade patterns. The architecture enforces domain boundaries, data efficiency, and query safety across polyglot subgraphs.

---

## 1. Apollo Federation

### The Concept
Apollo Federation allows you to split a monolithic graph into independent microservices called **subgraphs**. These subgraphs are composed by an Apollo Router into a single, unified gateway API (the **supergraph**). This allows different teams to own specific domains and schemas while presenting a seamless client experience.

```mermaid
graph TD
    Client[GraphQL Client] --> Gateway[Apollo Router / Gateway]
    Gateway -->|Resolve User| Identity[Identity Subgraph]
    Gateway -->|Resolve Auction/Item| Catalog[Catalog Subgraph]
    Gateway -->|Resolve Bidding/Realtime| Bidding[Bidding Subgraph]
```

### The Key Patterns
1. **Entity Ownership (`@key`)**:
   A service declares a type as an entity by adding the `@key` directive. In our Catalog subgraph:
   ```graphql
   type Auction @key(fields: "id") {
     id: ID!
     item: AuctionItem!
     seller: User!
   }
   ```
2. **Federated References**:
   Instead of coupling the Catalog service to the User entity (owned by Identity), Catalog represents the user as a federated reference:
   ```graphql
   type User @key(fields: "id") {
     id: ID!
   }
   ```
   At runtime, the router queries Identity to resolve user fields (e.g., `email`, `role`) and Catalog to resolve auction fields.

---

## 2. DataLoader (N+1 Optimization)

### The Concept (The N+1 Problem)
In GraphQL, nested resolvers execute independently. If a client queries `10` auctions and requests the `item` for each:
```graphql
query GetAuctions {
  auctionsList(first: 10) {
    edges {
      node {
        id
        item {
          title
        }
      }
    }
  }
}
```
A naive execution engine executes **1 query** to list the auctions, and then **10 separate queries** to fetch each item by `auction_id`. This is the **N+1 query problem** (1 root query + N child queries), which rapidly degrades database performance.

```text
Naïve execution:
[SQL] SELECT * FROM catalog.auctions LIMIT 10;
  ├── [SQL] SELECT * FROM catalog.auction_items WHERE auction_id = 'uuid-1';
  ├── [SQL] SELECT * FROM catalog.auction_items WHERE auction_id = 'uuid-2';
  ...
  └── [SQL] SELECT * FROM catalog.auction_items WHERE auction_id = 'uuid-10';
```

### The Solution: Batching & Caching
`dataloader` intercept resolver execution during a single tick of the Node.js event loop. It groups the incoming lookup keys (ids) and invokes a custom batch loading function:

```text
DataLoader optimized execution:
[SQL] SELECT * FROM catalog.auctions LIMIT 10;
  └── [SQL] SELECT * FROM catalog.auction_items WHERE auction_id IN ('uuid-1', 'uuid-2', ..., 'uuid-10');
```

> [!IMPORTANT]
> **Request Scoping in NestJS**
>
> In NestJS, providers are singletons by default. However, DataLoader **must always be request-scoped** (`scope: Scope.REQUEST`). 
> Since DataLoader caches the loaded items in memory, a singleton loader would persist cached data *across multiple user requests*, causing a critical security vulnerability and data leakage between different users.

### The Implementation in Catalog
```typescript
@Injectable({ scope: Scope.REQUEST })
export class AuctionItemLoader {
  constructor(
    @InjectRepository(AuctionItemEntity)
    private readonly itemRepository: Repository<AuctionItemEntity>,
  ) {}

  public readonly loader = new DataLoader<string, AuctionItemEntity | null>(
    async (auctionIds: readonly string[]) => {
      // 1. Batch fetch all items matching the keys in a single SQL call
      const items = await this.itemRepository.find({
        where: { auctionId: In([...auctionIds]) },
      });

      // 2. Map items back to a dictionary for O(1) lookup
      const itemMap = new Map(items.map((item) => [item.auctionId, item]));

      // 3. Return elements matching the exact order of the input keys
      return auctionIds.map((id) => itemMap.get(id) || null);
    },
  );
}
```

---

## 3. Cursor-based Pagination

### The Concept
When paginating large datasets under active writes, traditional offset pagination (`LIMIT 10 OFFSET 50`) suffers from two major issues:
1. **Consistency**: If items are added or deleted while paginating, items will either be skipped or duplicated between pages.
2. **Performance**: Large offsets force databases to scan and discard thousands of rows before reaching the requested index.

**Cursor pagination** identifies a unique position using a stable pointer (a cursor). Our cursor uses a **composite cursor** `(createdAt, id)` base64 encoded string:

```text
Cursor = Base64({ createdAt: "2026-05-30T10:00:00Z", id: "uuid-123" })
```

Using a composite cursor ensures deterministic ordering even if multiple auctions share the exact same `createdAt` timestamp.

### The Pagination Query
When querying the next page, we parse the cursor and query the database using a compound comparison:
`WHERE status = 'OPEN' AND (created_at < cursor.createdAt OR (created_at = cursor.createdAt AND id < cursor.id))`

```typescript
@Injectable()
export class CursorService {
  encode(params: CursorParams): string {
    const json = JSON.stringify({
      createdAt: params.createdAt.toISOString(),
      id: params.id,
    });
    return Buffer.from(json).toString('base64');
  }

  decode(cursor: string): CursorParams | null {
    try {
      const json = Buffer.from(cursor, 'base64').toString('utf-8');
      const data = JSON.parse(json);
      return {
        createdAt: new Date(data.createdAt),
        id: data.id,
      };
    } catch {
      return null;
    }
  }
}
```

---

## 4. Concurrency Guard (Database Row-Level Locking)

### The Concept
Under heavy load, multiple bidders can place bids on the exact same auction at the same millisecond. In a naïve implementation:
1. Bidder A reads current price: `$100`. Validates that bid `$110` is valid.
2. Bidder B reads current price: `$100`. Validates that bid `$110` is valid.
3. Bidder A writes bid `$110` and updates current price to `$110`.
4. Bidder B writes bid `$110` and updates current price to `$110`.

This results in a critical business error: two accepted bids at the same price level, and a missed bid increment validation.

```mermaid
sequenceDiagram
    actor Bidder A
    actor Bidder B
    participant DB as Postgres (catalog.auctions)

    Note over Bidder A, DB: Naive concurrency without locking:
    Bidder A->>DB: SELECT current_price (returns 100)
    Bidder B->>DB: SELECT current_price (returns 100)
    Bidder A->>DB: UPDATE current_price = 110 (success)
    Bidder B->>DB: UPDATE current_price = 110 (success - Race condition!)
```

### The Solution: Pessimistic Locking (`FOR UPDATE`)
By acquiring an exclusive write lock inside the transaction, Postgres blocks any concurrent transaction attempting to read or edit the locked row:

```sql
SELECT status, current_price, min_bid_increment FROM catalog.auctions WHERE id = $1 FOR UPDATE;
```

```mermaid
sequenceDiagram
    actor Bidder A
    actor Bidder B
    participant DB as Postgres (catalog.auctions)

    Note over Bidder A, DB: Pessimistic Locking (FOR UPDATE):
    Bidder A->>DB: SELECT ... FOR UPDATE (Acquires Row Lock)
    Bidder B->>DB: SELECT ... FOR UPDATE (Blocks / Waits...)
    Bidder A->>DB: UPDATE current_price = 110
    Bidder A->>DB: COMMIT (Releases Lock)
    DB-->>Bidder B: SELECT ... FOR UPDATE resumes (reads updated price: 110)
    Bidder B->>DB: Validate bid 110 against current price 110 -> Rejects (BID_TOO_LOW)!
```

---

## 5. Transaction-Safe Pub/Sub (Event Reliability)

### The Concept
GraphQL realtime subscriptions rely on Pub/Sub engines (e.g. Redis). A common bug is publishing the event to Redis *before* committing the database transaction:
1. Service publishes `bidPlaced` to Redis.
2. Subscribers receive the message and instantly attempt to query the gateway for the auction details.
3. The database transaction fails to commit (rollback) due to a connection break or constraint.
4. The client's screen displays a bid that never actually existed in the database, leading to state desynchronization.

### The Solution: Post-Commit Hook Pattern
We only execute side effects (like Redis publishing) **after** the Postgres transaction successfully commits. If the database transaction rolls back, no event is broadcast.

```go
// 1. Commit first
if err := tx.Commit(ctx); err != nil {
    return nil, err
}

// 2. Publish post-commit asynchronously
go func() {
    r.PubSub.PublishBidPlaced(context.Background(), event)
}()
```

---

## 6. Idempotency Support (Network Resilience)

### The Concept
In distributed systems, networks are unreliable. A client might place a bid, the server processes it successfully, but the network drops before the response gets back. The client retries. To prevent duplicate bids from being written, we enforce idempotency.

### The Solution: Idempotency Key Log
We store a unique `idempotency_key` with each bid. Before opening a heavy database transaction, we query the table:
- If a match is found: return the previously created bid record directly (transparent retry).
- If no match: execute the bid transaction.

```go
var existingBid model.Bid
err := r.DB.QueryRow(ctx, "SELECT id, amount FROM bidding.bids WHERE idempotency_key = $1", input.IdempotencyKey).Scan(...)
if err == nil {
    return &model.PlaceBidPayload{Bid: &existingBid, ...}, nil // Safe idempotent return
}
```

---

## Validation Evidence

### US-003 Catalog Auctions and DataLoader Proof

We verify both the DataLoader batching and Cursor Pagination (createdAt, id) round-trip via the Catalog service unit tests.

#### Command
```bash
bun test catalog/src/__tests__/unit
```

#### Output
```text
$ bun test catalog/src/__tests__/unit
bun test v1.3.14 (0d9b296a)

catalog/src/__tests__/unit/item.loader.spec.ts:
(pass) AuctionItemLoader > should be defined [9.65ms]
(pass) AuctionItemLoader > should batch and load auction items correctly [1.29ms]

catalog/src/__tests__/unit/cursor.service.spec.ts:
(pass) CursorService > should be defined [1.17ms]
(pass) CursorService > should encode and decode cursor correctly [0.62ms]
(pass) CursorService > should return null for invalid cursor [0.40ms]

catalog/src/__tests__/unit/auction.service.spec.ts:
(pass) AuctionService > should be defined [0.74ms]
(pass) AuctionService > findAll > should return paginated auctions without cursor [0.51ms]
(pass) AuctionService > findAll > should return paginated auctions with cursor [0.52ms]
(pass) AuctionService > findById > should find an auction by id [0.49ms]

 9 pass
 0 fail
 22 expect() calls
Ran 9 tests across 3 files. [200.00ms]
```

### US-004 Bidding Concurrency and Realtime Proof

We verify the Go domain validations, composite cursor round-tripping, and compilation checks.

#### Command
```bash
go test ./...
```

#### Output
```text
$ go test ./...
?   	github.com/bxcodec/go-clean-arch/bidding-service/cmd/server	[no test files]
?   	github.com/bxcodec/go-clean-arch/bidding-service/graph	[no test files]
?   	github.com/bxcodec/go-clean-arch/bidding-service/graph/generated	[no test files]
?   	github.com/bxcodec/go-clean-arch/bidding-service/graph/model	[no test files]
?   	github.com/bxcodec/go-clean-arch/bidding-service/internal/auth	[no test files]
ok  	github.com/bxcodec/go-clean-arch/bidding-service/internal/bidding	1.058s
?   	github.com/bxcodec/go-clean-arch/bidding-service/internal/db	[no test files]
ok  	github.com/bxcodec/go-clean-arch/bidding-service/internal/graphql	0.607s
?   	github.com/bxcodec/go-clean-arch/bidding-service/internal/redis	[no test files]

---

## 7. Supergraph Gateway & Query Safety

### The Concept
When composing microservices into a single graph, exposing the public endpoint introduces security risks. Malicious clients could send deeply nested recursive queries (e.g. `auctionsList -> item -> auction -> item -> ...`) to trigger server resource exhaustion or crash the database (DoS/ReDoS).

### The Solution
We implemented a multi-layered security and routing framework:
1. **Header Propagation**: Apollo Router Gateway is configured via `router.yaml` to forward the client's `Authorization` Bearer token to downstream subgraphs securely.
2. **GraphQL Introspection**: Enabled alongside Apollo Sandbox in dev mode for interactive learning while keeping production secure.
3. **Subgraph-Level Query Depth Limits**: We created a custom AST visitor `depthLimit(5)` that statically calculates the selection set depth of operations at NestJS subgraph boundaries. If any request exceeds a nesting depth of `5`, the subgraph rejects the query immediately at compile/validation time, returning a `400 Bad Request` and fully protecting database and network resource consumption.

### E2E & Query Safety Proof

We verify the entire composed supergraph routing (including catalog listing, authentication/login, placeBid, bidHistory) and query depth limits via the gateway test suite.

#### Command
```bash
bun run test:gateway
```

#### Output
```text
$ bun run seed && bun test test/gateway
$ node scripts/seed.mjs
Connecting to the database for seeding...
Ensuring schemas exist...
Ensuring bidding tables exist...
Ensuring identity and catalog tables exist...
Truncating existing tables...
Generating password hashes...
Seeding identity.users...
Seeding catalog.auctions...
Seeding catalog.auction_items...
Database seeded successfully with default fixtures!
bun test v1.3.14 (0d9b296a)

test/gateway/auction-flow.test.mjs:
(pass) E2E Auction Flow via Apollo Router > 1. Discover starting auction details [13.52ms]
(pass) E2E Auction Flow via Apollo Router > 2. Authenticate test bidder [71.09ms]
(pass) E2E Auction Flow via Apollo Router > 3. Place valid bid under transaction and retrieve bid history [73.52ms]

test/gateway/query-safety.test.mjs:
(pass) Query Safety Depth Limit Validation > 1. Accept a query with valid depth (<= 5) [4.90ms]
(pass) Query Safety Depth Limit Validation > 2. Reject a nested query exceeding maximum depth (> 5) [2.34ms]

 5 pass
 0 fail
 22 expect() calls
Ran 5 tests across 2 files. [174.00ms]
```

```
