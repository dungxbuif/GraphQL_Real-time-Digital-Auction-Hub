# Learning Lab

Phase 1 must produce runnable proof for each senior GraphQL concept.

## Federation

Proof: compose subgraphs into one supergraph and run gateway queries that cross service boundaries.

## DataLoader

Proof: Catalog tests or instrumentation show repeated seller/current winner references batch into one lookup path.

## Auth And Authorization

Proof: Identity tests validate email privacy and role checks. Gateway operations prove unauthorized users cannot perform restricted actions.

## Cursor Pagination

Proof: Unit tests round-trip `(createdAt, id)` cursors. Bid history uses cursor pagination instead of offset pagination.

## Realtime

Proof: Redis-backed `bidPlaced` subscription receives accepted bid events.

## Concurrency

Proof: concurrent bid script shows stale bids rejected and valid increments accepted under transaction rules.

## Query Safety

Proof: gateway or subgraph test rejects overly deep or complex operations.

## Validation Evidence

Add command output here after implementation.
