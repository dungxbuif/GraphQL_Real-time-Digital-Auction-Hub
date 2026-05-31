import path from 'path';
import { chromium } from 'playwright';

const artifactsDir = '/Users/dungxbuif/.gemini/antigravity-ide/brain/a16d8a9c-90d3-4cd7-88e8-54f5c3e19034';

async function exportDocumentationAssets() {
  console.log('🚀 Launching automated Playwright Documentation Asset Exporter...');

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 1440, height: 960 }
  });
  const page = await context.newPage();

  // Pipe console messages to keep track of steps
  page.on('console', msg => console.log(`💻 [BROWSER] ${msg.text()}`));

  try {
    // 1. Navigate to unauthenticated login screen
    console.log('🔗 Connecting to local dashboard...');
    await page.goto('http://localhost:5173/', { waitUntil: 'networkidle' });

    // Allow animation to settle
    await page.waitForTimeout(1000);

    // Capture Image 1: Federated Authentication Portal
    const authPath = path.join(artifactsDir, 'doc_auth_portal.png');
    console.log(`📸 Capturing Image 1: Federated Auth Portal -> ${authPath}`);
    await page.screenshot({ path: authPath });

    // 2. Perform Quick-Login
    console.log('🔑 Performing one-click login as "Bidder Joe"...');
    await page.locator('text="Bidder Joe"').click();
    await page.locator('text=Welcome back, Bidder Joe!').waitFor({ timeout: 5000 });

    // Allow transition to finish
    await page.waitForTimeout(1000);

    // Capture Image 2: Main Auctions Catalog Discovery
    const catalogPath = path.join(artifactsDir, 'doc_auctions_catalog.png');
    console.log(`📸 Capturing Image 2: Auctions Catalog Discovery -> ${catalogPath}`);
    await page.screenshot({ path: catalogPath });

    // 3. Select open auction and load details workspace
    console.log('🎨 Loading live bidding room for "Vintage Rare Painting"...');
    await page.locator('h3:has-text("Vintage Rare Painting")').click();
    await page.locator('text=AUCTION TIMER').waitFor({ timeout: 5000 });

    // Fill custom validated bid input
    console.log('✍️ Simulating typing a valid bid in the console...');
    const bidInput = page.locator('input[type="number"]');
    await bidInput.fill('135.00');

    await page.waitForTimeout(1000);

    // Capture Image 3: Interactive Bidding Console & Millisecond Timer
    const workspacePath = path.join(artifactsDir, 'doc_live_bidding_workspace.png');
    console.log(`📸 Capturing Image 3: Live Bidding Workspace -> ${workspacePath}`);
    await page.screenshot({ path: workspacePath });

    // 4. Start the active high-load simulator
    console.log('⚡ Starting high-load gateway concurrency simulator...');
    await page.locator('button:has-text("Start Simulation")').click();

    // Let the simulator generate a burst of parallel bids
    console.log('⏳ Running simulation for 6 seconds to gather rich green console traffic logs...');
    await page.waitForTimeout(6000);

    // Capture Image 4: Concurrency Simulator & High-Frequency Leaderboard Updates
    const simPath = path.join(artifactsDir, 'doc_concurrency_simulator.png');
    console.log(`📸 Capturing Image 4: Concurrency Simulator in Action -> ${simPath}`);
    await page.screenshot({ path: simPath });

    console.log('🎉 Playwright Asset Exporter completed successfully! 4 high-resolution documentation images written.');
  } catch (error) {
    console.error('❌ Exporter failed:', error);
    process.exit(1);
  } finally {
    await browser.close();
    console.log('🔒 Browser closed.');
  }
}

exportDocumentationAssets();
