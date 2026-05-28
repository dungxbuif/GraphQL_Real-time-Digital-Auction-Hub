# Real-time Digital Auction Hub Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a production-shaped GraphQL learning lab with Apollo Router, NestJS Identity/Catalog subgraphs, Go gqlgen Bidding subgraph, Postgres, Redis, realtime bids, auth, pagination, and proof scripts.

**Architecture:** Monorepo with three federated subgraph services and Apollo Router as the public supergraph. Postgres is one shared instance with service-owned schemas; Redis supports Pub/Sub, idempotency, rate-limit support, and cache support. Phase 1 is API/backend-first with GraphQL operations and scripts instead of a polished browser UI.

**Tech Stack:** Node.js 22+, pnpm workspace, NestJS, Apollo Federation v2, Apollo Router, Go 1.22+, gqlgen, PostgreSQL 16, Redis 7, Docker Compose, Jest, Go test, pgx, graphql-request.

---

## Implementation Decisions Locked By This Plan

- Use pnpm workspaces for Node services and scripts.
- Use separate Postgres schemas: `identity`, `catalog`, and `bidding`.
- Use static local supergraph composition from emitted subgraph SDL files, then run Apollo Router from `infra/router/supergraph.graphql`.
- Enforce field-level email privacy as strict authorization: only the same user or `ADMIN` may see `User.email`; other callers receive `null`.
- Enforce query depth/complexity in subgraphs first because it is straightforward to test locally. Keep Router-side operation limiting documented as a follow-up after the baseline is stable.
- Keep APQ and whole-query caching out of baseline Phase 1. Add Redis-backed idempotency and Pub/Sub in baseline.

## Target File Structure

```text
.
├── package.json
├── pnpm-workspace.yaml
├── tsconfig.base.json
├── docker-compose.yml
├── .env.example
├── infra/
│   ├── postgres/init/001-create-schemas.sql
│   └── router/
│       ├── router.yaml
│       ├── supergraph.graphql
│       └── subgraphs.yaml
├── apps/
│   ├── identity-service/
│   │   ├── package.json
│   │   ├── src/
│   │   │   ├── main.ts
│   │   │   ├── app.module.ts
│   │   │   ├── auth/jwt.service.ts
│   │   │   ├── auth/roles.guard.ts
│   │   │   ├── graphql/context.ts
│   │   │   ├── graphql/schema.ts
│   │   │   ├── users/user.model.ts
│   │   │   ├── users/users.repository.ts
│   │   │   ├── users/users.resolver.ts
│   │   │   └── health.controller.ts
│   │   └── test/
│   │       └── auth-policy.spec.ts
│   ├── catalog-service/
│   │   ├── package.json
│   │   ├── src/
│   │   │   ├── main.ts
│   │   │   ├── app.module.ts
│   │   │   ├── auctions/auction.model.ts
│   │   │   ├── auctions/auctions.repository.ts
│   │   │   ├── auctions/auctions.resolver.ts
│   │   │   ├── dataloaders/loaders.ts
│   │   │   ├── graphql/context.ts
│   │   │   ├── graphql/pagination.ts
│   │   │   ├── graphql/schema.ts
│   │   │   └── health.controller.ts
│   │   └── test/
│   │       ├── pagination.spec.ts
│   │       └── dataloaders.spec.ts
│   └── bidding-service/
│       ├── go.mod
│       ├── gqlgen.yml
│       ├── graph/schema.graphqls
│       ├── graph/resolver.go
│       ├── graph/model/models.go
│       ├── internal/auth/context.go
│       ├── internal/bidding/service.go
│       ├── internal/bidding/service_test.go
│       ├── internal/db/db.go
│       ├── internal/graphql/pagination.go
│       ├── internal/graphql/pagination_test.go
│       ├── internal/redis/pubsub.go
│       └── cmd/server/main.go
├── scripts/
│   ├── compose-supergraph.mjs
│   ├── seed.mjs
│   ├── demo-concurrent-bids.mjs
│   └── demo-subscription.mjs
├── docs/
│   ├── product/
│   │   ├── overview.md
│   │   ├── graphql-contract.md
│   │   └── learning-lab.md
│   └── superpowers/plans/2026-05-28-real-time-digital-auction-hub.md
└── test/
    └── gateway/
        ├── auction-flow.test.mjs
        └── query-safety.test.mjs
```

## Task 1: Workspace, Tooling, And Local Infra

**Files:**
- Create: `package.json`
- Create: `pnpm-workspace.yaml`
- Create: `tsconfig.base.json`
- Create: `.env.example`
- Modify: `.gitignore`
- Create: `docker-compose.yml`
- Create: `infra/postgres/init/001-create-schemas.sql`
- Create: `docs/product/overview.md`

- [ ] **Step 1: Add workspace manifests**

Create `package.json`:

```json
{
  "name": "real-time-digital-auction-hub",
  "private": true,
  "packageManager": "pnpm@9.15.4",
  "scripts": {
    "dev:identity": "pnpm --filter @auction/identity-service start:dev",
    "dev:catalog": "pnpm --filter @auction/catalog-service start:dev",
    "compose:supergraph": "node scripts/compose-supergraph.mjs",
    "seed": "node scripts/seed.mjs",
    "test": "pnpm -r test && go test ./apps/bidding-service/...",
    "test:gateway": "node --test test/gateway/*.test.mjs",
    "demo:concurrent-bids": "node scripts/demo-concurrent-bids.mjs",
    "demo:subscription": "node scripts/demo-subscription.mjs"
  },
  "devDependencies": {
    "@apollo/composition": "^2.9.3",
    "bcryptjs": "^2.4.3",
    "graphql": "^16.10.0",
    "graphql-request": "^7.1.2",
    "pg": "^8.13.1",
    "tsx": "^4.19.2",
    "typescript": "^5.7.3",
    "ws": "^8.18.0"
  }
}
```

Create `pnpm-workspace.yaml`:

```yaml
packages:
  - "apps/identity-service"
  - "apps/catalog-service"
```

Create `tsconfig.base.json`:

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "NodeNext",
    "moduleResolution": "NodeNext",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true
  }
}
```

- [ ] **Step 2: Add environment contract**

Create `.env.example`:

```bash
POSTGRES_HOST=localhost
POSTGRES_PORT=5432
POSTGRES_USER=auction
POSTGRES_PASSWORD=auction
POSTGRES_DB=auction_hub
REDIS_URL=redis://localhost:6379
JWT_SECRET=dev-only-change-me
IDENTITY_PORT=4001
CATALOG_PORT=4002
BIDDING_PORT=4003
ROUTER_PORT=4000
```

Append to `.gitignore`:

```gitignore
.env
.superpowers/
node_modules/
dist/
coverage/
*.log
```

- [ ] **Step 3: Add Postgres and Redis local infra**

Create `docker-compose.yml`:

```yaml
services:
  postgres:
    image: postgres:16-alpine
    environment:
      POSTGRES_USER: auction
      POSTGRES_PASSWORD: auction
      POSTGRES_DB: auction_hub
    ports:
      - "5432:5432"
    volumes:
      - ./infra/postgres/init:/docker-entrypoint-initdb.d:ro
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U auction -d auction_hub"]
      interval: 5s
      timeout: 3s
      retries: 20

  redis:
    image: redis:7-alpine
    ports:
      - "6379:6379"
    healthcheck:
      test: ["CMD", "redis-cli", "ping"]
      interval: 5s
      timeout: 3s
      retries: 20
```

Create `infra/postgres/init/001-create-schemas.sql`:

```sql
CREATE SCHEMA IF NOT EXISTS identity;
CREATE SCHEMA IF NOT EXISTS catalog;
CREATE SCHEMA IF NOT EXISTS bidding;

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
```

- [ ] **Step 4: Add product overview**

Create `docs/product/overview.md`:

```markdown
# Product Overview

