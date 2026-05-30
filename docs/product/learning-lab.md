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


