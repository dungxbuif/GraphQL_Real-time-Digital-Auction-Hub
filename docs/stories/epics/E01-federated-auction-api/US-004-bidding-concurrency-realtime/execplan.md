# Exec Plan

## Goal

Build the Go gqlgen Bidding subgraph with bid validation, cursor pagination, idempotency foundation, Redis Pub/Sub, and transaction-safe bid acceptance.

## Scope

In scope:

- Go module.
- gqlgen schema and generated server.
- Bid validation unit tests.
- Cursor pagination unit tests.
- Postgres migration for bidding tables.
- Redis Pub/Sub wrapper.
- `placeBid`, `auctionBidHistory`, and `bidPlaced` GraphQL contract.
- Concurrent bid demo script support.

Out of scope:

- Payment settlement.
- Multi-region consistency.
- Separate physical database per service.

## Risk Classification

Risk flags:

- Auth.
- Authorization.
- Data model.
- External systems.
- Public contracts.
- Multi-domain.
- Weak proof.

Hard gates:

- Auth.
- Authorization.
- Data model.
- External provider behavior through Redis.

## Work Phases

1. Add Go module and cursor tests.
2. Add bid validation tests and implementation.
3. Add auth, Postgres, and Redis primitives.
4. Add gqlgen schema and generated server.
5. Implement resolver bodies without panics.
6. Add transaction-backed `placeBid`.
7. Add bid history pagination.
8. Add Redis-backed subscription.
9. Run Go tests and demo scripts.

## Stop Conditions

Pause for human confirmation if:

- Bid winner source of truth moves out of Postgres.
- Idempotency semantics change.
- Bid increment rules change.
- Redis is removed from baseline.
