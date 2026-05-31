import pg from 'pg';
import bcrypt from 'bcrypt';

const { Pool } = pg;

const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT) || 5444,
  user: process.env.DB_USERNAME || 'auction',
  password: process.env.DB_PASSWORD || 'auction',
  database: process.env.DB_DATABASE || 'auction_hub',
});

// Rich seed lists for dynamic and diverse generation
const firstNames = ['Cyber', 'Crypto', 'Pixel', 'Meta', 'Neo', 'Alpha', 'Beta', 'Hyper', 'Sonic', 'Digital'];
const lastNames = ['Collector', 'Whale', 'Hunter', 'Gamer', 'Artist', 'Nomad', 'Trader', 'Guru', 'Wizard', 'Knight'];
const itemTitles = [
  'Futuristic Cyberpunk Avatar', 'Premium Blockchain Domain', 'Rare Ancient Golden Artifact',
  'Supercar Digital Twin NFT', 'Abstract AI Canvas Composition', 'Holographic Virtual Guitar',
  'Interstellar Land Plot Voucher', 'Vintage Mechanical Watch', 'Limited Edition Synthwave Board',
  'Steampunk Brass Pocket Engine'
];
const itemDescriptions = [
  'An authentic high-fidelity design tailored for virtual environments.',
  'A premium digital asset offering absolute ownership on the public ledger.',
  'Museum-grade collectible with complete historical pedigree and proof.',
  'Exclusive metaverse-compatible model featuring complete functional capability.',
  'Generative artwork synthesized by deep neural networks under supervision.',
  'Interactive virtual instrument featuring embedded synthesis and LEDs.',
  'Registered coordinate plot within the premium alpha sector.',
  'Exquisite mechanical clockwork in mint preservation and original packaging.',
  'Saturated retro-futuristic board with carbon fiber construction.',
  'Intricately machined steam-era miniature model with moving pistons.'
];

function generateUUID(category, index) {
  const catHex = category.toString(16).padStart(4, '0');
  const indexHex = index.toString(16).padStart(12, '0');
  return `00000000-0000-${catHex}-0000-${indexHex}`;
}

