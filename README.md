# Real-time Digital Auction Hub

Study project for building senior-level engineering judgment around distributed GraphQL systems.

This project is not a CRUD demo. It is designed to force the hard parts of real GraphQL backend work into a small, inspectable system: Apollo Federation, polyglot services, realtime subscriptions, authorization, N+1 prevention, cursor pagination, concurrency correctness, query safety, and proof-driven validation.

It also studies agentic development control: how to turn a vague engineering goal into product docs, story packets, validation proof, and durable decisions before implementation. The Harness workflow in this repository is based on the ideas from [hoangnb24/harness-experimental](https://github.com/hoangnb24/harness-experimental), which describes a repository-level operating harness for Claude Code, Codex, Cursor, and other coding agents.

## Purpose

The purpose of this repository is to help a software engineer learn GraphQL deeply enough to reason like a senior engineer:

- Design bounded subgraphs instead of one oversized schema.
- Understand how a supergraph resolves cross-service data.
- Prevent N+1 database and network behavior.
- Handle realtime events without relying on in-memory Pub/Sub.
- Protect the graph from unsafe operations.
- Prove bid correctness under concurrent writes.
- Keep product docs, stories, and validation evidence current through Harness.
- Practice agent-assisted development with explicit brainstorming, planning, stories, and proof gates.

## Study Tracks

This repository has two study tracks:

1. **GraphQL senior backend engineering**: federation, subgraphs, subscriptions, DataLoader, query safety, auth, pagination, and concurrent bidding.
2. **Agentic software development control**: Harness docs, story slicing, validation matrices, durable decisions, and Superpowers-style brainstorming before implementation.

The project intentionally treats process as part of the engineering artifact. The app is what users would touch; the Harness is what agents and maintainers use to steer the work.

Phase 1 is API/backend-first, but we have fully implemented a stunning, high-fidelity React Vite frontend dashboard with a built-in gateway concurrency simulator. The public product surfaces are the public GraphQL federated Gateway, the automated testing suites, and the gorgeous browser dashboard.

## Project Shape

```text
React Frontend Dashboard (Port 5173)
  -> Apollo Router (Port 4000)
      -> Identity Service (NestJS, Port 4001)
      -> Catalog Service (NestJS, Port 4002)
      -> Bidding Service (Go + gqlgen, Port 4003)
          -> Postgres (Port 5444)
          -> Redis (Port 6380)
```

## Repository Structure

All application source code, services, and their config files (such as `package.json`, `tsconfig.json`, `nest-cli.json`, etc.) live strictly inside the `src/` directory to keep the workspace root clean and unified. The frontend lives in the `/web` directory:

```text
GraphQL-Real-time-Digital-Auction-Hub/
  ├── docs/                     # Specifications, coding standards, stories, and decisions
  ├── web/                      # React + TypeScript + Apollo Client Frontend Dashboard
  └── src/                      # Monorepo container
      ├── docker-compose.dev.yml # Development dependencies (Postgres 16, Redis 7)
      ├── package.json          # Root dependency registry & run scripts
      ├── nest-cli.json         # NestJS CLI Monorepo config (identity, catalog, shared)
      ├── tsconfig.json         # TS config mapping '@auction/shared' -> 'src/shared'
      ├── shared/               # Shared NestJS Database module & SnakeNamingStrategy
      ├── identity/             # Identity Subgraph service (NestJS app)
      ├── catalog/              # Catalog Subgraph service (NestJS app)
      └── bidding/              # Bidding Subgraph service (Go Clean Architecture app)
```

## Core Domains

- **Identity**: users, login, JWT claims, roles, email privacy, federated `User`.
- **Catalog**: auction items, auction lifecycle, seller references, discovery, DataLoader proof.
- **Bidding**: bid placement, transaction-safe winner updates, idempotency, bid history, Redis-backed subscriptions.
- **Supergraph**: Apollo Router composition, gateway tests, query safety, demo operations.

## Technology

| Area | Choice | Reason |
| --- | --- | --- |
| Supergraph | Apollo Router | Production-shaped federation entrypoint. |
| Identity | NestJS + Apollo Federation | Strong module structure for auth and role policy. |
| Catalog | NestJS + Apollo Federation | Good fit for schema/resolver structure and DataLoader learning. |
| Bidding | Go + gqlgen | Makes concurrency, transaction, and realtime correctness explicit. |
| Database | PostgreSQL | Source of truth for users, auctions, bids, and bid state. |
| Realtime/cache support | Redis | Pub/Sub, idempotency support, rate-limit/cache support. |
| Local runtime | Docker Compose | Repeatable local infrastructure. |
| Validation | Jest, Go test, Node test, demo scripts | Proof artifacts for each senior GraphQL concept. |

## Harness Workflow

This repo uses Harness. Work should move through:

1. Product docs in `docs/product/`.
2. Stories in `docs/stories/`.
3. Durable decisions in `docs/decisions/` when direction changes.
4. Validation evidence in story packets and learning docs.
5. Harness durable records through `scripts/harness`.

For brainstorming and scope shaping, use the Superpowers brainstorming workflow before turning broad ideas into implementation plans. The expected flow is:

```text
idea
  -> brainstorming
  -> design spec
  -> implementation plan
  -> epic/story packets
  -> task execution
  -> validation evidence
```

Before implementation, read:

- `AGENTS.md`
- `docs/HARNESS.md`
- `docs/FEATURE_INTAKE.md`
- `docs/ARCHITECTURE.md`
- `docs/CONTEXT_RULES.md`
- `docs/stories/epics/E01-federated-auction-api/README.md`
- `docs/superpowers/plans/2026-05-28-real-time-digital-auction-hub.md`

## Current Planning Artifacts

- Design spec: `docs/superpowers/specs/2026-05-28-real-time-digital-auction-hub-design.md`
- Implementation plan: `docs/superpowers/plans/2026-05-28-real-time-digital-auction-hub.md`
- Phase 1 epic: `docs/stories/epics/E01-federated-auction-api/README.md`
- NestJS standards: `docs/standards/nestjs.md`
- Go standards: `docs/standards/golang.md`

## Phase 1 Definition Of Done

- Federation composes successfully.
- Identity, Catalog, and Bidding services run locally.
- JWT auth and role checks work.
- Auction discovery works through the supergraph.
- Bid placement is transaction-safe.
- Bid history uses cursor pagination.
- Subscriptions use Redis-backed Pub/Sub.
- DataLoader proof shows batched loading.
- Query safety proof rejects unsafe deep/complex operations.
- Concurrent bid demo proves stale bids are rejected.
- Learning docs explain what each proof demonstrates.
