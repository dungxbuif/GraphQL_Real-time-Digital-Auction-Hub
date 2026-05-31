# US-005 Supergraph Router And Proof Harness

## Status

implemented

## Lane

high-risk

## Product Contract

The three subgraphs compose into one Apollo Router supergraph. Demo users and auctions can be seeded. Gateway tests, query safety tests, concurrent bid scripts, subscription scripts, and learning docs prove the senior GraphQL concepts claimed by Phase 1.

## Relevant Product Docs

- `docs/product/graphql-contract.md`
- `docs/product/learning-lab.md`
- `docs/superpowers/specs/2026-05-28-real-time-digital-auction-hub-design.md`

## Acceptance Criteria

- `pnpm compose:supergraph` writes `infra/router/supergraph.graphql`.
- Apollo Router starts from local config and supergraph SDL.
- Gateway health check succeeds.
- `pnpm seed` creates demo seller, bidder, and one open auction.
- Gateway auction discovery test passes.
- Query safety test rejects an overly deep or overly complex operation.
- Concurrent bid demo shows stale bids rejected and valid increments accepted.
- Subscription demo receives accepted bid events.
- `docs/product/learning-lab.md` records proof commands and validation evidence.

## Design Notes

- Commands: `pnpm compose:supergraph`, `docker compose up -d router`, `pnpm seed`, `pnpm test:gateway`.
- Queries: gateway auction discovery, malicious/deep query safety test.
- API: composed federated GraphQL endpoint at `/graphql`.
- Tables: uses all service-owned schemas seeded by scripts.
- Domain rules: Router is an entrypoint, not business logic owner.
- UI surfaces: GraphQL operations and scripts only.

## Validation

| Layer | Expected proof |
| --- | --- |
| Unit | Covered by service stories. |
| Integration | Supergraph composition succeeds. |
| E2E | Gateway auction flow and query safety tests pass. |
| Platform | Router health endpoint succeeds. |
| Release | Learning docs contain validation evidence. |

## Harness Delta

Add this story to the durable Harness story matrix with lane `high-risk`; mark it validated only after all proof commands have evidence.

## Evidence

### E2E Gateway & Query Safety Proof

```bash
bun run test:gateway
```

```text
$ bun run seed && bun test test/gateway
$ node scripts/seed.mjs
Connecting to the database for rich dynamic seeding...
Ensuring schemas exist...
Ensuring bidding tables exist...
Ensuring identity and catalog tables exist...
Wiping existing data...
Generating default password hash...
Seeding dynamic users...
Seeding dynamic auctions...
Seeding organic bidding histories...
Database enriched successfully with ultra-rich organic simulated bidding histories using lists, loops, and random numbers!
bun test v1.3.14 (0d9b296a)

test/gateway/auction-flow.test.mjs:
(pass) E2E Auction Flow via Apollo Router > 1. Discover starting auction details [51.32ms]
(pass) E2E Auction Flow via Apollo Router > 2. Authenticate test bidder [79.31ms]
(pass) E2E Auction Flow via Apollo Router > 3. Place valid bid under transaction and retrieve bid history [71.81ms]

test/gateway/query-safety.test.mjs:
(pass) Query Safety Depth Limit Validation > 1. Accept a query with valid depth (<= 5) [10.35ms]
(pass) Query Safety Depth Limit Validation > 2. Reject a nested query exceeding maximum depth (> 5) [4.73ms]

 5 pass
 0 fail
 23 expect() calls
Ran 5 tests across 2 files. [233.00ms]
```

