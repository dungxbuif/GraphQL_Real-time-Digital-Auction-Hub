# US-003 Catalog Auctions And DataLoader

## Status

planned

## Lane

high-risk

## Product Contract

Catalog Service owns auction item and auction metadata. It exposes auction discovery, auction detail, seller references, cursor pagination helpers, and DataLoader batching proof for relationship/entity resolution paths that would otherwise create N+1 behavior.

## Relevant Product Docs

- `docs/product/graphql-contract.md`
- `docs/product/learning-lab.md`
- `docs/superpowers/specs/2026-05-28-real-time-digital-auction-hub-design.md`

## Acceptance Criteria

- Catalog runs as a NestJS Apollo Federation subgraph.
- Catalog owns `Auction @key(fields: "id")` and `AuctionItem @key(fields: "id")`.
- `auctionsList(first)` returns open auctions ordered by `created_at desc, id desc`.
- Auction seller/current winner are exposed as federated `User` references.
- Cursor helper tests prove `(createdAt, id)` cursor round-trip.
- DataLoader batching test proves repeated seller references batch into one lookup call.
- Catalog schema and database table/indexes are compatible with Bidding updates to `current_price`, `current_winner_id`, and `bid_count`.

## Design Notes

- Commands: `pnpm --filter @auction/catalog-service build`, `pnpm --filter @auction/catalog-service test`.
- Queries: `auctionsList(first)`.
- API: Federation entity references to `User`.
- Tables: `catalog.auctions`.
- Domain rules: status controls discovery; Phase 1 uses `OPEN` seed auctions.
- UI surfaces: none.

## Validation

| Layer | Expected proof |
| --- | --- |
| Unit | Cursor and DataLoader tests pass. |
| Integration | Repository can create/list auctions against Postgres. |
| E2E | Gateway can query auction discovery after Router composition. |
| Platform | `/health` returns ok. |
| Release | Learning docs include DataLoader proof command. |

## Harness Delta

Add this story to the durable Harness story matrix with lane `high-risk`.

## Evidence

Add commands and output after validation exists.