async function seed() {
  console.log('Connecting to the database for rich dynamic seeding...');
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    console.log('Ensuring schemas exist...');
    await client.query('CREATE SCHEMA IF NOT EXISTS identity');
    await client.query('CREATE SCHEMA IF NOT EXISTS catalog');
    await client.query('CREATE SCHEMA IF NOT EXISTS bidding');
    await client.query('CREATE EXTENSION IF NOT EXISTS "uuid-ossp"');

    console.log('Ensuring bidding tables exist...');
    await client.query(`
      CREATE TABLE IF NOT EXISTS bidding.idempotency_keys (
        idempotency_key text PRIMARY KEY,
        user_id uuid NOT NULL,
        auction_id uuid NOT NULL,
        result_bid_id uuid,
        created_at timestamptz NOT NULL DEFAULT now()
      );
      CREATE TABLE IF NOT EXISTS bidding.bids (
        id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
        auction_id uuid NOT NULL,
        bidder_id uuid NOT NULL,
        amount numeric(12,2) NOT NULL,
        accepted boolean NOT NULL,
        idempotency_key text NOT NULL UNIQUE,
        created_at timestamptz NOT NULL DEFAULT now()
      );
      CREATE INDEX IF NOT EXISTS bidding_bids_auction_created_idx ON bidding.bids(auction_id, created_at DESC, id DESC);
    `);

    console.log('Ensuring identity and catalog tables exist...');
    await client.query(`
      CREATE TABLE IF NOT EXISTS identity.users (
        id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
        email varchar NOT NULL UNIQUE,
        password_hash varchar NOT NULL,
        display_name varchar NOT NULL,
        roles text[] NOT NULL,
        created_at timestamp NOT NULL DEFAULT now()
      );
      CREATE TABLE IF NOT EXISTS catalog.auctions (
        id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
        status varchar NOT NULL DEFAULT 'OPEN',
        seller_id uuid NOT NULL,
        current_price numeric(12,2) NOT NULL DEFAULT 0.00,
        min_bid_increment numeric(12,2) NOT NULL DEFAULT 0.00,
        current_winner_id varchar,
        bid_count integer NOT NULL DEFAULT 0,
        created_at timestamp NOT NULL DEFAULT now()
      );
      CREATE TABLE IF NOT EXISTS catalog.auction_items (
        id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
        auction_id uuid NOT NULL,
        title varchar NOT NULL,
        description text NOT NULL,
        starting_price numeric(12,2) NOT NULL,
        CONSTRAINT fk_auction FOREIGN KEY (auction_id) REFERENCES catalog.auctions(id) ON DELETE CASCADE
      );
    `);

    console.log('Wiping existing data...');
    await client.query('TRUNCATE TABLE bidding.bids CASCADE');
    await client.query('TRUNCATE TABLE bidding.idempotency_keys CASCADE');
    await client.query('TRUNCATE TABLE catalog.auction_items CASCADE');
    await client.query('TRUNCATE TABLE catalog.auctions CASCADE');
    await client.query('TRUNCATE TABLE identity.users CASCADE');

    console.log('Generating default password hash...');
    const defaultHash = await bcrypt.hash('password123', 10);

    // 1. Seed users using loops and lists
    console.log('Seeding dynamic users...');
    const users = [];
    
    // Ensure we have a static seller and bidder for E2E tests compatibility
    const staticSellerId = 'e0000000-0000-0000-0000-000000000001';
    const staticBidderId = 'e0000000-0000-0000-0000-000000000002';
    
    await client.query(
      `INSERT INTO identity.users (id, email, password_hash, display_name, roles, created_at)
       VALUES ($1, $2, $3, $4, $5, NOW())`,
      [staticSellerId, 'seller@example.com', defaultHash, 'Seller Doe', ['SELLER']]
    );
    users.push({ id: staticSellerId, roles: ['SELLER'] });

    await client.query(
      `INSERT INTO identity.users (id, email, password_hash, display_name, roles, created_at)
       VALUES ($1, $2, $3, $4, $5, NOW())`,
      [staticBidderId, 'bidder@example.com', defaultHash, 'Bidder Joe', ['BIDDER']]
    );
    users.push({ id: staticBidderId, roles: ['BIDDER'] });

    // Generate remaining 13 users dynamically
    for (let i = 3; i <= 15; i++) {
      const id = generateUUID(1, i);
      const email = `user_${i}@example.com`;
      const name = `${firstNames[Math.floor(Math.random() * firstNames.length)]} ${lastNames[Math.floor(Math.random() * lastNames.length)]}_${i}`;
      const roles = Math.random() > 0.5 ? ['BIDDER', 'SELLER'] : ['BIDDER'];
      
      await client.query(
        `INSERT INTO identity.users (id, email, password_hash, display_name, roles, created_at)
         VALUES ($1, $2, $3, $4, $5, NOW() - INTERVAL '1 hour' * $6)`,
        [id, email, defaultHash, name, roles, Math.floor(Math.random() * 48)]
      );
      users.push({ id, roles });
    }

    // 2. Seed dynamic auctions using loops and lists
    console.log('Seeding dynamic auctions...');
    const auctions = [];
    
    // Ensure we have a static open auction for E2E tests compatibility
    const staticAuctionId = 'a0000000-0000-0000-0000-000000000003';
    const staticItemId = 'b0000000-0000-0000-0000-000000000004';
    await client.query(
      `INSERT INTO catalog.auctions (id, status, seller_id, current_price, min_bid_increment, current_winner_id, bid_count, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, NOW())`,
      [staticAuctionId, 'OPEN', staticSellerId, 100.00, 10.00, null, 0]
    );
    await client.query(
      `INSERT INTO catalog.auction_items (id, auction_id, title, description, starting_price)
       VALUES ($1, $2, $3, $4, $5)`,
      [staticItemId, staticAuctionId, 'Vintage Rare Painting', 'An authentic, pristine 19th-century masterpiece in oil on canvas.', 100.00]
    );
    auctions.push({ id: staticAuctionId, startingPrice: 100.00, minBidIncrement: 10.00, status: 'OPEN' });

    // Generate remaining 9 auctions dynamically
    for (let i = 2; i <= 10; i++) {
      const auctionId = generateUUID(2, i);
      const itemId = generateUUID(3, i);
      const seller = users[Math.floor(Math.random() * users.length)];
      
      const startingPrice = Math.floor(50 + Math.random() * 2500);
      const minBidIncrement = Math.floor(10 + Math.random() * 150);
      const status = Math.random() > 0.15 ? 'OPEN' : 'CLOSED';
      
      const titleIndex = Math.floor(Math.random() * itemTitles.length);
      const title = `${itemTitles[titleIndex]} #${100 + i}`;
      const description = itemDescriptions[Math.floor(Math.random() * itemDescriptions.length)];

      await client.query(
        `INSERT INTO catalog.auctions (id, status, seller_id, current_price, min_bid_increment, current_winner_id, bid_count, created_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, NOW() - INTERVAL '1 hour' * $8)`,
        [auctionId, status, seller.id, startingPrice, minBidIncrement, null, 0, Math.floor(Math.random() * 12)]
      );

      await client.query(
        `INSERT INTO catalog.auction_items (id, auction_id, title, description, starting_price)
         VALUES ($1, $2, $3, $4, $5)`,
        [itemId, auctionId, title, description, startingPrice]
      );

      auctions.push({ id: auctionId, startingPrice, minBidIncrement, status });
    }

    // 3. Seed dynamic organic bids using nested loops and Math.random()
    console.log('Seeding organic bidding histories...');
    for (const a of auctions) {
      if (a.status !== 'OPEN') continue;
      // Keep E2E test auction pristine so tests can place bids successfully
      if (a.id === 'a0000000-0000-0000-0000-000000000003') continue;

      // Determine a random bid count between 2 and 8
      const bidCount = 2 + Math.floor(Math.random() * 7);
      let currentPrice = a.startingPrice;
      let winnerId = null;

      for (let b = 1; b <= bidCount; b++) {
        // Find a random bidder
        const bidder = users[Math.floor(Math.random() * users.length)];
        
        // Dynamic bid amount increments organically
        const incrementScale = 1 + Math.floor(Math.random() * 3); // 1x to 3x min increment
        const bidAmount = currentPrice + (b === 1 ? 0 : a.minBidIncrement * incrementScale);
        
        const idempotencyKey = `dynamic-seed-key-${a.id}-${b}`;

        await client.query(
          `INSERT INTO bidding.bids (auction_id, bidder_id, amount, accepted, idempotency_key, created_at)
           VALUES ($1, $2, $3, $4, $5, NOW() - INTERVAL '3 minutes' * $6)`,
          [a.id, bidder.id, bidAmount, true, idempotencyKey, (bidCount - b)]
        );

        currentPrice = bidAmount;
        winnerId = bidder.id;
      }

      // Sync the catalog.auctions table with the latest high bid price, winner, and count
      await client.query(
        `UPDATE catalog.auctions
         SET current_price = $1, current_winner_id = $2, bid_count = $3
         WHERE id = $4`,
        [currentPrice, winnerId, bidCount, a.id]
      );
    }

    await client.query('COMMIT');
    console.log('Database enriched successfully with ultra-rich organic simulated bidding histories using lists, loops, and random numbers!');
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Rich seeding failed, rolled back:', error);
    process.exit(1);
  } finally {
    client.release();
    await pool.end();
  }
}

seed();
