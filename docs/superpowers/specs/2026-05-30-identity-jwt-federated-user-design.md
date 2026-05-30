# Design Spec: US-002 Identity JWT Federated User

## Status
- **Date:** 2026-05-30
- **Status:** Draft (Approved by User)

## Context
Implementation of the Identity service as an Apollo Federation subgraph. This service manages users, authentication via JWT, and provides the base `User` entity for the federated graph.

## Architecture

### Framework & Libraries
- **Platform:** NestJS (Application `identity` in monorepo)
- **GraphQL:** `@nestjs/graphql`, `@nestjs/apollo`, `@apollo/subgraph` (Code-First)
- **Database:** PostgreSQL with TypeORM (`@nestjs/typeorm`)
- **Auth:** `jsonwebtoken` (Manual management), `bcrypt` (Password hashing)

### Subgraph Schema (Code-First)
- **Types:**
    - `User`: Federated entity with `@key(fields: "id")`.
        - `id: ID!`
        - `email: String` (Sensitive: null if not owner/admin)
        - `displayName: String!`
        - `roles: [UserRole!]!`
        - `createdAt: String!`
    - `AuthPayload`:
        - `accessToken: String!`
        - `user: User!`
- **Enums:**
    - `UserRole`: `BIDDER`, `SELLER`, `ADMIN`
- **Mutations:**
    - `register(input: RegisterInput!): AuthPayload!`
    - `login(input: LoginInput!): AuthPayload!`
- **Queries:**
    - `me: User` (Returns current authenticated user)

### Authentication Flow
1.  **Register:** Hash password with `bcrypt`, save to `identity.users`, issue JWT.
2.  **Login:** Verify email exists, compare hashes, issue JWT.
3.  **JWT Claims:**
    - `sub`: User UUID
    - `email`: User email
    - `roles`: Array of strings
4.  **Authorization:**
    - `GqlAuthGuard`: Extracts JWT from `Authorization: Bearer <token>` header, verifies it, and attaches user payload to `context.req.user`.

### Data Model (`identity.users`)
- `id`: UUID (Primary Key)
- `email`: TEXT (Unique, Indexed)
- `password_hash`: TEXT
- `display_name`: TEXT
- `roles`: TEXT[] (Default: `['BIDDER']`)
- `created_at`: TIMESTAMPTZ (Default: `now()`)

## Verification Strategy

### Unit Tests
- `AuthService`: Password hashing, JWT issuance.
- `UserService`: CRUD operations, role management.

### E2E / Integration Tests
- `register` mutation creates user and returns token.
- `login` mutation returns token for valid credentials.
- `me` query returns user info when token is provided.
- `me` query returns null/error when token is missing or invalid.
- Federated `_entities` query resolves `User` by ID.
- Email privacy check: Verify `email` is null when queried as a different user (if applicable in federation context).

## Success Criteria
1. Identity service runs and passes GraphQL health check.
2. Users can register and login.
3. Valid JWTs are issued and accepted for authenticated queries.
4. `User` entity is resolvable via Apollo Federation `_entities` query.
