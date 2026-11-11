/* global fetch, console, Buffer */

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
    { email: 'seller2@jaz.store', password: 'Seller123!' },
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

  console.log('\n--- SELLER PAGE ENDPOINT AUDIT ---');
  await runSellerAudit(tokens);
}

async function runSellerAudit(tokens) {
  const authHeaders = (email) => ({
    Authorization: `Bearer ${tokens[email]}`,
  });

  const cases = [
    { page: 'seller/overview', email: 'seller1@jaz.store', endpoint: '/seller-profile/products' },
    { page: 'seller/overview', email: 'seller1@jaz.store', endpoint: '/orders' },
    { page: 'seller/products', email: 'seller1@jaz.store', endpoint: '/seller-profile/products' },
    { page: 'seller/products', email: 'seller1@jaz.store', endpoint: '/categories' },
    { page: 'seller/orders', email: 'seller1@jaz.store', endpoint: '/orders' },
    { page: 'seller/earnings', email: 'seller1@jaz.store', endpoint: '/seller-profile/earnings' },
    { page: 'seller/settings', email: 'seller1@jaz.store', endpoint: '/seller-profile/me' },
  ];

  console.log('page'.padEnd(20) + '| endpoint'.padEnd(28) + '| status | real-data | problems');
  console.log('-'.repeat(90));

  for (const c of cases) {
    let status = '-';
    let realData = 'no';
    let problems = [];
    let body = null;
    try {
      const res = await fetch(`${API_URL}${c.endpoint}`, {
        headers: authHeaders(c.email),
      });
      status = res.status;
      body = await res.json().catch(() => null);
      const items = body?.data?.items ?? body?.items ?? body;
      const hasData = Array.isArray(items)
        ? items.length > 0
        : items && Object.keys(items).length > 0;
      realData = hasData ? 'yes' : 'no';
      if (status !== 200) problems.push(`status ${status}`);
      if (!hasData) problems.push('no data returned');
    } catch (e) {
      status = 'ERR';
      problems.push(e.message);
    }
    console.log(
      c.page.padEnd(20) +
        '| ' +
        c.endpoint.padEnd(26) +
        '| ' +
        String(status).padEnd(6) +
        '| ' +
        realData.padEnd(8) +
        '| ' +
        (problems.length ? problems.join('; ') : 'ok'),
    );
  }

  console.log('\n--- CROSS-SELLER ACCESS (seller1 vs seller2 products) ---');
  if (tokens['seller1@jaz.store'] && tokens['seller2@jaz.store']) {
    let seller2ProductId = null;
    const createRes = await fetch(`${API_URL}/products`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${tokens['seller2@jaz.store']}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        name: 'Seller2 Cross Test Product',
        slug: 'seller2-cross-test-' + Date.now(),
        description: 'x',
        price: 100,
        stock: 1,
        sku: 'S2X-' + Date.now(),
        categoryId: '72d017e9-cd55-447a-babd-0e9a75825070',
        isActive: true,
      }),
    });
    const createBody = await createRes.json().catch(() => null);
    if (createRes.ok) seller2ProductId = createBody?.data?.id;

    if (seller2ProductId) {
      const updRes = await fetch(`${API_URL}/products/${seller2ProductId}`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${tokens['seller1@jaz.store']}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ name: 'Hacked' }),
      });
      console.log(
        `PATCH /products/:id (seller2 product) as seller1: Status ${updRes.status} (Expected 403)`,
      );
      const delRes = await fetch(`${API_URL}/products/${seller2ProductId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${tokens['seller1@jaz.store']}` },
      });
      console.log(
        `DELETE /products/:id (seller2 product) as seller1: Status ${delRes.status} (Expected 403)`,
      );
      await fetch(`${API_URL}/products/${seller2ProductId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${tokens['seller2@jaz.store']}` },
      });
    } else {
      console.log(
        `seller2 product create: Status ${createRes.status} (skipping cross-seller tests)`,
      );
    }
  } else {
    console.log('seller2 token unavailable; skipping cross-seller mutation tests');
  }

  console.log('\n--- BUYER ON SELLER ROUTES (expect 403) ---');
  if (tokens['buyer1@jaz.store']) {
    for (const ep of [
      '/seller-profile/products',
      '/seller-profile/me',
      '/seller-profile/earnings',
    ]) {
      const res = await fetch(`${API_URL}${ep}`, { headers: authHeaders('buyer1@jaz.store') });
      console.log(`GET ${ep} as buyer1: Status ${res.status} (Expected 403)`);
    }
  }

  console.log('\n--- IMAGE UPLOAD VALIDATION (seller1) ---');
  if (tokens['seller1@jaz.store']) {
    const fs = await import('fs');
    const tmpDir = await import('os').then((o) => o.tmpdir());
    const pngPath = `${tmpDir}/kilo-test-image.png`;
    const exePath = `${tmpDir}/kilo-test-bad.png`;
    // Real minimal valid 1x1 PNG
    fs.writeFileSync(
      pngPath,
      Buffer.from(
        'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADklEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
        'base64',
      ),
    );
    // .exe magic bytes (MZ) renamed to .png
    fs.writeFileSync(exePath, Buffer.from([0x4d, 0x5a, 0x90, 0x00, 0x03, 0x00, 0x00, 0x00]));

    const boundary = '----KiloFormBoundary' + Date.now();
    const multipart = (filePath, fieldName, fileName) => {
      const file = fs.readFileSync(filePath);
      const header = Buffer.from(
        `--${boundary}\r\nContent-Disposition: form-data; name="${fieldName}"; filename="${fileName}"\r\nContent-Type: image/png\r\n\r\n`,
        'utf8',
      );
      const footer = Buffer.from(`\r\n--${boundary}--\r\n`, 'utf8');
      return Buffer.concat([header, file, footer]);
    };

    // Valid PNG -> expect 200
    try {
      const res = await fetch(`${API_URL}/upload/product`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${tokens['seller1@jaz.store']}`,
          'Content-Type': `multipart/form-data; boundary=${boundary}`,
        },
        body: multipart(pngPath, 'file', 'test.png'),
      });
      const body = await res.json().catch(() => null);
      console.log(
        `POST /upload/product valid PNG: Status ${res.status} url=${body?.data?.url || 'n/a'} msg=${body?.message || ''}`,
      );
    } catch (e) {
      console.log(`POST /upload/product valid PNG: ERROR ${e.message}`);
    }

    // .exe renamed to .png -> expect 400 (magic bytes reject)
    try {
      const res = await fetch(`${API_URL}/upload/product`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${tokens['seller1@jaz.store']}`,
          'Content-Type': `multipart/form-data; boundary=${boundary}`,
        },
        body: multipart(exePath, 'file', 'bad.png'),
      });
      const body = await res.json().catch(() => null);
      console.log(
        `POST /upload/product .exe-as-png: Status ${res.status} (Expected 400) ${JSON.stringify(body?.message || body)}`,
      );
    } catch (e) {
      console.log(`POST /upload/product .exe-as-png: ERROR ${e.message}`);
    }
  }
}

main().catch(console.error);
