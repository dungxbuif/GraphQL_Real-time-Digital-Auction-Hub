# Catalog Auctions & DataLoader Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implement the Catalog service discovery with Relay-style pagination and DataLoader optimization.

**Architecture:** Modular NestJS with separate Entities (TypeORM) and Models (GraphQL). Stable cursor pagination based on `(createdAt, id)`. DataLoader for 1:1 relationship batching.

**Tech Stack:** NestJS, GraphQL, TypeORM, Bun, DataLoader, graphql-relay.

---

### Task 1: Project Setup & Dependencies

**Files:**
- Modify: `src/package.json`
- Modify: `src/catalog/src/app.module.ts`
- Create: `src/catalog/data-source.ts`
- Create: `src/catalog/jest.config.json`

- [ ] **Step 1: Add dependencies using Bun**
Run: `cd src && bun add dataloader graphql-relay @types/graphql-relay`

- [ ] **Step 2: Configure Catalog AppModule**
Follow `GEMINI.md` rules: use absolute aliases and DatabaseModule.
```typescript
import { Module } from '@nestjs/common';
import { DatabaseModule } from '@auction/shared';
import { GraphQLModule } from '@nestjs/graphql';
import { ApolloFederationDriver, ApolloFederationDriverConfig } from '@nestjs/apollo';

@Module({
  imports: [
    DatabaseModule.register('catalog'),
    GraphQLModule.forRoot<ApolloFederationDriverConfig>({
      driver: ApolloFederationDriver,
      autoSchemaFile: {
        federation: 2,
      },
    }),
  ],
})
export class AppModule {}
```

- [ ] **Step 3: Setup TypeORM Data Source**
```typescript
import { createDataSource } from '@auction/shared';
import { AuctionEntity } from '@auction/catalog/modules/auction/user.entity'; // Placeholder
import { AuctionItemEntity } from '@auction/catalog/modules/item/item.entity'; // Placeholder

export default createDataSource(
  'catalog',
  [], // Entities added later
  __dirname,
);
```

- [ ] **Step 4: Commit**
`git commit -m "chore(catalog): setup dependencies and infrastructure"`

---

### Task 2: Cursor & Pagination Helpers

**Files:**
- Create: `src/catalog/src/modules/common/cursor.service.ts`
- Create: `src/catalog/src/__tests__/unit/cursor.service.spec.ts`

- [ ] **Step 1: Implement CursorService**
Handle base64 encoding/decoding of `(createdAt, id)`.

- [ ] **Step 2: Write tests for CursorService**
Expected: 100% coverage.

- [ ] **Step 3: Commit**
`git commit -m "feat(catalog): add cursor pagination service"`

---

### Task 3: Auction & Item Entities/Models

**Files:**
- Create: `src/catalog/src/modules/auction/auction.entity.ts`
- Create: `src/catalog/src/modules/auction/auction.model.ts`
- Create: `src/catalog/src/modules/item/item.entity.ts`
- Create: `src/catalog/src/modules/item/item.model.ts`

- [ ] **Step 1: Create Entities (TypeORM)**
- [ ] **Step 2: Create Models (GraphQL & Relay)**
- [ ] **Step 3: Generate and Run initial migration**
`bun run migration:catalog:generate && bun run migration:catalog:run`

- [ ] **Step 4: Commit**
`git commit -m "feat(catalog): add auction and item entities/models"`

---

### Task 4: Auction Service & DataLoader

**Files:**
- Create: `src/catalog/src/modules/auction/auction.service.ts`
- Create: `src/catalog/src/modules/item/item.loader.ts`
- Create: `src/catalog/src/__tests__/unit/item.loader.spec.ts`

- [ ] **Step 1: Implement AuctionItemLoader**
Batch fetch items for multiple auction IDs.

- [ ] **Step 2: Implement AuctionService**
`findAll` method with cursor pagination and status filtering.

- [ ] **Step 3: Commit**
`git commit -m "feat(catalog): add auction service and item dataloader"`

---

### Task 5: Auction Resolver & Connection

**Files:**
- Create: `src/catalog/src/modules/auction/auction.resolver.ts`
- Modify: `src/catalog/src/modules/auction/auction.module.ts`

- [ ] **Step 1: Implement AuctionResolver**
- `auctionsList` query.
- `item` resolve field using DataLoader.
- `seller` resolve field returning reference.

- [ ] **Step 2: Commit**
`git commit -m "feat(catalog): implement auction resolver with relay connection"`

---

### Task 6: Final Verification & Coverage

- [ ] **Step 1: Write E2E Tests**
Verify discovery, pagination, and N+1 proof.

- [ ] **Step 2: Run all tests and check coverage**
`bun run test:catalog:cov`
Expected: >95%.

- [ ] **Step 3: Commit and Squash**
`git commit -m "test(catalog): add full test suite and verify us-003"`