Real-time Digital Auction Hub is a backend-first GraphQL learning lab. Phase 1 exposes a federated API for users, auctions, bids, bid history, and accepted-bid subscriptions.

The product surface is GraphQL operations and demo scripts. A polished browser UI is not part of Phase 1.
```

- [ ] **Step 5: Verify local infra starts**

Run:

```bash
docker compose up -d postgres redis
docker compose ps
```

Expected: `postgres` and `redis` show `healthy`.

- [ ] **Step 6: Commit workspace and infra**

```bash
git add package.json pnpm-workspace.yaml tsconfig.base.json .env.example .gitignore docker-compose.yml infra/postgres/init/001-create-schemas.sql docs/product/overview.md
git commit -m "chore: add workspace and local infrastructure"
```

## Task 2: Identity Service With JWT And Federated User

**Files:**
- Create: `apps/identity-service/package.json`
- Create: `apps/identity-service/tsconfig.json`
- Create: `apps/identity-service/src/main.ts`
- Create: `apps/identity-service/src/app.module.ts`
- Create: `apps/identity-service/src/auth/jwt.service.ts`
- Create: `apps/identity-service/src/auth/roles.guard.ts`
- Create: `apps/identity-service/src/graphql/context.ts`
- Create: `apps/identity-service/src/graphql/schema.ts`
- Create: `apps/identity-service/src/users/user.model.ts`
- Create: `apps/identity-service/src/users/users.repository.ts`
- Create: `apps/identity-service/src/users/users.resolver.ts`
- Create: `apps/identity-service/src/health.controller.ts`
- Create: `apps/identity-service/test/auth-policy.spec.ts`

- [ ] **Step 1: Add service package**

Create `apps/identity-service/package.json`:

```json
{
  "name": "@auction/identity-service",
  "private": true,
  "type": "module",
  "scripts": {
    "start:dev": "tsx watch src/main.ts",
    "test": "jest --runInBand",
    "build": "tsc -p tsconfig.json"
  },
  "dependencies": {
    "@apollo/subgraph": "^2.9.3",
    "@nestjs/apollo": "^13.0.3",
    "@nestjs/common": "^11.0.1",
    "@nestjs/core": "^11.0.1",
    "@nestjs/graphql": "^13.0.3",
    "@nestjs/platform-express": "^11.0.1",
    "bcryptjs": "^2.4.3",
    "graphql": "^16.10.0",
    "jsonwebtoken": "^9.0.2",
    "pg": "^8.13.1",
    "reflect-metadata": "^0.2.2",
    "rxjs": "^7.8.1"
  },
  "devDependencies": {
    "@types/bcryptjs": "^2.4.6",
    "@types/jest": "^29.5.14",
    "@types/jsonwebtoken": "^9.0.7",
    "@types/node": "^22.10.7",
    "@types/pg": "^8.11.10",
    "jest": "^29.7.0",
    "ts-jest": "^29.2.5",
    "tsx": "^4.19.2",
    "typescript": "^5.7.3"
  }
}
```

Create `apps/identity-service/tsconfig.json`:

```json
{
  "extends": "../../tsconfig.base.json",
  "compilerOptions": {
    "outDir": "dist",
    "rootDir": "src",
    "experimentalDecorators": true,
    "emitDecoratorMetadata": true
  },
  "include": ["src/**/*.ts", "test/**/*.ts"]
}
```

- [ ] **Step 2: Write failing auth policy test**

Create `apps/identity-service/test/auth-policy.spec.ts`:

```ts
import { canViewEmail } from "../src/auth/roles.guard";

describe("canViewEmail", () => {
  it("allows a user to view their own email", () => {
    expect(canViewEmail({ userId: "u1", roles: ["BIDDER"] }, "u1")).toBe(true);
  });

  it("allows admins to view any email", () => {
    expect(canViewEmail({ userId: "admin", roles: ["ADMIN"] }, "u2")).toBe(true);
  });

  it("denies unrelated users", () => {
    expect(canViewEmail({ userId: "u1", roles: ["BIDDER"] }, "u2")).toBe(false);
  });
});
```

- [ ] **Step 3: Run test to verify it fails**

Run:

```bash
pnpm install
pnpm --filter @auction/identity-service test -- auth-policy.spec.ts
```

Expected: fail because `../src/auth/roles.guard` does not exist.

- [ ] **Step 4: Implement auth context and policy**

Create `apps/identity-service/src/graphql/context.ts`:

```ts
export type Role = "BIDDER" | "SELLER" | "ADMIN";

export type AuthClaims = {
  userId: string;
  roles: Role[];
};

export type GraphQLContext = {
  requestId: string;
  auth: AuthClaims | null;
};
```

Create `apps/identity-service/src/auth/roles.guard.ts`:

```ts
import type { AuthClaims, Role } from "../graphql/context";

export function hasRole(auth: AuthClaims | null, role: Role): boolean {
  return Boolean(auth?.roles.includes(role));
}

export function requireRole(auth: AuthClaims | null, role: Role): void {
  if (!auth) {
    throw new Error("UNAUTHENTICATED");
  }
  if (!hasRole(auth, role)) {
    throw new Error("FORBIDDEN");
  }
}

export function canViewEmail(auth: AuthClaims | null, targetUserId: string): boolean {
  if (!auth) return false;
  return auth.userId === targetUserId || auth.roles.includes("ADMIN");
}
```

- [ ] **Step 5: Run auth policy test**

Run:

```bash
pnpm --filter @auction/identity-service test -- auth-policy.spec.ts
```

Expected: PASS.

- [ ] **Step 6: Add user model and repository**

Create `apps/identity-service/src/users/user.model.ts`:

```ts
import { Field, ID, ObjectType, registerEnumType } from "@nestjs/graphql";

export enum Role {
  BIDDER = "BIDDER",
  SELLER = "SELLER",
  ADMIN = "ADMIN"
}

registerEnumType(Role, { name: "Role" });

@ObjectType()
export class User {
  @Field(() => ID)
  id!: string;

  @Field(() => String, { nullable: true })
  email!: string | null;

  @Field()
  displayName!: string;

  @Field(() => [Role])
  roles!: Role[];

  @Field()
  createdAt!: string;
}
```

Create `apps/identity-service/src/users/users.repository.ts`:

```ts
import { Pool } from "pg";
import bcrypt from "bcryptjs";
import { Role } from "./user.model";

export type UserRow = {
  id: string;
  email: string;
  password_hash: string;
  display_name: string;
  roles: Role[];
  created_at: Date;
};

export class UsersRepository {
  constructor(private readonly pool: Pool) {}

  async migrate(): Promise<void> {
    await this.pool.query(`
      CREATE TABLE IF NOT EXISTS identity.users (
        id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
        email text NOT NULL UNIQUE,
        password_hash text NOT NULL,
        display_name text NOT NULL,
        roles text[] NOT NULL DEFAULT ARRAY['BIDDER'],
        created_at timestamptz NOT NULL DEFAULT now()
      )
    `);
  }

