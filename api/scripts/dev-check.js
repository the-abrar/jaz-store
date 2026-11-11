/* global fetch, console */

const API_URL = 'http://localhost:4000';

async function login(email, password) {
  const res = await fetch(`${API_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  const data = await res.json();
  if (!res.ok) return { ok: false, message: data.message };
  return { ok: true, accessToken: data.accessToken, user: data.user };
}

async function main() {
  console.log('--- LOGIN & ROLE CHECK ---');
  const users = [
    { email: 'admin@jaz.store', password: 'Admin123!' },
    { email: 'seller1@jaz.store', password: 'Seller123!' },
    { email: 'buyer1@jaz.store', password: 'Buyer123!' },
  ];

  const tokens = {};
  for (const u of users) {
    const res = await login(u.email, u.password);
    if (res.ok) {
      console.log(`Login ${u.email}: SUCCESS`);
      tokens[u.email] = res.accessToken;
      console.log(`Role for ${u.email}: ${res.user.role}`);
    } else {
      console.log(`Login ${u.email}: FAILED (${res.message})`);
    }
  }

  console.log('\n--- SELLER1 PRODUCTS CHECK ---');
  if (tokens['seller1@jaz.store']) {
    const res = await fetch(`${API_URL}/seller-profile/products`, {
      headers: { Authorization: `Bearer ${tokens['seller1@jaz.store']}` },
    });
    console.log(`Status: ${res.status}`);
    const data = await res.json();
    console.log(`Products items: ${data.items?.length || 0}`);
    if (data.items?.length > 0) {
      console.log(JSON.stringify(data.items.slice(0, 2), null, 2));
    }
  }

  console.log('\n--- BUYER ACCESS CHECK ---');
  if (tokens['buyer1@jaz.store']) {
    const routes = ['/seller-profile/products', '/admin/users'];
    for (const route of routes) {
      const res = await fetch(`${API_URL}${route}`, {
        headers: { Authorization: `Bearer ${tokens['buyer1@jaz.store']}` },
      });
      console.log(`Buyer access to ${route}: Status ${res.status} (Expected 403)`);
    }
  }

  console.log('\n--- LOGOUT & REVOCATION CHECK ---');
  if (tokens['seller1@jaz.store']) {
    const token = tokens['seller1@jaz.store'];
    const logoutRes = await fetch(`${API_URL}/auth/logout`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });
    const logoutBody = await logoutRes.json().catch(() => null);
    console.log(
      `POST /auth/logout: Status ${logoutRes.status} (Expected 200) ${JSON.stringify(logoutBody)}`,
    );
    const meRes = await fetch(`${API_URL}/auth/me`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    console.log(
      `GET /auth/me with old access token: Status ${meRes.status} (valid until JWT expiry)`,
    );
    const refreshRes = await fetch(`${API_URL}/auth/refresh`, { method: 'POST' });
    console.log(`POST /auth/refresh without cookie: Status ${refreshRes.status} (Expected 401)`);
  }
}

main().catch(console.error);
