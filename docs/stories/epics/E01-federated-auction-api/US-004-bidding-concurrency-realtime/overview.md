# Overview

## Current Behavior

No bidding service exists. The system cannot place bids, reject stale bids, store bid history, enforce idempotency, or publish realtime bid events.

## Target Behavior

Bidding Service runs as a Go gqlgen Apollo Federation subgraph. It exposes `placeBid`, `auctionBidHistory`, and `bidPlaced`. Accepted bids are committed through Postgres transaction rules and published to Redis after commit. Bid history uses cursor pagination.

## Affected Users

- Bidder.
- Seller watching an auction.
- Future browser clients subscribing to bid events.

## Affected Product Docs

- `docs/product/graphql-contract.md`
- `docs/product/learning-lab.md`
- `docs/superpowers/specs/2026-05-28-real-time-digital-auction-hub-design.md`

## Non-Goals

- Payment settlement.
- Auction dispute resolution.
- Distributed locks across multiple physical databases.
- In-memory Pub/Sub.
