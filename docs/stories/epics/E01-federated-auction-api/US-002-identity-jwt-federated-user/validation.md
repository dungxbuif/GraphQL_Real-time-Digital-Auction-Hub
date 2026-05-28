# Validation

## Proof Strategy

Identity is valid when auth policy tests pass, the service builds, the database migration creates `identity.users`, and GraphQL operations can issue and consume JWTs.

## Test Plan

| Layer | Cases |
| --- | --- |
| Unit | `canViewEmail` allows self/admin and denies unrelated users. |
| Integration | Repository creates and finds users in Postgres. |
| E2E | `register`, `login`, and `me` work through the Identity GraphQL endpoint. |
| Platform | `/health` returns ok. |
| Performance | Not required for this story. |
| Logs/Audit | Structured request log contains request id and action. |

## Fixtures

- `bidder@example.com` with role `BIDDER`.
- `seller@example.com` with role `SELLER`.
- `admin@example.com` with role `ADMIN`.

## Commands

```text
DATABASE_URL=postgres://auction:auction@localhost:5432/auction_hub JWT_SECRET=dev-only-change-me pnpm --filter @auction/identity-service build
DATABASE_URL=postgres://auction:auction@localhost:5432/auction_hub JWT_SECRET=dev-only-change-me pnpm --filter @auction/identity-service test
curl http://localhost:4001/health
```

## Acceptance Evidence

Add results after verification.
