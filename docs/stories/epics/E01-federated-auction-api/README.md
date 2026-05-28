# E01 Federated Auction API

## Status

planned

## Goal

Deliver Phase 1 of the Real-time Digital Auction Hub as a backend-first GraphQL learning lab. The epic proves Apollo Federation, NestJS subgraphs, a Go gqlgen subgraph, JWT authorization, cursor pagination, DataLoader batching, Redis-backed subscriptions, bid concurrency correctness, and runnable validation evidence.

## Source Material

- `docs/superpowers/specs/2026-05-28-real-time-digital-auction-hub-design.md`
- `docs/superpowers/plans/2026-05-28-real-time-digital-auction-hub.md`

## Product Docs

- `docs/product/overview.md`
- `docs/product/graphql-contract.md`
- `docs/product/learning-lab.md`

## Stories

| Story | Title | Lane | Status | Purpose |
| --- | --- | --- | --- | --- |
| US-001 | Workspace and local infrastructure | normal | planned | Establish monorepo tooling, Docker Compose, Postgres schemas, Redis, and baseline product overview. |
| US-002 | Identity JWT federated user | high-risk | planned | Implement registration, login, JWT claims, roles, email privacy, and federated `User`. |
| US-003 | Catalog auctions and DataLoader | high-risk | planned | Implement auction discovery, cursor pagination, seller references, and DataLoader batching proof. |
| US-004 | Bidding concurrency and realtime | high-risk | planned | Implement Go bidding service, bid transaction rules, idempotency, bid history, and Redis-backed subscription. |
| US-005 | Supergraph router and proof harness | high-risk | planned | Compose subgraphs, run Apollo Router, seed data, gateway tests, concurrent bid demo, subscription demo, and learning docs. |

## Done Criteria

- All five stories are validated.
- `pnpm test`, Go tests, supergraph composition, gateway smoke tests, concurrent bid demo, and subscription demo have recorded evidence.
- Learning docs explain what each advanced GraphQL concept proves.
- No polished browser UI is introduced in Phase 1.
