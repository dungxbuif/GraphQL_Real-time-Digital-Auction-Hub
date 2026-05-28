# Design

## Domain Model

`User` is owned by Identity and has `id`, `email`, `displayName`, `roles`, and `createdAt`. Roles are `BIDDER`, `SELLER`, and `ADMIN`. Email is sensitive: only the same user or an admin may see it; other callers receive `null`.

## Application Flow

`register` creates a bidder user with a bcrypt password hash and returns a JWT. `login` verifies email/password and returns a JWT. `me` reads verified claims from GraphQL context and returns the current user. Federated entity resolution loads users by id for other subgraphs.

## Interface Contract

GraphQL operations:

- `register(input)`
- `login(input)`
- `me`

Federation:

- `User @key(fields: "id")`

Errors:

- `UNAUTHENTICATED`
- `FORBIDDEN`

## Data Model

Table: `identity.users`

Columns:

- `id uuid primary key`
- `email text unique not null`
- `password_hash text not null`
- `display_name text not null`
- `roles text[] not null`
- `created_at timestamptz not null`

## UI / Platform Impact

No UI. The surface is GraphQL operations and a `/health` endpoint.

## Observability

The service should emit structured logs with request id, user id when known, action, duration, status, and message. Health endpoint returns `{ "status": "ok", "service": "identity" }`.

## Alternatives Considered

1. Mock auth headers: rejected because Phase 1 explicitly needs serious JWT dev auth.
2. External identity provider: rejected because it distracts from GraphQL learning.
