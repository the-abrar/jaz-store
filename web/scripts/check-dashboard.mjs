import { chromium } from 'playwright';

/* global console, process */

const BASE = 'http://localhost:3000';

async function login(page, email, password) {
  await page.goto(`${BASE}/login`);
  await page.fill('input[type="email"]', email);
  await page.fill('input[type="password"]', password);
  await page.click('button[type="submit"]');
}

async function saveState(context, path) {
  await context.storageState({ path });
}

async function waitSettled(page, ms = 1200) {
  try {
    await page.waitForLoadState('networkidle', { timeout: 6000 }).catch(() => {});
  } catch {
    /* ignore */
  }
  await page.waitForTimeout(ms);
}

async function run() {
  const browser = await chromium.launch({ headless: true });

  const viewports = [
    { width: 1440, height: 900 },
    { width: 1024, height: 768 },
    { width: 768, height: 1024 },
    { width: 390, height: 844 },
  ];

  console.log('=== ADMIN LOGIN & DASHBOARD CHECK ===');
  const adminContext = await browser.newContext();
  const adminPage = await adminContext.newPage();
  await login(adminPage, 'admin@jaz.store', 'Admin123!');
  await adminPage.waitForURL('**/admin/overview');
  await saveState(adminContext, 'C:/Users/jabir/AppData/Local/Temp/kilo/admin-state.json');
  console.log(`Admin final URL: ${adminPage.url()}`);

  for (const vp of viewports) {
    await adminPage.setViewportSize(vp);
    await adminPage.goto(`${BASE}/admin/overview`);
    await adminPage.waitForTimeout(500);
    const asides = await adminPage.$$('aside');
    console.log(`Admin /admin/overview at ${vp.width}px: ${asides.length} aside(s)`);
  }

  console.log('\n=== SELLER LOGIN & DASHBOARD CHECK ===');
  const sellerContext = await browser.newContext();
  const sellerPage = await sellerContext.newPage();
  await login(sellerPage, 'seller1@jaz.store', 'Seller123!');
  await sellerPage.waitForURL('**/seller/overview');
  await saveState(sellerContext, 'C:/Users/jabir/AppData/Local/Temp/kilo/seller-state.json');
  console.log(`Seller final URL: ${sellerPage.url()}`);

  for (const vp of viewports) {
    await sellerPage.setViewportSize(vp);
    await sellerPage.goto(`${BASE}/seller/products`);
    await sellerPage.waitForTimeout(500);
    const asides = await sellerPage.$$('aside');
    console.log(`Seller /seller/products at ${vp.width}px: ${asides.length} aside(s)`);
  }

  console.log('\n=== SIGN OUT CHECK (seller sidebar) ===');
  await sellerPage.setViewportSize({ width: 1440, height: 900 });
  await sellerPage.goto(`${BASE}/seller/overview`);
  await sellerPage.waitForTimeout(500);
  const aside = sellerPage.locator('aside');
  await aside.locator('button:has-text("Sign out")').click();
  await sellerPage.waitForURL('**/login');
  console.log(`After sign out URL: ${sellerPage.url()}`);
  await sellerPage.goto(`${BASE}/seller`);
  await waitSettled(sellerPage);
  console.log(`Open /seller after sign out -> ${sellerPage.url()}`);

  console.log('\n=== DIRECT LINKS WITH RESTORED SESSION ===');
  const cases = [
    { label: 'seller1', state: 'C:/Users/jabir/AppData/Local/Temp/kilo/seller-state.json' },
    { label: 'admin', state: 'C:/Users/jabir/AppData/Local/Temp/kilo/admin-state.json' },
  ];
  const routes = ['/seller', '/seller/products', '/seller/orders', '/admin', '/admin/users'];

  for (const c of cases) {
    const context = await browser.newContext({ storageState: c.state });
    const page = await context.newPage();
    for (const route of routes) {
      await page.goto(`${BASE}${route}`);
      await waitSettled(page);
      console.log(`${c.label} ${route} -> ${page.url()}`);
    }
    await context.close();
  }

  await browser.close();
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
