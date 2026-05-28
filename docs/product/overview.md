# Product Overview

Real-time Digital Auction Hub is a backend-first GraphQL learning lab. It models a small auction system to teach production-shaped GraphQL engineering.

## Phase 1 Product Surface

Phase 1 exposes:

- A federated GraphQL API through Apollo Router.
- Identity operations for registration, login, and current user lookup.
- Catalog operations for auction discovery.
- Bidding operations for bid placement, bid history, and accepted-bid subscriptions.
- Demo scripts and tests that prove the advanced GraphQL concepts.

Phase 1 does not include a polished browser UI.

## Roles

- `BIDDER`: places bids and subscribes to auction updates.
- `SELLER`: creates auctions and watches auction activity.
- `ADMIN`: can access admin-only operations and sensitive user fields where explicitly allowed.

## Learning Outcomes

- Apollo Federation and entity ownership.
- DataLoader and N+1 prevention.
- JWT auth and role-based authorization.
- Relay-style cursor pagination.
- Redis-backed subscriptions.
- Transaction-safe concurrent bidding.
- Query safety and validation evidence.
