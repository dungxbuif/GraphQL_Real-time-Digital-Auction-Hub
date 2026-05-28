# Documentation Map

This directory holds the project harness, product contract, story packets, architecture rules, and engineering standards for the Real-time Digital Auction Hub.

## Main Files

- `HARNESS.md`: how humans and agents collaborate.
- `FEATURE_INTAKE.md`: how prompts become tiny, normal, or high-risk work.
- `ARCHITECTURE.md`: architecture discovery and boundary rules.
- `TEST_MATRIX.md`: legacy proof map; current proof status is queried with
  `scripts/harness query matrix`.
- `HARNESS_BACKLOG.md`: legacy improvement list; current improvement records
  are stored with `scripts/harness backlog`.
- `GLOSSARY.md`: shared terms.
- `standards/`: coding standards for NestJS and Go services.

## Folders

- `product/`: current product truth for the GraphQL auction API.
- `stories/`: feature packets and backlog, including the active Phase 1 epic.
- `decisions/`: durable decisions and tradeoffs.
- `standards/`: project coding standards and service-boundary guidelines.
- `demo/`: concrete walkthroughs that show how the harness transforms input
  into agent-ready work.
- `templates/`: reusable spec-intake, story, plan, decision, and validation
  formats.

## Current State

The project has an accepted design spec, implementation plan, and Phase 1 epic. Application code is not implemented yet. Current source-of-truth files:

- `../README.md`
- `ARCHITECTURE.md`
- `product/`
- `stories/epics/E01-federated-auction-api/`
- `standards/`
- `superpowers/specs/2026-05-28-real-time-digital-auction-hub-design.md`
- `superpowers/plans/2026-05-28-real-time-digital-auction-hub.md`
