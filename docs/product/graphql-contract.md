# GraphQL Contract

This document records the intended public GraphQL contract for Phase 1. Keep it aligned with schema changes and story acceptance criteria.

## Identity

```graphql
mutation Register($input: RegisterInput!) {
  register(input: $input)
}

mutation Login($input: LoginInput!) {
  login(input: $input)
}

query Me {
  me {
    id
    email
    displayName
    roles
    createdAt
  }
}
```

## Catalog

```graphql
query Auctions($first: Int!, $after: String) {
  auctions(first: $first, after: $after) {
    edges {
      cursor
      node {
        id
        status
        currentPrice
        minBidIncrement
        seller { id displayName }
        item { id title description mediaUrl }
      }
    }
    pageInfo {
      hasNextPage
      endCursor
    }
  }
}
```

## Bidding

```graphql
mutation PlaceBid($input: PlaceBidInput!) {
  placeBid(input: $input) {
    code
    currentPrice
    minimumNextBid
    bid {
      id
      amount
      accepted
      createdAt
      bidder { id displayName }
    }
  }
}

query AuctionBidHistory($auctionId: ID!, $first: Int!, $after: String) {
  auctionBidHistory(auctionId: $auctionId, first: $first, after: $after) {
    edges {
      cursor
      node {
        id
        amount
        accepted
        createdAt
        bidder { id displayName }
      }
    }
    pageInfo {
      hasNextPage
      endCursor
    }
  }
}

subscription BidPlaced($auctionId: ID!) {
  bidPlaced(auctionId: $auctionId) {
    auctionId
    bidId
    bidderId
    amount
    createdAt
  }
}
```

## Error Codes

- `AUCTION_NOT_OPEN`
- `BID_TOO_LOW`
- `DUPLICATE_IDEMPOTENCY_KEY`
- `UNAUTHENTICATED`
- `FORBIDDEN`
- `RATE_LIMITED`