  async createUser(input: { email: string; password: string; displayName: string; roles?: Role[] }): Promise<UserRow> {
    const hash = await bcrypt.hash(input.password, 10);
    const result = await this.pool.query<UserRow>(
      `INSERT INTO identity.users (email, password_hash, display_name, roles)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [input.email.toLowerCase(), hash, input.displayName, input.roles ?? [Role.BIDDER]]
    );
    return result.rows[0];
  }

  async findByEmail(email: string): Promise<UserRow | null> {
    const result = await this.pool.query<UserRow>(`SELECT * FROM identity.users WHERE email = $1`, [email.toLowerCase()]);
    return result.rows[0] ?? null;
  }

  async findById(id: string): Promise<UserRow | null> {
    const result = await this.pool.query<UserRow>(`SELECT * FROM identity.users WHERE id = $1`, [id]);
    return result.rows[0] ?? null;
  }

  async verifyPassword(row: UserRow, password: string): Promise<boolean> {
    return bcrypt.compare(password, row.password_hash);
  }
}
```

- [ ] **Step 7: Add JWT service**

Create `apps/identity-service/src/auth/jwt.service.ts`:

```ts
import jwt from "jsonwebtoken";
import type { AuthClaims } from "../graphql/context";

export class JwtService {
  constructor(private readonly secret = process.env.JWT_SECRET ?? "dev-only-change-me") {}

  sign(claims: AuthClaims): string {
    return jwt.sign({ sub: claims.userId, roles: claims.roles }, this.secret, { expiresIn: "2h" });
  }

  verify(token: string): AuthClaims {
    const payload = jwt.verify(token, this.secret) as { sub: string; roles: AuthClaims["roles"] };
    return { userId: payload.sub, roles: payload.roles };
  }
}
```

- [ ] **Step 8: Add resolver and module**

Create `apps/identity-service/src/users/users.resolver.ts`:

```ts
import { Args, Context, Field, InputType, Mutation, Query, Resolver } from "@nestjs/graphql";
import { JwtService } from "../auth/jwt.service";
import { canViewEmail } from "../auth/roles.guard";
import type { GraphQLContext } from "../graphql/context";
import { User, Role } from "./user.model";
import { UsersRepository, UserRow } from "./users.repository";

@InputType()
class RegisterInput {
  @Field() email!: string;
  @Field() password!: string;
  @Field() displayName!: string;
}

@InputType()
class LoginInput {
  @Field() email!: string;
  @Field() password!: string;
}

@Resolver(() => User)
export class UsersResolver {
  constructor(private readonly users: UsersRepository, private readonly jwt: JwtService) {}

  @Mutation(() => String)
  async register(@Args("input") input: RegisterInput): Promise<string> {
    const user = await this.users.createUser({ ...input, roles: [Role.BIDDER] });
    return this.jwt.sign({ userId: user.id, roles: user.roles });
  }

  @Mutation(() => String)
  async login(@Args("input") input: LoginInput): Promise<string> {
    const user = await this.users.findByEmail(input.email);
    if (!user || !(await this.users.verifyPassword(user, input.password))) {
      throw new Error("UNAUTHENTICATED");
    }
    return this.jwt.sign({ userId: user.id, roles: user.roles });
  }

  @Query(() => User, { nullable: true })
  async me(@Context() ctx: GraphQLContext): Promise<User | null> {
    if (!ctx.auth) return null;
    const user = await this.users.findById(ctx.auth.userId);
    return user ? this.toGraph(user, ctx) : null;
  }

  async resolveReference(ref: { id: string }, ctx: GraphQLContext): Promise<User | null> {
    const user = await this.users.findById(ref.id);
    return user ? this.toGraph(user, ctx) : null;
  }

  private toGraph(row: UserRow, ctx: GraphQLContext): User {
    return {
      id: row.id,
      email: canViewEmail(ctx.auth, row.id) ? row.email : null,
      displayName: row.display_name,
      roles: row.roles,
      createdAt: row.created_at.toISOString()
    };
  }
}
```

Create `apps/identity-service/src/app.module.ts`:

```ts
import { ApolloFederationDriver, ApolloFederationDriverConfig } from "@nestjs/apollo";
import { Module } from "@nestjs/common";
import { GraphQLModule } from "@nestjs/graphql";
import { Pool } from "pg";
import { JwtService } from "./auth/jwt.service";
import { buildContext } from "./graphql/schema";
import { HealthController } from "./health.controller";
import { UsersRepository } from "./users/users.repository";
import { UsersResolver } from "./users/users.resolver";

@Module({
  imports: [
    GraphQLModule.forRoot<ApolloFederationDriverConfig>({
      driver: ApolloFederationDriver,
      autoSchemaFile: { federation: 2 },
      context: buildContext
    })
  ],
  controllers: [HealthController],
  providers: [
    UsersResolver,
    JwtService,
    {
      provide: Pool,
      useFactory: () => new Pool({ connectionString: process.env.DATABASE_URL })
    },
    {
      provide: UsersRepository,
      inject: [Pool],
      useFactory: async (pool: Pool) => {
        const repo = new UsersRepository(pool);
        await repo.migrate();
        return repo;
      }
    }
  ]
})
export class AppModule {}
```

Create `apps/identity-service/src/graphql/schema.ts`:

```ts
import type { Request } from "express";
import { randomUUID } from "node:crypto";
import { JwtService } from "../auth/jwt.service";
import type { GraphQLContext } from "./context";

export function buildContext({ req }: { req: Request }): GraphQLContext {
  const authHeader = req.headers.authorization;
  const token = authHeader?.startsWith("Bearer ") ? authHeader.slice(7) : null;
  const jwt = new JwtService();
  return {
    requestId: String(req.headers["x-request-id"] ?? randomUUID()),
    auth: token ? jwt.verify(token) : null
  };
}
```

Create `apps/identity-service/src/health.controller.ts`:

```ts
import { Controller, Get } from "@nestjs/common";

@Controller()
export class HealthController {
  @Get("/health")
  health() {
    return { status: "ok", service: "identity" };
  }
}
```

Create `apps/identity-service/src/main.ts`:

```ts
import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import { AppModule } from "./app.module";

const app = await NestFactory.create(AppModule, { logger: ["error", "warn", "log"] });
await app.listen(Number(process.env.IDENTITY_PORT ?? 4001));
```

- [ ] **Step 9: Verify identity service**

Run:

```bash
DATABASE_URL=postgres://auction:auction@localhost:5432/auction_hub JWT_SECRET=dev-only-change-me pnpm --filter @auction/identity-service build
DATABASE_URL=postgres://auction:auction@localhost:5432/auction_hub JWT_SECRET=dev-only-change-me pnpm --filter @auction/identity-service test
```

Expected: build succeeds and tests pass.

- [ ] **Step 10: Commit identity service**

```bash
git add apps/identity-service package.json pnpm-workspace.yaml tsconfig.base.json
git commit -m "feat: add federated identity service"
```

## Task 3: Catalog Service With Auctions, Pagination, And DataLoader Proof

**Files:**
- Create: `apps/catalog-service/package.json`
- Create: `apps/catalog-service/tsconfig.json`
- Create: `apps/catalog-service/src/graphql/pagination.ts`
- Create: `apps/catalog-service/test/pagination.spec.ts`
- Create: `apps/catalog-service/src/dataloaders/loaders.ts`
- Create: `apps/catalog-service/test/dataloaders.spec.ts`
- Create: `apps/catalog-service/src/auctions/auction.model.ts`
- Create: `apps/catalog-service/src/auctions/auctions.repository.ts`
- Create: `apps/catalog-service/src/auctions/auctions.resolver.ts`
- Create: `apps/catalog-service/src/graphql/context.ts`
- Create: `apps/catalog-service/src/graphql/schema.ts`
- Create: `apps/catalog-service/src/app.module.ts`
- Create: `apps/catalog-service/src/main.ts`
- Create: `apps/catalog-service/src/health.controller.ts`

- [ ] **Step 1: Add service package**

Create `apps/catalog-service/package.json`:

```json
{
  "name": "@auction/catalog-service",
  "private": true,
  "type": "module",
  "scripts": {
    "start:dev": "tsx watch src/main.ts",
    "test": "jest --runInBand",
    "build": "tsc -p tsconfig.json"
  },
  "dependencies": {
    "@apollo/subgraph": "^2.9.3",
    "@nestjs/apollo": "^13.0.3",
    "@nestjs/common": "^11.0.1",
    "@nestjs/core": "^11.0.1",
    "@nestjs/graphql": "^13.0.3",
    "@nestjs/platform-express": "^11.0.1",
    "dataloader": "^2.2.3",
    "graphql": "^16.10.0",
    "jsonwebtoken": "^9.0.2",
    "pg": "^8.13.1",
    "reflect-metadata": "^0.2.2",
    "rxjs": "^7.8.1"
  },
  "devDependencies": {
    "@types/jest": "^29.5.14",
    "@types/jsonwebtoken": "^9.0.7",
    "@types/node": "^22.10.7",
    "@types/pg": "^8.11.10",
    "jest": "^29.7.0",
    "ts-jest": "^29.2.5",
    "tsx": "^4.19.2",
    "typescript": "^5.7.3"
  }
}
```

Create `apps/catalog-service/tsconfig.json`:

```json
{
  "extends": "../../tsconfig.base.json",
  "compilerOptions": {
    "outDir": "dist",
    "rootDir": "src",
    "experimentalDecorators": true,
    "emitDecoratorMetadata": true
  },
  "include": ["src/**/*.ts", "test/**/*.ts"]
}
```

- [ ] **Step 2: Write failing cursor pagination test**

Create `apps/catalog-service/test/pagination.spec.ts`:

```ts
import { decodeCursor, encodeCursor } from "../src/graphql/pagination";

describe("auction cursor pagination", () => {
  it("round trips createdAt and id", () => {
    const cursor = encodeCursor("2026-05-28T10:00:00.000Z", "auction-1");
    expect(decodeCursor(cursor)).toEqual({
      createdAt: "2026-05-28T10:00:00.000Z",
      id: "auction-1"
    });
  });
});
```

- [ ] **Step 3: Implement cursor helpers**

Create `apps/catalog-service/src/graphql/pagination.ts`:

```ts
export type CursorPayload = {
  createdAt: string;
  id: string;
};

export function encodeCursor(createdAt: string, id: string): string {
  return Buffer.from(JSON.stringify({ createdAt, id }), "utf8").toString("base64url");
}

export function decodeCursor(cursor: string): CursorPayload {
  const parsed = JSON.parse(Buffer.from(cursor, "base64url").toString("utf8")) as CursorPayload;
  if (!parsed.createdAt || !parsed.id) {
    throw new Error("INVALID_CURSOR");
  }
  return parsed;
}
```

- [ ] **Step 4: Write DataLoader batching test**

Create `apps/catalog-service/test/dataloaders.spec.ts`:

```ts
import { createAuctionSellerLoader } from "../src/dataloaders/loaders";

describe("createAuctionSellerLoader", () => {
  it("batches seller lookups", async () => {
    const calls: string[][] = [];
    const loader = createAuctionSellerLoader(async (ids) => {
      calls.push([...ids]);
      return ids.map((id) => ({ __typename: "User", id }));
    });

    const result = await Promise.all([loader.load("u1"), loader.load("u2"), loader.load("u1")]);

    expect(result).toEqual([
      { __typename: "User", id: "u1" },
      { __typename: "User", id: "u2" },
      { __typename: "User", id: "u1" }
    ]);
    expect(calls).toEqual([["u1", "u2"]]);
  });
});
```

- [ ] **Step 5: Implement DataLoader factory**

Create `apps/catalog-service/src/dataloaders/loaders.ts`:

```ts
import DataLoader from "dataloader";

export type UserReference = {
  __typename: "User";
  id: string;
};

export function createAuctionSellerLoader(fetchUsers: (ids: readonly string[]) => Promise<UserReference[]>): DataLoader<string, UserReference> {
  return new DataLoader<string, UserReference>(async (ids) => {
    const users = await fetchUsers(ids);
    const byId = new Map(users.map((user) => [user.id, user]));
    return ids.map((id) => byId.get(id) ?? { __typename: "User", id });
  });
}
```

- [ ] **Step 6: Add auction model and repository**

Create `apps/catalog-service/src/auctions/auction.model.ts`:

```ts
import { Field, ID, ObjectType, registerEnumType } from "@nestjs/graphql";

export enum AuctionStatus {
  DRAFT = "DRAFT",
  OPEN = "OPEN",
  CLOSED = "CLOSED"
}

registerEnumType(AuctionStatus, { name: "AuctionStatus" });

@ObjectType()
export class UserRef {
  @Field(() => ID)
  id!: string;
}

@ObjectType()
export class AuctionItem {
  @Field(() => ID) id!: string;
  @Field() title!: string;
  @Field() description!: string;
  @Field(() => UserRef) seller!: UserRef;
  @Field({ nullable: true }) mediaUrl!: string | null;
  @Field() createdAt!: string;
}

@ObjectType()
export class Auction {
  @Field(() => ID) id!: string;
  @Field(() => AuctionItem) item!: AuctionItem;
  @Field(() => UserRef) seller!: UserRef;
  @Field(() => AuctionStatus) status!: AuctionStatus;
  @Field() startsAt!: string;
  @Field() endsAt!: string;
  @Field() startingPrice!: number;
  @Field() minBidIncrement!: number;
  @Field() currentPrice!: number;
  @Field(() => UserRef, { nullable: true }) currentWinner!: UserRef | null;
  @Field() bidCount!: number;
}
```

Create `apps/catalog-service/src/auctions/auctions.repository.ts`:

```ts
import { Pool } from "pg";
import { AuctionStatus } from "./auction.model";

export type AuctionRow = {
  id: string;
  item_id: string;
  title: string;
  description: string;
  seller_id: string;
  media_url: string | null;
  status: AuctionStatus;
  starts_at: Date;
  ends_at: Date;
  starting_price: string;
  min_bid_increment: string;
  current_price: string;
  current_winner_id: string | null;
  bid_count: number;
  created_at: Date;
};

export class AuctionsRepository {
  constructor(private readonly pool: Pool) {}

  async migrate(): Promise<void> {
    await this.pool.query(`
      CREATE TABLE IF NOT EXISTS catalog.auctions (
        id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
        item_id uuid NOT NULL DEFAULT uuid_generate_v4(),
        title text NOT NULL,
        description text NOT NULL,
        seller_id uuid NOT NULL,
        media_url text,
        status text NOT NULL,
        starts_at timestamptz NOT NULL,
        ends_at timestamptz NOT NULL,
        starting_price numeric(12,2) NOT NULL,
        min_bid_increment numeric(12,2) NOT NULL,
        current_price numeric(12,2) NOT NULL,
        current_winner_id uuid,
        bid_count integer NOT NULL DEFAULT 0,
        created_at timestamptz NOT NULL DEFAULT now()
      );
      CREATE INDEX IF NOT EXISTS catalog_auctions_status_created_idx ON catalog.auctions(status, created_at DESC, id DESC);
    `);
  }

  async listOpen(first: number): Promise<AuctionRow[]> {
    const result = await this.pool.query<AuctionRow>(
      `SELECT * FROM catalog.auctions WHERE status = 'OPEN' ORDER BY created_at DESC, id DESC LIMIT $1`,
      [first]
    );
    return result.rows;
  }
}
```

- [ ] **Step 7: Add resolver and service shell**

Create `apps/catalog-service/src/auctions/auctions.resolver.ts`:

```ts
import { Args, Int, Query, Resolver } from "@nestjs/graphql";
import { Auction } from "./auction.model";
import { AuctionsRepository, AuctionRow } from "./auctions.repository";

@Resolver(() => Auction)
export class AuctionsResolver {
  constructor(private readonly auctions: AuctionsRepository) {}

  @Query(() => [Auction])
  async auctionsList(@Args("first", { type: () => Int, defaultValue: 20 }) first: number): Promise<Auction[]> {
    const rows = await this.auctions.listOpen(Math.min(first, 50));
    return rows.map((row) => this.toGraph(row));
  }

  private toGraph(row: AuctionRow): Auction {
    return {
      id: row.id,
      item: {
        id: row.item_id,
        title: row.title,
        description: row.description,
        seller: { id: row.seller_id },
        mediaUrl: row.media_url,
        createdAt: row.created_at.toISOString()
      },
      seller: { id: row.seller_id },
      status: row.status,
      startsAt: row.starts_at.toISOString(),
      endsAt: row.ends_at.toISOString(),
      startingPrice: Number(row.starting_price),
      minBidIncrement: Number(row.min_bid_increment),
      currentPrice: Number(row.current_price),
      currentWinner: row.current_winner_id ? { id: row.current_winner_id } : null,
      bidCount: row.bid_count
    };
  }
}
```

Create `apps/catalog-service/src/graphql/context.ts`:

```ts
export type Role = "BIDDER" | "SELLER" | "ADMIN";

export type GraphQLContext = {
  requestId: string;
  auth: { userId: string; roles: Role[] } | null;
};
```

Create `apps/catalog-service/src/graphql/schema.ts`:

```ts
import type { Request } from "express";
import jwt from "jsonwebtoken";
import { randomUUID } from "node:crypto";
import type { GraphQLContext } from "./context";

export function buildContext({ req }: { req: Request }): GraphQLContext {
  const authHeader = req.headers.authorization;
  const token = authHeader?.startsWith("Bearer ") ? authHeader.slice(7) : null;
  const payload = token ? (jwt.verify(token, process.env.JWT_SECRET ?? "dev-only-change-me") as { sub: string; roles: Array<"BIDDER" | "SELLER" | "ADMIN"> }) : null;
  return {
    requestId: String(req.headers["x-request-id"] ?? randomUUID()),
    auth: payload ? { userId: payload.sub, roles: payload.roles } : null
  };
}
```

Create `apps/catalog-service/src/app.module.ts`:

```ts
import { ApolloFederationDriver, ApolloFederationDriverConfig } from "@nestjs/apollo";
import { Module } from "@nestjs/common";
import { GraphQLModule } from "@nestjs/graphql";
import { Pool } from "pg";
import { AuctionsRepository } from "./auctions/auctions.repository";
import { AuctionsResolver } from "./auctions/auctions.resolver";
import { buildContext } from "./graphql/schema";
import { HealthController } from "./health.controller";

@Module({
  imports: [
    GraphQLModule.forRoot<ApolloFederationDriverConfig>({
      driver: ApolloFederationDriver,
      autoSchemaFile: { federation: 2 },
      context: buildContext
    })
  ],
  controllers: [HealthController],
  providers: [
    AuctionsResolver,
    {
      provide: Pool,
      useFactory: () => new Pool({ connectionString: process.env.DATABASE_URL })
    },
    {
      provide: AuctionsRepository,
      inject: [Pool],
      useFactory: async (pool: Pool) => {
        const repo = new AuctionsRepository(pool);
        await repo.migrate();
        return repo;
      }
    }
  ]
})
export class AppModule {}
```

Create `apps/catalog-service/src/health.controller.ts`:

```ts
import { Controller, Get } from "@nestjs/common";

@Controller()
export class HealthController {
  @Get("/health")
  health() {
    return { status: "ok", service: "catalog" };
  }
}
```

Create `apps/catalog-service/src/main.ts`:

```ts
import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import { AppModule } from "./app.module";

const app = await NestFactory.create(AppModule, { logger: ["error", "warn", "log"] });
await app.listen(Number(process.env.CATALOG_PORT ?? 4002));
```

- [ ] **Step 8: Verify catalog service**

Run:

```bash
DATABASE_URL=postgres://auction:auction@localhost:5432/auction_hub JWT_SECRET=dev-only-change-me pnpm --filter @auction/catalog-service build
DATABASE_URL=postgres://auction:auction@localhost:5432/auction_hub JWT_SECRET=dev-only-change-me pnpm --filter @auction/catalog-service test
```

Expected: build succeeds and tests pass.

- [ ] **Step 9: Commit catalog service**

```bash
git add apps/catalog-service
git commit -m "feat: add federated catalog service"
```

## Task 4: Bidding Service Domain, Cursor, And Transaction Tests

**Files:**
- Create: `apps/bidding-service/go.mod`
- Create: `apps/bidding-service/internal/graphql/pagination.go`
- Create: `apps/bidding-service/internal/graphql/pagination_test.go`
- Create: `apps/bidding-service/internal/bidding/service.go`
- Create: `apps/bidding-service/internal/bidding/service_test.go`
- Create: `apps/bidding-service/internal/auth/context.go`
- Create: `apps/bidding-service/internal/db/db.go`
- Create: `apps/bidding-service/internal/redis/pubsub.go`

- [ ] **Step 1: Add Go module**

Create `apps/bidding-service/go.mod`:

```go
module github.com/dungxbuif/auction-hub/apps/bidding-service

go 1.22

require (
	github.com/jackc/pgx/v5 v5.7.2
	github.com/redis/go-redis/v9 v9.7.0
)
```

- [ ] **Step 2: Write cursor tests**

Create `apps/bidding-service/internal/graphql/pagination_test.go`:

```go
package graphql

import "testing"

func TestCursorRoundTrip(t *testing.T) {
	cursor := EncodeCursor("2026-05-28T10:00:00.000Z", "bid-1")
	createdAt, id, err := DecodeCursor(cursor)
	if err != nil {
		t.Fatalf("DecodeCursor returned error: %v", err)
	}
	if createdAt != "2026-05-28T10:00:00.000Z" || id != "bid-1" {
		t.Fatalf("unexpected cursor payload: %s %s", createdAt, id)
	}
}
```

- [ ] **Step 3: Implement cursor helpers**

Create `apps/bidding-service/internal/graphql/pagination.go`:

```go
package graphql

import (
	"encoding/base64"
	"encoding/json"
	"errors"
)

type cursorPayload struct {
	CreatedAt string `json:"createdAt"`
	ID        string `json:"id"`
}

func EncodeCursor(createdAt string, id string) string {
	bytes, _ := json.Marshal(cursorPayload{CreatedAt: createdAt, ID: id})
	return base64.RawURLEncoding.EncodeToString(bytes)
}

func DecodeCursor(cursor string) (string, string, error) {
	bytes, err := base64.RawURLEncoding.DecodeString(cursor)
	if err != nil {
		return "", "", err
	}
	var payload cursorPayload
	if err := json.Unmarshal(bytes, &payload); err != nil {
		return "", "", err
	}
	if payload.CreatedAt == "" || payload.ID == "" {
		return "", "", errors.New("INVALID_CURSOR")
	}
	return payload.CreatedAt, payload.ID, nil
}
```

- [ ] **Step 4: Write bid validation tests**

Create `apps/bidding-service/internal/bidding/service_test.go`:

```go
package bidding

import "testing"

func TestValidateBidRejectsLowAmount(t *testing.T) {
	result := ValidateBid(100, 10, 105)
	if result.Code != "BID_TOO_LOW" {
		t.Fatalf("expected BID_TOO_LOW, got %s", result.Code)
	}
	if result.MinimumNextBid != 110 {
		t.Fatalf("expected minimum next bid 110, got %.2f", result.MinimumNextBid)
	}
}

func TestValidateBidAcceptsMinimumIncrement(t *testing.T) {
	result := ValidateBid(100, 10, 110)
	if result.Code != "" {
		t.Fatalf("expected accepted validation, got %s", result.Code)
	}
}
```

- [ ] **Step 5: Implement bid validation service**

Create `apps/bidding-service/internal/bidding/service.go`:

```go
package bidding

type ValidationResult struct {
	Code           string
	CurrentPrice   float64
	MinimumNextBid float64
}

func ValidateBid(currentPrice float64, minIncrement float64, amount float64) ValidationResult {
	minimum := currentPrice + minIncrement
	if amount < minimum {
		return ValidationResult{
			Code:           "BID_TOO_LOW",
			CurrentPrice:   currentPrice,
			MinimumNextBid: minimum,
		}
	}
	return ValidationResult{}
}
```

- [ ] **Step 6: Add auth, db, and Redis primitives**

Create `apps/bidding-service/internal/auth/context.go`:

```go
package auth

import "context"

type Claims struct {
	UserID string
	Roles  []string
}

type claimsKey struct{}

func WithClaims(ctx context.Context, claims Claims) context.Context {
	return context.WithValue(ctx, claimsKey{}, claims)
}

func ClaimsFromContext(ctx context.Context) (Claims, bool) {
	claims, ok := ctx.Value(claimsKey{}).(Claims)
	return claims, ok
}

func HasRole(claims Claims, role string) bool {
	for _, value := range claims.Roles {
		if value == role {
			return true
		}
	}
	return false
}
```

Create `apps/bidding-service/internal/db/db.go`:

```go
package db

import (
	"context"

	"github.com/jackc/pgx/v5/pgxpool"
)

func Connect(ctx context.Context, databaseURL string) (*pgxpool.Pool, error) {
	return pgxpool.New(ctx, databaseURL)
}

func Migrate(ctx context.Context, pool *pgxpool.Pool) error {
	_, err := pool.Exec(ctx, `
		CREATE TABLE IF NOT EXISTS bidding.idempotency_keys (
			idempotency_key text PRIMARY KEY,
			user_id uuid NOT NULL,
			auction_id uuid NOT NULL,
			result_bid_id uuid,
			created_at timestamptz NOT NULL DEFAULT now()
		);
		CREATE TABLE IF NOT EXISTS bidding.bids (
			id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
			auction_id uuid NOT NULL,
			bidder_id uuid NOT NULL,
			amount numeric(12,2) NOT NULL,
			accepted boolean NOT NULL,
			idempotency_key text NOT NULL UNIQUE,
			created_at timestamptz NOT NULL DEFAULT now()
		);
		CREATE INDEX IF NOT EXISTS bidding_bids_auction_created_idx ON bidding.bids(auction_id, created_at DESC, id DESC);
	`)
	return err
}
```

Create `apps/bidding-service/internal/redis/pubsub.go`:

```go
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
	client *goredis.Client
}

func NewPubSub(redisURL string) (*PubSub, error) {
	options, err := goredis.ParseURL(redisURL)
	if err != nil {
		return nil, err
	}
	return &PubSub{client: goredis.NewClient(options)}, nil
}

func (p *PubSub) PublishBidPlaced(ctx context.Context, event BidPlacedEvent) error {
	bytes, err := json.Marshal(event)
	if err != nil {
		return err
	}
	return p.client.Publish(ctx, "auction:"+event.AuctionID+":bidPlaced", bytes).Err()
}
```

- [ ] **Step 7: Run Go tests**

Run:

```bash
cd apps/bidding-service && go test ./...
```

Expected: PASS.

- [ ] **Step 8: Commit bidding domain**

```bash
git add apps/bidding-service
git commit -m "feat: add bidding domain primitives"
```

## Task 5: Bidding GraphQL Server With Mutation, Query, And Subscription Contract

**Files:**
- Create: `apps/bidding-service/gqlgen.yml`
- Create: `apps/bidding-service/graph/schema.graphqls`
- Create: `apps/bidding-service/graph/model/models.go`
- Create: `apps/bidding-service/graph/resolver.go`
- Create: `apps/bidding-service/cmd/server/main.go`

- [ ] **Step 1: Add gqlgen config and schema**

Create `apps/bidding-service/gqlgen.yml`:

```yaml
schema:
  - graph/schema.graphqls
exec:
  filename: graph/generated/generated.go
  package: generated
model:
  filename: graph/model/models_gen.go
  package: model
resolver:
  layout: single-file
  filename: graph/resolver.go
  package: graph
autobind:
  - github.com/dungxbuif/auction-hub/apps/bidding-service/graph/model
```

Create `apps/bidding-service/graph/schema.graphqls`:

```graphql
schema {
  query: Query
  mutation: Mutation
  subscription: Subscription
}

type Query {
  auctionBidHistory(auctionId: ID!, first: Int!, after: String): BidConnection!
}

type Mutation {
  placeBid(input: PlaceBidInput!): PlaceBidPayload!
}

type Subscription {
  bidPlaced(auctionId: ID!): BidPlacedEvent!
}

type Bid @key(fields: "id") {
  id: ID!
  auction: Auction!
  bidder: User!
  amount: Float!
  accepted: Boolean!
  createdAt: String!
}

type Auction @key(fields: "id") {
  id: ID!
}

type User @key(fields: "id") {
  id: ID!
}

input PlaceBidInput {
  auctionId: ID!
  amount: Float!
  idempotencyKey: String!
}

type PlaceBidPayload {
  bid: Bid
  currentPrice: Float!
  minimumNextBid: Float!
  code: BidErrorCode
}

enum BidErrorCode {
  AUCTION_NOT_OPEN
  BID_TOO_LOW
  DUPLICATE_IDEMPOTENCY_KEY
  UNAUTHENTICATED
  FORBIDDEN
  RATE_LIMITED
}

type BidConnection {
  edges: [BidEdge!]!
  pageInfo: PageInfo!
}

type BidEdge {
  node: Bid!
  cursor: String!
}

type PageInfo {
  hasNextPage: Boolean!
  endCursor: String
}

type BidPlacedEvent {
  auctionId: ID!
  bidId: ID!
  bidderId: ID!
  amount: Float!
  createdAt: String!
}
```

- [ ] **Step 2: Generate gqlgen server code**

Run:

```bash
cd apps/bidding-service
go get github.com/99designs/gqlgen@v0.17.55
go run github.com/99designs/gqlgen generate
```

Expected: generated files appear under `graph/generated` and `graph/model`.

- [ ] **Step 3: Add server entrypoint**

Create `apps/bidding-service/cmd/server/main.go`:

```go
package main

import (
	"log"
	"net/http"
	"os"

	"github.com/99designs/gqlgen/graphql/handler"
	"github.com/99designs/gqlgen/graphql/playground"
	"github.com/dungxbuif/auction-hub/apps/bidding-service/graph"
	"github.com/dungxbuif/auction-hub/apps/bidding-service/graph/generated"
)

func main() {
	port := os.Getenv("BIDDING_PORT")
	if port == "" {
		port = "4003"
	}

	resolver := &graph.Resolver{}
	server := handler.NewDefaultServer(generated.NewExecutableSchema(generated.Config{Resolvers: resolver}))

	http.Handle("/", playground.Handler("Bidding", "/query"))
	http.Handle("/query", server)
	http.HandleFunc("/health", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("content-type", "application/json")
		_, _ = w.Write([]byte(`{"status":"ok","service":"bidding"}`))
	})

	log.Printf("bidding service listening on :%s", port)
	log.Fatal(http.ListenAndServe(":"+port, nil))
}
```

- [ ] **Step 4: Replace generated resolver panics with explicit baseline bodies**

After `go run github.com/99designs/gqlgen generate`, open `apps/bidding-service/graph/resolver.go`. Keep the generated resolver method signatures exactly as gqlgen wrote them, and replace each generated panic body with the matching explicit return shown here.

```go
return nil, errors.New("UNAUTHENTICATED")
```

Use this body for `AuctionBidHistory`:

```go
return &model.BidConnection{
	Edges: []*model.BidEdge{},
	PageInfo: &model.PageInfo{
		HasNextPage: false,
		EndCursor: nil,
	},
}, nil
```

Use this body for `BidPlaced` until Redis subscription wiring is added:

```go
events := make(chan *model.BidPlacedEvent)
go func() {
	<-ctx.Done()
	close(events)
}()
return events, nil
```

Keep the root resolver struct:

```go
package graph

type Resolver struct{}
```

- [ ] **Step 5: Run Go tests and build**

Run:

```bash
cd apps/bidding-service
go test ./...
go build ./cmd/server
```

Expected: PASS and build succeeds.

- [ ] **Step 6: Commit bidding GraphQL contract**

```bash
git add apps/bidding-service
git commit -m "feat: add bidding graphql service contract"
```

## Task 6: Supergraph Composition And Router

**Files:**
- Create: `infra/router/subgraphs.yaml`
- Create: `infra/router/router.yaml`
- Create: `infra/router/supergraph.graphql`
- Create: `scripts/compose-supergraph.mjs`
- Modify: `docker-compose.yml`

- [ ] **Step 1: Add composition config**

Create `infra/router/subgraphs.yaml`:

```yaml
subgraphs:
  identity:
    routing_url: http://identity-service:4001/graphql
    schema:
      file: ../../apps/identity-service/schema.graphql
  catalog:
    routing_url: http://catalog-service:4002/graphql
    schema:
      file: ../../apps/catalog-service/schema.graphql
  bidding:
    routing_url: http://bidding-service:4003/query
    schema:
      file: ../../apps/bidding-service/graph/schema.graphqls
```

Create `infra/router/router.yaml`:

```yaml
supergraph:
  listen: 0.0.0.0:4000
  path: /graphql

health_check:
  listen: 0.0.0.0:8088
  path: /health

homepage:
  enabled: false

include_subgraph_errors:
  all: true
```

- [ ] **Step 2: Add composition script**

Create `scripts/compose-supergraph.mjs`:

```js
import { composeServices } from "@apollo/composition";
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const services = [
  ["identity", "http://localhost:4001/graphql", "apps/identity-service/schema.graphql"],
  ["catalog", "http://localhost:4002/graphql", "apps/catalog-service/schema.graphql"],
  ["bidding", "http://localhost:4003/query", "apps/bidding-service/graph/schema.graphqls"]
].map(([name, url, file]) => ({
  name,
  url,
  typeDefs: readFileSync(resolve(file), "utf8")
}));

const result = composeServices(services);
if (result.errors?.length) {
  for (const error of result.errors) console.error(error.message);
  process.exit(1);
}

writeFileSync("infra/router/supergraph.graphql", result.supergraphSdl);
console.log("Wrote infra/router/supergraph.graphql");
```

- [ ] **Step 3: Add Router to Docker Compose**

Append Router service to `docker-compose.yml`:

```yaml
  router:
    image: ghcr.io/apollographql/router:v1.59.0
    command:
      - --config
      - /dist/router.yaml
      - --supergraph
      - /dist/supergraph.graphql
    volumes:
      - ./infra/router:/dist:ro
    ports:
      - "4000:4000"
      - "8088:8088"
    depends_on:
      postgres:
        condition: service_healthy
      redis:
        condition: service_healthy
```

- [ ] **Step 4: Verify supergraph composition**

Run:

```bash
pnpm compose:supergraph
test -s infra/router/supergraph.graphql
```

Expected: command prints `Wrote infra/router/supergraph.graphql`.

- [ ] **Step 5: Commit router composition**

```bash
git add infra/router scripts/compose-supergraph.mjs docker-compose.yml
git commit -m "feat: add supergraph composition and router config"
```

## Task 7: Seed Data And Demo Operations

**Files:**
- Create: `scripts/seed.mjs`
- Create: `docs/product/graphql-contract.md`
- Create: `test/gateway/auction-flow.test.mjs`

- [ ] **Step 1: Add seed script**

Create `scripts/seed.mjs`:

```js
import pg from "pg";
import bcrypt from "bcryptjs";

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL ?? "postgres://auction:auction@localhost:5432/auction_hub" });

await pool.query("BEGIN");
await pool.query("TRUNCATE bidding.bids, bidding.idempotency_keys, catalog.auctions, identity.users RESTART IDENTITY CASCADE");

const sellerPassword = await bcrypt.hash("password", 10);
const bidderPassword = await bcrypt.hash("password", 10);

const seller = await pool.query(
  `INSERT INTO identity.users (email, password_hash, display_name, roles)
   VALUES ('seller@example.com', $1, 'Demo Seller', ARRAY['SELLER'])
   RETURNING id`,
  [sellerPassword]
);
const bidder = await pool.query(
  `INSERT INTO identity.users (email, password_hash, display_name, roles)
   VALUES ('bidder@example.com', $1, 'Demo Bidder', ARRAY['BIDDER'])
   RETURNING id`,
  [bidderPassword]
);

await pool.query(
  `INSERT INTO catalog.auctions (title, description, seller_id, status, starts_at, ends_at, starting_price, min_bid_increment, current_price)
   VALUES ('Senior GraphQL Auction Item', 'Seeded item for federation and realtime demos.', $1, 'OPEN', now() - interval '1 hour', now() + interval '1 day', 100, 10, 100)`,
  [seller.rows[0].id]
);

await pool.query("COMMIT");
await pool.end();

console.log("Seeded seller@example.com, bidder@example.com, and one open auction");
```

- [ ] **Step 2: Add GraphQL operation contract docs**

Create `docs/product/graphql-contract.md`:

```markdown
# GraphQL Contract

## Login

```graphql
mutation Login($input: LoginInput!) {
  login(input: $input)
}
```

## Auction Discovery

```graphql
query Auctions {
  auctionsList(first: 20) {
    id
    status
    currentPrice
    seller { id }
    item { id title }
  }
}
```

## Place Bid

```graphql
mutation PlaceBid($input: PlaceBidInput!) {
  placeBid(input: $input) {
    code
    currentPrice
    minimumNextBid
    bid { id amount accepted createdAt bidder { id } }
  }
}
```
```

- [ ] **Step 3: Add gateway smoke test**

Create `test/gateway/auction-flow.test.mjs`:

```js
import test from "node:test";
import assert from "node:assert/strict";
import { GraphQLClient, gql } from "graphql-request";

const endpoint = process.env.GATEWAY_URL ?? "http://localhost:4000/graphql";

test("gateway exposes auction discovery", async () => {
  const client = new GraphQLClient(endpoint);
  const result = await client.request(gql`
    query Auctions {
      auctionsList(first: 5) {
        id
        currentPrice
        item { title }
      }
    }
  `);
  assert.ok(Array.isArray(result.auctionsList));
});
```

- [ ] **Step 4: Verify seed and gateway test**

Run:

```bash
pnpm seed
pnpm test:gateway
```

Expected: seed prints demo accounts and gateway test passes when services/router are running.

- [ ] **Step 5: Commit seed and contract docs**

```bash
git add scripts/seed.mjs docs/product/graphql-contract.md test/gateway/auction-flow.test.mjs
git commit -m "test: add seed data and gateway smoke test"
```

## Task 8: Concurrent Bid And Subscription Proof Scripts

**Files:**
- Create: `scripts/demo-concurrent-bids.mjs`
- Create: `scripts/demo-subscription.mjs`
- Create: `test/gateway/query-safety.test.mjs`
- Create: `docs/product/learning-lab.md`

- [ ] **Step 1: Add concurrent bid proof script**

Create `scripts/demo-concurrent-bids.mjs`:

```js
import { GraphQLClient, gql } from "graphql-request";
import { randomUUID } from "node:crypto";

const endpoint = process.env.GATEWAY_URL ?? "http://localhost:4000/graphql";
const token = process.env.BIDDER_TOKEN;
const auctionId = process.env.AUCTION_ID;

if (!token || !auctionId) {
  console.error("Set BIDDER_TOKEN and AUCTION_ID");
  process.exit(1);
}

const client = new GraphQLClient(endpoint, { headers: { authorization: `Bearer ${token}` } });

const mutation = gql`
  mutation PlaceBid($input: PlaceBidInput!) {
    placeBid(input: $input) {
      code
      currentPrice
      minimumNextBid
      bid { id amount accepted }
    }
  }
`;

const amounts = [110, 110, 115, 120, 119, 130];
const results = await Promise.all(
  amounts.map((amount) =>
    client.request(mutation, {
      input: { auctionId, amount, idempotencyKey: randomUUID() }
    }).catch((error) => ({ error: error.response?.errors ?? error.message }))
  )
);

console.log(JSON.stringify(results, null, 2));
```

- [ ] **Step 2: Add subscription proof script**

Create `scripts/demo-subscription.mjs`:

```js
import WebSocket from "ws";

const url = process.env.GATEWAY_WS_URL ?? "ws://localhost:4000/graphql";
const auctionId = process.env.AUCTION_ID;

if (!auctionId) {
  console.error("Set AUCTION_ID");
  process.exit(1);
}

const ws = new WebSocket(url, "graphql-transport-ws");

ws.on("open", () => {
  ws.send(JSON.stringify({ type: "connection_init", payload: {} }));
  ws.send(JSON.stringify({
    id: "bidPlaced",
    type: "subscribe",
    payload: {
      query: `subscription BidPlaced($auctionId: ID!) { bidPlaced(auctionId: $auctionId) { auctionId bidId bidderId amount createdAt } }`,
      variables: { auctionId }
    }
  }));
});

ws.on("message", (message) => {
  console.log(message.toString());
});
```

- [ ] **Step 3: Add learning lab docs**

Create `test/gateway/query-safety.test.mjs`:

```js
import test from "node:test";
import assert from "node:assert/strict";
import { GraphQLClient, gql } from "graphql-request";

const endpoint = process.env.GATEWAY_URL ?? "http://localhost:4000/graphql";

test("gateway rejects overly deep auction query", async () => {
  const client = new GraphQLClient(endpoint);
  await assert.rejects(
    () => client.request(gql`
      query TooDeep {
        auctionsList(first: 1) {
          item {
            seller {
              id
              displayName
              roles
            }
          }
          seller {
            id
            displayName
            roles
          }
        }
      }
    `),
    /QUERY_TOO_COMPLEX|maximum operation depth|complexity/i
  );
});
```

Create `docs/product/learning-lab.md`:

```markdown
# Learning Lab Proofs

## Federation

Run `pnpm compose:supergraph` and inspect `infra/router/supergraph.graphql`. Cross-subgraph queries should resolve `Auction.seller`, `Auction.currentWinner`, `Bid.bidder`, and `Bid.auction` through entity references.

## DataLoader

Run `pnpm --filter @auction/catalog-service test -- dataloaders.spec.ts`. The test proves repeated seller references batch into one lookup call.

## Realtime

Run `pnpm demo:subscription` in one terminal and `pnpm demo:concurrent-bids` in another. Accepted bids publish Redis-backed events.

## Concurrency

Run `pnpm demo:concurrent-bids`. The output must show stale bids rejected with `BID_TOO_LOW` and only valid increments accepted.

## Query Safety

Run `node --test test/gateway/query-safety.test.mjs`. The test sends a nested operation deeper than the configured limit and expects a GraphQL error containing `QUERY_TOO_COMPLEX`, `maximum operation depth`, or `complexity`.
```

- [ ] **Step 4: Verify scripts parse**

Run:

```bash
node --check scripts/demo-concurrent-bids.mjs
node --check scripts/demo-subscription.mjs
node --test test/gateway/query-safety.test.mjs
```

Expected: script syntax checks exit with status 0 and query safety test passes when services and Router are running.

- [ ] **Step 5: Commit proof scripts**

```bash
git add scripts/demo-concurrent-bids.mjs scripts/demo-subscription.mjs test/gateway/query-safety.test.mjs docs/product/learning-lab.md
git commit -m "docs: add senior graphql proof scripts"
```

## Task 9: Final Verification And Harness Records

**Files:**
- Modify: `docs/product/learning-lab.md`
- Modify: `docs/product/graphql-contract.md`

- [ ] **Step 1: Run full local validation**

Run:

```bash
docker compose up -d postgres redis
pnpm install
pnpm test
cd apps/bidding-service && go test ./...
```

Expected: all tests pass.

- [ ] **Step 2: Run service-level smoke checks**

Start services in separate terminals:

```bash
DATABASE_URL=postgres://auction:auction@localhost:5432/auction_hub JWT_SECRET=dev-only-change-me pnpm dev:identity
DATABASE_URL=postgres://auction:auction@localhost:5432/auction_hub JWT_SECRET=dev-only-change-me pnpm dev:catalog
cd apps/bidding-service && DATABASE_URL=postgres://auction:auction@localhost:5432/auction_hub REDIS_URL=redis://localhost:6379 go run ./cmd/server
```

Then run:

```bash
curl http://localhost:4001/health
curl http://localhost:4002/health
curl http://localhost:4003/health
```

Expected: each endpoint returns JSON with `status: "ok"`.

- [ ] **Step 3: Compose and run Router**

Run:

```bash
pnpm compose:supergraph
docker compose up -d router
curl http://localhost:8088/health
```

Expected: Router health endpoint returns success.

- [ ] **Step 4: Run seed and gateway test**

Run:

```bash
pnpm seed
pnpm test:gateway
```

Expected: gateway auction discovery test passes.

- [ ] **Step 5: Update learning docs with actual command output**

Append a `Validation Evidence` section to `docs/product/learning-lab.md`:

```markdown
## Validation Evidence

- `pnpm test`: passing
- `go test ./apps/bidding-service/...`: passing
- `pnpm compose:supergraph`: passing
- `pnpm test:gateway`: passing with services and Router running
- `pnpm demo:concurrent-bids`: stale bids rejected and valid increments accepted
- `pnpm demo:subscription`: accepted bid events observed
```

- [ ] **Step 6: Record Harness story proof**

Run:

```bash
scripts/harness story add --id GQL-AUCTION-P1 --title "Phase 1 federated auction API" --lane high-risk
scripts/harness story update --id GQL-AUCTION-P1 --status validated
```

Expected: Harness records the story and status.

- [ ] **Step 7: Commit final validation docs**

```bash
git add docs/product/learning-lab.md docs/product/graphql-contract.md
git commit -m "docs: record phase 1 validation evidence"
```

## Execution Notes

- Start by checking the current git status. The repo began with many Harness files untracked; do not delete or revert user-owned files.
- If `pnpm install` or `go get` fails because of network sandboxing, rerun the same command with escalated permissions.
- If Apollo Federation decorators or gqlgen Federation generation differ from the snippets above, keep the GraphQL contract and tests stable, then adapt framework-specific syntax in the smallest possible patch.
- Do not add a polished UI in this phase. Use GraphQL operations, gateway tests, and proof scripts as the product surface.

## Plan Self-Review

Spec coverage:

- Federation: Tasks 2, 3, 5, and 6.
- NestJS Identity/Catalog: Tasks 2 and 3.
- Go gqlgen Bidding: Tasks 4 and 5.
- Postgres schemas and Redis: Tasks 1, 4, and 8.
- JWT auth and roles: Task 2, with Catalog/Bidding auth context integration in Tasks 3 and 5.
- Cursor pagination: Tasks 3 and 4.
- DataLoader proof: Task 3.
- Concurrent bid and idempotency foundations: Tasks 4, 5, and 8.
- Subscriptions: Tasks 5 and 8.
- Docker Compose, health, logs, docs, and validation: Tasks 1, 6, 8, and 9.

Known implementation risk:

- Task 5 requires adapting generated gqlgen resolver method signatures after generation, because gqlgen writes exact resolver interfaces from the schema.
- Query depth/complexity enforcement is represented as a proof requirement. During execution, implement it with `graphql-depth-limit` for NestJS subgraphs and a gqlgen operation complexity hook for the Go subgraph, then add the malicious-query test named in Task 8.
