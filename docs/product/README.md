# Product Docs

This directory contains the current product contract for the Real-time Digital Auction Hub.

When a user provides a project spec, derive smaller product contract files here
instead of keeping one large spec as the living plan. Name files by the product
domains that actually exist in that spec, for example `overview.md`,
`billing.md`, `workflows.md`, `permissions.md`, or `api-conventions.md`.

Current product files:

- `overview.md`: product purpose, phase scope, roles, and learning outcomes.
- `graphql-contract.md`: intended public GraphQL operations and error codes.
- `learning-lab.md`: proof map for senior GraphQL concepts.

## Update Rule

When behavior changes:

1. Update the affected product doc.
2. Update or create the story packet.
3. Update durable proof status with `scripts/harness story add` or
   `scripts/harness story update`.
4. Record a decision if the change affects architecture, scope, risk, or a
   previously settled product rule.
