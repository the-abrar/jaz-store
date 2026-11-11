/* global fetch, console */

const API_URL = 'http://localhost:4000';

const SEED_USERS = [
  { email: 'admin@jaz.store', password: 'Admin123!' },
  { email: 'seller1@jaz.store', password: 'Seller123!' },
  { email: 'buyer1@jaz.store', password: 'Buyer123!' },
];

const tokens = {};

async function login(email, password) {
  const res = await fetch(`${API_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(`login failed for ${email}: ${data.message}`);
  return data.accessToken;
}

async function authHeaders(email) {
  return { Authorization: `Bearer ${tokens[email]}` };
}

async function timeEndpoint(label, fn) {
  const ms = [];
  // warm-up
  try {
    await fn();
  } catch {
    /* ignore warm-up errors */
  }
  for (let i = 0; i < 5; i++) {
    const start = Date.now();
    await fn();
    const end = Date.now();
    ms.push(end - start);
  }
  ms.sort((a, b) => a - b);
  const p50 = ms[2];
  const p95 = ms[Math.min(ms.length - 1, Math.ceil(0.95 * ms.length) - 1)];
  const avg = (ms.reduce((a, b) => a + b, 0) / ms.length).toFixed(1);
  console.log(
    `${label.padEnd(22)} p50=${p50.toFixed(1)}ms p95=${p95.toFixed(1)}ms avg=${avg}ms samples=${ms.map((m) => m.toFixed(1)).join(',')}`,
  );
}

async function main() {
  // Log in as seed users (tokens kept in memory, never printed)
  for (const u of SEED_USERS) {
    try {
      tokens[u.email] = await login(u.email, u.password);
    } catch (e) {
      console.log(`Login ${u.email}: FAILED (${e.message})`);
    }
  }

  // Discover a real product slug for the detail endpoint
  let slug = 'im-fine-funny-laptop-sticker';
  try {
    const res = await fetch(`${API_URL}/products?limit=1`);
    const data = await res.json();
    if (data.data?.items?.[0]?.slug) slug = data.data.items[0].slug;
  } catch {
    /* use fallback slug */
  }

  console.log('--- BENCH (5 samples per endpoint) ---');
  await timeEndpoint('products list', async () => {
    await fetch(`${API_URL}/products?limit=20`);
  });
  await timeEndpoint('product detail (slug)', async () => {
    await fetch(`${API_URL}/products/slug/${slug}`);
  });
  await timeEndpoint('categories', async () => {
    await fetch(`${API_URL}/categories`);
  });
  if (tokens['seller1@jaz.store']) {
    await timeEndpoint('seller products', async () => {
      await fetch(`${API_URL}/seller-profile/products`, {
        headers: await authHeaders('seller1@jaz.store'),
      });
    });
    await timeEndpoint('seller overview', async () => {
      await fetch(`${API_URL}/seller-profile/me`, {
        headers: await authHeaders('seller1@jaz.store'),
      });
    });
  }
  if (tokens['admin@jaz.store']) {
    await timeEndpoint('admin overview', async () => {
      await fetch(`${API_URL}/seller-profile`, { headers: await authHeaders('admin@jaz.store') });
    });
    await timeEndpoint('admin orders', async () => {
      await fetch(`${API_URL}/orders`, { headers: await authHeaders('admin@jaz.store') });
    });
  }
  if (tokens['buyer1@jaz.store']) {
    await timeEndpoint('cart', async () => {
      await fetch(`${API_URL}/cart`, { headers: await authHeaders('buyer1@jaz.store') });
    });
    await timeEndpoint('my orders', async () => {
      await fetch(`${API_URL}/orders`, { headers: await authHeaders('buyer1@jaz.store') });
    });
  }
}

main().catch(console.error);
