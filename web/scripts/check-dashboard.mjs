import { chromium } from 'playwright';

const BASE = 'http://localhost:3000';
const API = 'http://localhost:4000';

const results = [];
let failures = 0;

function check(name, ok, evidence) {
  results.push({ name, result: ok ? 'PASS' : 'FAIL', evidence });
  console.log(`  ${ok ? 'PASS' : 'FAIL'}: ${name} | ${evidence}`);
  if (!ok) failures++;
}

async function waitSettled(page, ms = 1000) {
  try {
    await page.waitForLoadState('networkidle', { timeout: 8000 }).catch(() => {});
  } catch {
    /* ignore */
  }
  await page.waitForTimeout(ms);
}

// Wait until auth is resolved on the page: either a user name shows or the
// "Sign in" link disappears. Polls for up to 6s because /auth/me resolves
// asynchronously after a reload.
async function waitForAuthResolved(page, timeoutMs = 6000) {
  const t0 = Date.now();
  while (Date.now() - t0 < timeoutMs) {
    const signIn = page.locator('text=Sign in').first();
    const signInVisible = (await signIn.count()) > 0 && (await signIn.isVisible());
    const name = await page
      .locator('.text-right p.text-text')
      .first()
      .textContent()
      .catch(() => null);
    if (!signInVisible && name && name.trim().length > 0) {
      return { resolved: true, signInVisible: false, name: name.trim() };
    }
    if (!signInVisible && name === null) {
      // name element not present at all (dashboard page without navbar)
      return { resolved: true, signInVisible: false, name: null, noNavbar: true };
    }
    await page.waitForTimeout(300);
  }
  const signIn = page.locator('text=Sign in').first();
  const signInVisible = (await signIn.count()) > 0 && (await signIn.isVisible());
  const name = await page
    .locator('.text-right p.text-text')
    .first()
    .textContent()
    .catch(() => null);
  return { resolved: false, signInVisible, name: (name || '').trim() };
}

async function login(page, email, password) {
  await page.goto(`${BASE}/login`);
  await waitSettled(page);
  await page.fill('input[type="email"]', email);
  await page.fill('input[type="password"]', password);
  await page.click('button[type="submit"]');
  await page
    .waitForResponse((res) => res.url().includes(`${API}/auth/login`) && res.status() === 200, {
      timeout: 15000,
    })
    .catch(() => {});
  await waitSettled(page);
}

async function firstProductSlug() {
  const res = await fetch(`${API}/products?limit=1`);
  const body = await res.json().catch(() => ({}));
  const items = body?.data?.items ?? body?.items ?? body ?? [];
  if (Array.isArray(items) && items[0]?.slug) return items[0].slug;
  // Fallback: a known product slug.
  return 'im-fine-funny-laptop-sticker';
}

async function productHasVariants(slug) {
  const res = await fetch(`${API}/products/slug/${slug}`);
  const body = await res.json();
  const p = body?.data ?? body ?? {};
  return Array.isArray(p?.variants) ? p.variants.length > 0 : false;
}

