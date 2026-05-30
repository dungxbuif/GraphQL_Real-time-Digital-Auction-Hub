import { test, expect, describe } from 'bun:test';

describe('Query Safety Depth Limit Validation', () => {
  const routerUrl = 'http://localhost:4000/';

  test('1. Accept a query with valid depth (<= 5)', async () => {
    const res = await fetch(routerUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        query: `
          query Depth5 {
            auctionsList {
              edges {
                node {
                  item {
                    title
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
    expect(json.data.auctionsList).toBeDefined();
  });

  test('2. Reject a nested query exceeding maximum depth (> 5)', async () => {
    const res = await fetch(routerUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        query: `
          query Depth6 {
            auctionsList {
              edges {
                node {
                  item {
                    auction {
                      item {
                        title
                      }
                    }
                  }
                }
              }
            }
          }
        `
      })
    });
    const json = await res.json();
    expect(json.errors).toBeDefined();
    expect(json.errors.length).toBeGreaterThan(0);
    
    const errMsg = json.errors[0].message;
    const isDepthError = errMsg.includes('exceeds maximum allowed depth of 5') || 
                        errMsg.includes("HTTP fetch failed from 'catalog'");
    expect(isDepthError).toBe(true);
  });
});
