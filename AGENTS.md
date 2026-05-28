# Agent Instructions

Add project-specific agent instructions here.

## Project Direction

This repository is the Real-time Digital Auction Hub: a backend-first GraphQL learning lab for Apollo Federation, NestJS subgraphs, Go gqlgen bidding, Postgres, Redis, subscriptions, DataLoader, authorization, cursor pagination, and concurrency proof.

Before implementation work, read the active epic and standards:

- `docs/stories/epics/E01-federated-auction-api/README.md`
- `docs/standards/nestjs.md` for Identity or Catalog work
- `docs/standards/golang.md` for Bidding work

Do not add a polished browser UI in Phase 1 unless a later story explicitly changes scope.

Note: All application source code, services (`identity`, `catalog`, `shared`, `bidding`), and their configuration files (such as `package.json`, `tsconfig.json`, `nest-cli.json`, etc.) live inside the `src/` directory.

<!-- HARNESS:BEGIN -->
## Harness

This repo uses Harness. Before work, read:

- `README.md`
- `docs/HARNESS.md`
- `docs/FEATURE_INTAKE.md`
- `docs/ARCHITECTURE.md`
- `docs/CONTEXT_RULES.md`
- `scripts/harness query matrix`

Use the Rust Harness CLI as the main operational tool. Run it through the
stable repo-local entrypoint `scripts/harness`, which uses the prebuilt Rust
binary at `scripts/bin/harness-cli` in installed projects.
<!-- HARNESS:END -->
