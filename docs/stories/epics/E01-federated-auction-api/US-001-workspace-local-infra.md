# US-001 Workspace And Local Infrastructure

## Status

planned

## Lane

normal

## Product Contract

The repository provides a runnable local foundation for the auction learning lab: pnpm workspace, TypeScript base config, Docker Compose for Postgres and Redis, service-owned Postgres schemas, environment documentation, and a short product overview.

## Relevant Product Docs

- `docs/product/overview.md`
- `docs/superpowers/plans/2026-05-28-real-time-digital-auction-hub.md`

## Acceptance Criteria

- Root `package.json`, `pnpm-workspace.yaml`, and `tsconfig.base.json` exist.
- `.env.example` documents Postgres, Redis, JWT, and service port variables.
- Docker Compose starts Postgres 16 and Redis 7 locally.
- Postgres initialization creates `identity`, `catalog`, and `bidding` schemas.
- `.gitignore` excludes `.env`, `.superpowers/`, dependency folders, build output, coverage, and logs.
- `docs/product/overview.md` states that Phase 1 is backend/API-first and has no polished browser UI.

## Design Notes

- Commands: `docker compose up -d postgres redis`, `docker compose ps`.
- Tables: no domain tables yet; only schemas and extension setup.
- Domain rules: each service owns its schema boundary even though Postgres is one shared instance.
- UI surfaces: none.

## Validation

| Layer | Expected proof |
| --- | --- |
| Unit | Not required for scaffolding. |
| Integration | `docker compose up -d postgres redis` starts both dependencies. |
| E2E | Not required. |
| Platform | `docker compose ps` shows Postgres and Redis healthy. |
| Release | Commit contains only workspace, infra, and overview files. |

## Harness Delta

Add this story to the durable Harness story matrix with lane `normal`.

## Evidence

Add commands and output after validation exists.
