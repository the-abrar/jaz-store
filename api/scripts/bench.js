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

async function timedFetch(url, init = {}) {
  const start = Date.now();
  const res = await fetch(url, init);
  const end = Date.now();
  const body = await res.arrayBuffer();
  return { status: res.status, ms: end - start, bytes: body.byteLength };
}

async function timeEndpoint(label, fn, samples = 5) {
  const ms = [];
  const bytes = [];
  // warm-up
  try {
    await fn();
  } catch {
    /* ignore warm-up errors */
  }
  for (let i = 0; i < samples; i++) {
    const r = await fn();
    ms.push(r.ms);
    bytes.push(r.bytes);
  }
  ms.sort((a, b) => a - b);
  bytes.sort((a, b) => a - b);
  const p50 = ms[Math.floor(ms.length / 2)];
  const p95 = ms[Math.min(ms.length - 1, Math.ceil(0.95 * ms.length) - 1)];
  const p50kb = (bytes[Math.floor(bytes.length / 2)] / 1024).toFixed(1);
  const p95kb = (bytes[Math.min(bytes.length - 1, Math.ceil(0.95 * bytes.length) - 1)] / 1024).toFixed(1);
  console.log(
    `${label.padEnd(26)} p50=${p50.toFixed(1)}ms p95=${p95.toFixed(1)}ms payload_p50=${p50kb}KB payload_p95=${p95kb}KB`,
  );
  return { ms, bytes };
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

  // Discover a real product slug and category id for detail/category endpoints
  let slug = 'im-fine-funny-laptop-sticker';
  let categoryId = null;
  try {
    const res = await fetch(`${API_URL}/products?limit=1`);
    const data = await res.json();
    if (data.data?.items?.[0]) {
      slug = data.data.items[0].slug;
      categoryId = data.data.items[0].categoryId;
    }
  } catch {
    /* use fallbacks */
  }
  if (!categoryId) {
    try {
      const res = await fetch(`${API_URL}/categories`);
      const data = await res.json();
      const cats = data.data ?? data ?? [];
      if (Array.isArray(cats) && cats[0]?.id) categoryId = cats[0].id;
    } catch {
      /* ignore */
    }
  }

  console.log('--- BENCH (5 samples per endpoint) ---');
  await timeEndpoint('home / products list', async () => {
    return await timedFetch(`${API_URL}/products?limit=20`);
  });
  await timeEndpoint('home featured', async () => {
    return await timedFetch(`${API_URL}/products?featured=true&limit=20`);
  });
  await timeEndpoint('categories list', async () => {
    return await timedFetch(`${API_URL}/categories`);
  });
  if (categoryId) {
    await timeEndpoint('category products', async () => {
      return await timedFetch(`${API_URL}/products?category=${categoryId}&limit=20`);
    });
  }
  await timeEndpoint('product detail (slug)', async () => {
    return await timedFetch(`${API_URL}/products/slug/${slug}`);
  });
  if (tokens['buyer1@jaz.store']) {
    await timeEndpoint('cart', async () => {
      return await timedFetch(`${API_URL}/cart`, { headers: await authHeaders('buyer1@jaz.store') });
    });
    await timeEndpoint('notifications', async () => {
      return await timedFetch(`${API_URL}/notifications?page=1&limit=20`, {
        headers: await authHeaders('buyer1@jaz.store'),
      });
    });
    // Assistant is rate-limited (6/min); only 2 samples to stay under the limit.
    await timeEndpoint('assistant chat', async () => {
      return await timedFetch(`${API_URL}/assistant/chat`, {
        method: 'POST',
        headers: { ...(await authHeaders('buyer1@jaz.store')), 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: 'show me watches' }),
      });
    }, 2);
  }
}

main().catch(console.error);