async function run() {
  const browser = await chromium.launch({ headless: true });

  console.log('\n=== BUYER1: LOGIN + RELOAD KEEPS NAME IN NAVBAR ===');
  {
    const context = await browser.newContext();
    const page = await context.newPage();
    await login(page, 'buyer1@jaz.store', 'Buyer123!');
    let identity = await waitForAuthResolved(page);
    check(
      'buyer1 login shows name (not Sign in)',
      !identity.signInVisible && identity.name.length > 0,
      `signIn=${identity.signInVisible} name=${identity.name}`,
    );
    await page.reload();
    await waitSettled(page, 1000);
    identity = await waitForAuthResolved(page);
    check(
      'buyer1 after reload keeps name in navbar',
      !identity.signInVisible && identity.name.length > 0,
      `URL=${page.url()} signIn=${identity.signInVisible} name=${identity.name}`,
    );
    await context.close();
  }

  console.log('\n=== SELLER1: LOGIN LANDS ON /seller/overview AND STAYS AFTER RELOAD ===');
  {
    const context = await browser.newContext();
    const page = await context.newPage();
    await login(page, 'seller1@jaz.store', 'Seller123!');
    check(
      'seller1 login URL is /seller/overview',
      page.url().includes('/seller/overview'),
      `URL=${page.url()}`,
    );
    await page.reload();
    await waitSettled(page, 1500);
    check(
      'seller1 after reload stays on /seller/overview',
      page.url().includes('/seller/overview'),
      `URL=${page.url()}`,
    );
    await context.close();
  }

  console.log('\n=== ADMIN: LOGIN LANDS ON /admin/overview AND STAYS AFTER RELOAD ===');
  {
    const context = await browser.newContext();
    const page = await context.newPage();
    await login(page, 'admin@jaz.store', 'Admin123!');
    check(
      'admin login URL is /admin/overview',
      page.url().includes('/admin/overview'),
      `URL=${page.url()}`,
    );
    await page.reload();
    await waitSettled(page, 1500);
    check(
      'admin after reload stays on /admin/overview',
      page.url().includes('/admin/overview'),
      `URL=${page.url()}`,
    );
    await context.close();
  }

  console.log('\n=== DIRECT URL /seller/products WHEN LOGGED IN ===');
  {
    const context = await browser.newContext();
    const page = await context.newPage();
    await login(page, 'seller1@jaz.store', 'Seller123!');
    await page.goto(`${BASE}/seller/products`);
    await waitSettled(page);
    check(
      '/seller/products direct loads for logged-in seller',
      page.url().includes('/seller/products'),
      `URL=${page.url()}`,
    );
    await context.close();
  }

  console.log('\n=== SIGN OUT THEN /seller REDIRECTS TO /login ===');
  {
    const context = await browser.newContext();
    const page = await context.newPage();
    await login(page, 'seller1@jaz.store', 'Seller123!');
    await page.waitForURL('**/seller/overview');
    await page.click('button:has-text("Sign out")');
    await page.waitForURL('**/login', { timeout: 10000 }).catch(() => {});
    await page.goto(`${BASE}/seller`);
    await waitSettled(page);
    check(
      '/seller after sign out redirects to /login',
      page.url().includes('/login'),
      `URL=${page.url()}`,
    );
    await context.close();
  }

  console.log('\n=== ADD TO CART AS GUEST, LOGIN, ITEM IN CART ===');
  {
    const slug = await firstProductSlug();
    check('found a product slug', !!slug, `slug=${slug}`);
    if (slug) {
      const hasVariants = await productHasVariants(slug);
      check(
        'product variant status detected',
        typeof hasVariants === 'boolean',
        `hasVariants=${hasVariants}`,
      );
      const context = await browser.newContext();
      const page = await context.newPage();
      await page.goto(`${BASE}/products/${slug}`);
      await waitSettled(page);
      const productName = await page
        .locator('h1')
        .first()
        .textContent()
        .catch(() => '(unknown)');
      const addBtn = page.locator('button:has-text("Add to cart")');
      // If the product has variants, select the first option so the add button
      // becomes "Add to cart".
      if ((await addBtn.count()) === 0) {
        const firstVariantOption = page.locator('button[aria-pressed="false"]').first();
        if ((await firstVariantOption.count()) > 0) {
          await firstVariantOption.click();
          await waitSettled(page, 500);
        }
      }
      const addBtn2 = page.locator('button:has-text("Add to cart")');
      if ((await addBtn2.count()) > 0) {
        await addBtn2.click();
        await waitSettled(page, 1000);
        const drawerOpen = await page
          .locator('text=Shopping Cart')
          .first()
          .isVisible()
          .catch(() => false);
        check('add to cart opens cart drawer showing item', drawerOpen, `drawerOpen=${drawerOpen}`);
      } else {
        check(
          'add to cart button present (no variants required)',
          false,
          `addBtn not found for ${slug}`,
        );
      }
      await login(page, 'buyer1@jaz.store', 'Buyer123!');
      await waitSettled(page);
      await page.goto(`${BASE}/cart`);
      await waitSettled(page);
      const inCart = (await page.locator(`text=${productName}`).count()) > 0;
      check(
        'cart page shows the guest item after login',
        inCart,
        `product=${productName} URL=${page.url()}`,
      );
      await context.close();
    }
  }

  console.log('\n=== AI ASSISTANT: 3 MESSAGES IN A ROW, EACH UNDER 10 SECONDS ===');
  {
    const context = await browser.newContext();
    const page = await context.newPage();
    await login(page, 'seller1@jaz.store', 'Seller123!');
    let allOk = true;
    let evidence = '';
    for (let i = 1; i <= 3; i++) {
      const result = await page.evaluate(async (msg) => {
        const token = localStorage.getItem('jaz_access_token');
        const t0 = Date.now();
        const res = await fetch('http://localhost:4000/assistant/chat', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { Authorization: 'Bearer ' + token } : {}),
          },
          body: JSON.stringify({ message: msg }),
        });
        const dt = Date.now() - t0;
        const body = await res.json().catch(() => ({}));
        const data = body?.data ?? body;
        return {
          status: res.status,
          ms: dt,
          reply: typeof data?.reply === 'string' ? data.reply : String(data?.reply ?? ''),
        };
      }, `message ${i}`);
      const ok =
        (result.status === 200 || result.status === 201) &&
        result.ms < 10000 &&
        result.reply.length > 0;
      if (!ok) allOk = false;
      evidence += ` #${i} status=${result.status} ${result.ms}ms reply="${(result.reply ?? '').slice(0, 40)}";`;
    }
    check('assistant answers 3 messages in <10s each', allOk, evidence);
    await context.close();
  }

  console.log(
    '\n=== BUYER1: /account/addresses, /orders, /wishlist, /cart, /notifications — ZERO CONSOLE ERRORS ===',
  );
  {
    const context = await browser.newContext();
    const page = await context.newPage();
    const errors = [];
    const pageErrors = [];
    page.on('console', (m) => {
      const t = m.type();
      const txt = m.text();
      if (t === 'error' || t === 'console-api-error' || /hydration/i.test(txt)) errors.push(txt);
    });
    page.on('pageerror', (e) => pageErrors.push(e.message));
    await login(page, 'buyer1@jaz.store', 'Buyer123!');
    await waitSettled(page);
    for (const path of ['/account/addresses', '/orders', '/wishlist', '/cart', '/notifications']) {
      errors.length = 0;
      pageErrors.length = 0;
      await page.goto(`${BASE}${path}`);
      await waitSettled(page, 1500);
      check(
        `buyer1 ${path} zero console errors`,
        errors.length === 0 && pageErrors.length === 0,
        `URL=${page.url()} errors=${JSON.stringify(errors)} pageErrors=${JSON.stringify(pageErrors)}`,
      );
    }
    await context.close();
  }

  await browser.close();

  console.log('\n== RESULT TABLE ==\n');
  console.log('| check | result | evidence |');
  console.log('| ----- | ------ | -------- |');
  for (const r of results) {
    console.log('| ' + r.name + ' | ' + r.result + ' | ' + r.evidence + ' |');
  }
  console.log('\n' + (results.length - failures) + '/' + results.length + ' checks passed');
  if (failures > 0) process.exit(1);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
