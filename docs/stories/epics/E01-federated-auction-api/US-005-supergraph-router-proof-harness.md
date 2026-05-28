# US-005 Supergraph Router And Proof Harness

## Status

planned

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

Add commands and output after validation exists.
