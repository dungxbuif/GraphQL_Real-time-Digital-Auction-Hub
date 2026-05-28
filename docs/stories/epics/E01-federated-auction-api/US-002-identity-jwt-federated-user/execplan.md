# Exec Plan

## Goal

Build the Identity subgraph with JWT authentication, role claims, email privacy, and federated `User` resolution.

## Scope

In scope:

- NestJS service package and service entrypoint.
- JWT service.
- Role and email privacy policy.
- User repository and migration.
- `register`, `login`, and `me`.
- Federated `User`.
- Health endpoint.
- Unit tests for auth policy.

Out of scope:

- OAuth.
- Refresh tokens.
- Browser UI.
- Production password policy.

## Risk Classification

Risk flags:

- Auth.
- Authorization.
- Data model.
- Public contracts.
- Weak proof.

Hard gates:

- Auth.
- Authorization.

## Work Phases

1. Create service package and TypeScript config.
2. Write failing auth policy tests.
3. Implement auth context, roles, and email privacy.
4. Add user model, repository, JWT service, resolver, module, and health endpoint.
5. Build and test the service.
6. Commit service changes.

## Stop Conditions

Pause for human confirmation if:

- Auth model changes from JWT to another mechanism.
- Email privacy behavior changes.
- Role names or role semantics change.
- Service ownership of `User` changes.
