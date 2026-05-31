import { test, expect, describe } from 'bun:test';

describe('E2E Auction Flow via Apollo Router', () => {
  const routerUrl = 'http://localhost:4000/';

  test('1. Discover starting auction details', async () => {
    const res = await fetch(routerUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        query: `
          query {
            auctionsList {
              edges {
                node {
                  id
                  currentPrice
                  minBidIncrement
                  status
                  item {
                    title
                    description
                  }
                }
              }
            }
          }
        `
      })
    });
    const json = await res.json();
    expect(json.errors).toBeUndefined();
    expect(json.data.auctionsList.edges.length).toBeGreaterThanOrEqual(1);
    const auctionEdge = json.data.auctionsList.edges.find(e => e.node.id === 'a0000000-0000-0000-0000-000000000003');
    expect(auctionEdge).toBeDefined();
    const auction = auctionEdge.node;
    expect(auction.id).toBe('a0000000-0000-0000-0000-000000000003');
    expect(auction.currentPrice).toBe(100);
    expect(auction.minBidIncrement).toBe(10);
    expect(auction.status).toBe('OPEN');
    expect(auction.item.title).toBe('Vintage Rare Painting');
  });

  test('2. Authenticate test bidder', async () => {
    const res = await fetch(routerUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        query: `
          mutation {
            login(input: { email: "bidder@example.com", password: "password123" }) {
              accessToken
              user {
                id
                displayName
              }
            }
          }
        `
      })
    });
    const json = await res.json();
    expect(json.errors).toBeUndefined();
    expect(json.data.login.accessToken).toBeDefined();
    expect(json.data.login.user.displayName).toBe('Bidder Joe');
  });

  test('3. Place valid bid under transaction and retrieve bid history', async () => {
    // A. Login to get accessToken
    let res = await fetch(routerUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        query: `
          mutation {
            login(input: { email: "bidder@example.com", password: "password123" }) {
              accessToken
            }
          }
        `
      })
    });
    let json = await res.json();
    const token = json.data.login.accessToken;

    // B. Place bid
    const idempotencyKey = `e2e-bid-key-${Date.now()}`;
    res = await fetch(routerUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({
        query: `
          mutation {
            placeBid(input: {
              auctionId: "a0000000-0000-0000-0000-000000000003"
              amount: 120.0
              idempotencyKey: "${idempotencyKey}"
            }) {
              currentPrice
              minimumNextBid
              code
              bid {
                id
                amount
                accepted
              }
            }
          }
        `
      })
    });
    json = await res.json();
    expect(json.errors).toBeUndefined();
    expect(json.data.placeBid.code).toBeNull();
    expect(json.data.placeBid.bid.accepted).toBe(true);
    expect(json.data.placeBid.bid.amount).toBe(120.0);

    // C. Retrieve bid history
    res = await fetch(routerUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        query: `
          query {
            auctionBidHistory(auctionId: "a0000000-0000-0000-0000-000000000003", first: 10) {
              edges {
                node {
                  amount
                  accepted
                }
              }
            }
          }
        `
      })
    });
    json = await res.json();
    expect(json.errors).toBeUndefined();
    expect(json.data.auctionBidHistory.edges.length).toBeGreaterThanOrEqual(1);
    expect(json.data.auctionBidHistory.edges[0].node.amount).toBe(120.0);
  });
});
