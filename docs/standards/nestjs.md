# NestJS Coding Standards

Use these standards for `identity-service` and `catalog-service`.

## Service Boundaries

- A NestJS service owns one GraphQL subgraph and one domain boundary.
- Do not import code from another service. Cross-service relationships go through federation references and GraphQL contracts.
- Keep domain rules out of resolvers. Resolvers adapt GraphQL input/output; application/domain services enforce behavior.
- Keep database access behind repositories.

## Module Shape

Prefer this structure inside each service:

```text
src/
  main.ts
  app.module.ts
  graphql/
    context.ts
    schema.ts
    pagination.ts
  <domain>/
    <domain>.model.ts
    <domain>.repository.ts
    <domain>.resolver.ts
    <domain>.service.ts
  auth/
    jwt.service.ts
    roles.guard.ts
  health.controller.ts
```

Use smaller files when responsibilities split naturally. A resolver that contains validation, SQL, mapping, and authorization is doing too much.

## GraphQL

- Use Apollo Federation v2.
- Entity ownership must be explicit with `@key`.
- A service may return references to foreign entities but must not fetch another service's database tables.
- GraphQL field names are product contracts. Rename only through a story and update `docs/product/graphql-contract.md`.
- Use typed input classes for mutations.
- Return typed business errors where the contract requires them; do not rely on generic string failures for expected user errors.

## Auth And Authorization

- Parse JWT once at the GraphQL boundary and store verified claims in context.
- Context should expose `userId`, `roles`, and `requestId`; avoid passing raw tokens into domain code.
- Role checks belong in guards/policy helpers or application services.
- Sensitive fields such as `User.email` must be denied or returned as `null` unless the requester is allowed.
- Never trust client-provided user ids for ownership decisions when JWT claims are available.

## Data Access

- Use repositories for SQL.
- Database tables and column names must strictly use `snake_case`. Enforce this in NestJS by using the custom `SnakeNamingStrategy` from `@auction/shared`.
- Parse and map database rows before returning domain/application objects.
- Keep schema ownership clear: Identity uses `identity.*`, Catalog uses `catalog.*`.
- Add indexes with the query they support in mind.
- Do not build SQL by concatenating untrusted strings.

## DataLoader

- Use DataLoader per request context, not as a global singleton.
- Batch by stable ids.
- Preserve result ordering to match requested keys.
- Add tests or instrumentation that prove batching behavior for N+1-sensitive paths.

## Validation

- Validate unknown input at boundaries.
- Clamp pagination `first` values to a maximum.
- Cursor decoding must fail closed with `INVALID_CURSOR`.
- Query depth/complexity protection must be covered by a test before marking query safety complete.

## Logging

Emit structured logs with:

- `timestamp`
- `level`
- `request_id`
- `user_id` when known
- `action`
- `duration_ms`
- `status`
- `message`

Do not log passwords, JWTs, password hashes, or raw authorization headers.

## Tests

- Unit test policy helpers, cursor helpers, and mappers.
- Integration test repositories against Postgres when behavior depends on SQL.
- Gateway behavior belongs in gateway tests, not service unit tests.
- A story is not complete until its validation commands are recorded in the story evidence.
