# Overview

## Current Behavior

No application service exists. There is no user model, login, JWT issuance, role model, email privacy policy, or federated `User` entity.

## Target Behavior

Identity Service runs as a NestJS Apollo Federation subgraph. It supports user registration, login, JWT issuance, `me`, role claims, strict email privacy, and federated `User @key(fields: "id")` resolution.

## Affected Users

- Bidder.
- Seller.
- Admin.
- Future GraphQL client developers.

## Affected Product Docs

- `docs/product/graphql-contract.md`
- `docs/product/learning-lab.md`
- `docs/superpowers/specs/2026-05-28-real-time-digital-auction-hub-design.md`

## Non-Goals

- OAuth, refresh tokens, password reset, email verification, or production identity provider integration.
- Browser login UI.
- Multi-tenant organization membership.
