# Validation

## Proof Strategy

Bidding is valid when unit tests prove bid rules and cursor encoding, integration tests prove transaction behavior against Postgres/Redis, concurrent bid scripts show stale bids rejected, and subscription demo receives accepted bid events.

## Test Plan

| Layer | Cases |
| --- | --- |
| Unit | `ValidateBid` rejects low bids and accepts minimum increment; cursor round-trip works. |
| Integration | `placeBid` locks bid state, accepts only valid bids, and stores idempotency result. |
| E2E | Gateway mutation returns accepted bid or typed rejection. |
| Platform | `/health` returns ok; Redis publish succeeds after accepted bid. |
| Performance | Concurrent bid script completes without accepting stale bids. |
| Logs/Audit | Bid attempts log auction id, user id, amount, outcome, and duration. |

## Fixtures

- One open auction with `startingPrice=100` and `minBidIncrement=10`.
- One bidder JWT.
- Reused idempotency key for duplicate submission proof.

## Commands

```text
cd apps/bidding-service && go test ./...
pnpm demo:concurrent-bids
pnpm demo:subscription
curl http://localhost:4003/health
```

## Acceptance Evidence

Add results after verification.
