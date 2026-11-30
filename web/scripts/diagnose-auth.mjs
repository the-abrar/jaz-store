import { chromium } from 'playwright';

const BASE = 'http://localhost:3000';
const API_HOST = 'localhost:4000';

const seen = new Set();

function logReq(req) {
  const url = req.url();
  if (!url.includes(API_HOST)) return;
  const key = `${req.method()} ${url}`;
  if (seen.has(key)) return;
  seen.add(key);
  process.stdout.write(`  --> ${req.method()} ${url}\n`);
}

function logRes(res) {
  const url = res.url();
  if (!url.includes(API_HOST)) return;
  const acao = res.headers()['access-control-allow-origin'];
  const acac = res.headers()['access-control-allow-credentials'];
  const sc = res.headers()['set-cookie'];
  const cookieNames = sc
    ? (Array.isArray(sc) ? sc : [sc]).map((c) => c.split('=', 1)[0])
    : [];
  process.stdout.write(
    `  <-- ${res.status()} ${url} | ACAO=${acao} | ACAC=${acac} | Set-Cookie(names)=[${cookieNames.join(', ')}]\n`,
  );
}

async function waitSettled(page, ms = 1000) {
  try {
    await page.waitForLoadState('networkidle', { timeout: 5000 }).catch(() => {});
  } catch {
    /* ignore */
  }
  await page.waitForTimeout(ms);
}

async function navbarStatus(page) {
  const signIn = await page.locator('text=Sign in').first();
  const signInVisible = (await signIn.count()) > 0 && (await signIn.isVisible());
  const userText = await page
    .locator('.text-right p.text-text')
    .first()
    .textContent()
    .catch(() => null);
  return { signInVisible, userText };
}

async function runScenario(email, password, label) {
  process.stdout.write(`\n========== SCENARIO: ${label} (${email}) ==========\n`);
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext();
  const page = await context.newPage();

  const errors = [];
  const requests = [];
  const responses = [];

  page.on('request', (req) => {
    const url = req.url();
    if (!url.includes(API_HOST)) return;
    requests.push(`${req.method()} ${url}`);
    logReq(req);
  });
  page.on('response', (res) => {
    const url = res.url();
    if (!url.includes(API_HOST)) return;
    responses.push(`${res.status()} ${url}`);
    logRes(res);
  });
  page.on('console', (msg) => {
    if (msg.type() === 'error' || msg.type() === 'warning') {
      errors.push(`${msg.type().toUpperCase()}: ${msg.text()}`);
      process.stdout.write(`  [console ${msg.type()}] ${msg.text()}\n`);
    }
  });
  page.on('pageerror', (err) => {
    errors.push(`PAGE ERROR: ${err.message}`);
    process.stdout.write(`  [page error] ${err.message}\n`);
  });

  await page.goto(`${BASE}/login`);
  await waitSettled(page);

  await page.fill('input[type="email"]', email);
  await page.fill('input[type="password"]', password);
  await page.click('button[type="submit"]');

  let finalUrl;
  try {
    await page.waitForResponse((res) => res.url().includes(`${API_HOST}/auth/login`) && res.status() === 200, { timeout: 15000 });
  } catch {
    /* ignore */
  }
  await page.waitForTimeout(1500);

  try {
    await page.waitForURL(url => url !== `${BASE}/login`, { timeout: 10000 }).catch(() => {});
  } catch {
    /* ignore */
  }
  finalUrl = page.url();

  const before = await navbarStatus(page);

  // Storage
  const storageKeys = await page.evaluate(() => ({
    localStorage: Object.keys(localStorage),
    sessionStorage: Object.keys(sessionStorage),
  }));

  // Cookies for both origins
  const cookies3000 = await context.cookies([`${BASE}`]);
  const cookies4000 = await context.cookies(['http://localhost:4000']);
  const allCookies = [...cookies3000, ...cookies4000].map((c) => ({ name: c.name, domain: c.domain, path: c.path }));

  process.stdout.write(`\n--- ${label} after login ---\n`);
  process.stdout.write(`final URL: ${finalUrl}\n`);
  process.stdout.write(`navbar: signInVisible=${before.signInVisible} userText=${JSON.stringify(before.userText)}\n`);
  process.stdout.write(`API requests: ${JSON.stringify(requests)}\n`);
  process.stdout.write(`API responses: ${JSON.stringify(responses)}\n`);
  process.stdout.write(`console errors: ${JSON.stringify(errors)}\n`);
  process.stdout.write(`storage keys: ${JSON.stringify(storageKeys)}\n`);
  process.stdout.write(`cookies: ${JSON.stringify(allCookies)}\n`);

  // Reload
  await page.reload();
  await waitSettled(page, 1500);
  const after = await navbarStatus(page);
  process.stdout.write(`\n--- ${label} after reload ---\n`);
  process.stdout.write(`URL after reload: ${page.url()}\n`);
  process.stdout.write(`navbar after reload: signInVisible=${after.signInVisible} userText=${JSON.stringify(after.userText)}\n`);

  await context.close();
  await browser.close();
  process.stdout.write(`========== DONE: ${label} ==========\n`);
}

async function main() {
  await runScenario('buyer1@jaz.store', 'Buyer123!', 'buyer1');
  await runScenario('seller1@jaz.store', 'Seller123!', 'seller1');
  await runScenario('admin@jaz.store', 'Admin123!', 'admin');
}

main().catch((err) => {
  console.error('FATAL', err);
  process.exit(1);
});
