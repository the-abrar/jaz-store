import { chromium } from 'playwright';

async function run() {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext();
  const page = await context.newPage();

  const viewports = [
    { width: 1440, height: 900 },
    { width: 1024, height: 768 },
    { width: 768, height: 1024 },
    { width: 390, height: 844 },
  ];

  console.log('=== ADMIN LOGIN & DASHBOARD CHECK ===');
  await page.goto('http://localhost:3000/login');
  await page.fill('input[type="email"]', 'admin@jaz.store');
  await page.fill('input[type="password"]', 'Admin123!');
  await page.click('button[type="submit"]');
  await page.waitForURL('**/admin/overview');
  console.log(`Admin final URL: ${page.url()}`);

  for (const vp of viewports) {
    await page.setViewportSize(vp);
    await page.goto('http://localhost:3000/admin/overview');
    await page.waitForTimeout(500);
    const asides = await page.$$('aside');
    console.log(`Admin /admin/overview at ${vp.width}px: ${asides.length} aside(s)`);
  }

  console.log('\n=== SELLER LOGIN & DASHBOARD CHECK ===');
  await page.goto('http://localhost:3000/login');
  await page.fill('input[type="email"]', 'seller1@jaz.store');
  await page.fill('input[type="password"]', 'Seller123!');
  await page.click('button[type="submit"]');
  await page.waitForURL('**/seller/overview');
  console.log(`Seller final URL: ${page.url()}`);

  for (const vp of viewports) {
    await page.setViewportSize(vp);
    await page.goto('http://localhost:3000/seller/products');
    await page.waitForTimeout(500);
    const asides = await page.$$('aside');
    console.log(`Seller /seller/products at ${vp.width}px: ${asides.length} aside(s)`);
  }

  await browser.close();
}

run().catch(console.error);