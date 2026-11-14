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
    { email: 'seller3@jaz.store', password: 'Seller123!' },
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

  console.log('\n--- ADMIN ACCESS TESTS ---');
  await runAdminAccessTests(tokens);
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

  console.log('\n--- ADMIN PAGE ENDPOINT AUDIT ---');
  await runAdminAudit(tokens);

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

async function runAdminAccessTests(tokens) {
  const authHeaders = (email) => ({
    Authorization: `Bearer ${tokens[email]}`,
  });

  const adminRoutes = ['/users', '/seller-profile', '/refunds', '/audit-log'];

  console.log('\n--- ADMIN ACCESS: buyer1 and seller1 (expect 403 on admin-only routes) ---');
  for (const email of ['buyer1@jaz.store', 'seller1@jaz.store']) {
    if (!tokens[email]) continue;
    for (const route of adminRoutes) {
      const res = await fetch(`${API_URL}${route}`, { headers: authHeaders(email) });
      console.log(`GET ${route} as ${email}: Status ${res.status} (Expected 403)`);
    }
  }

  console.log('\n--- SELLER3 APPROVAL FLOW ---');
  if (tokens['admin@jaz.store']) {
    // Find seller3 (pending application)
    const sellersRes = await fetch(`${API_URL}/seller-profile`, {
      headers: authHeaders('admin@jaz.store'),
    });
    const sellersBody = await sellersRes.json();
    const sellers = sellersBody?.data ?? sellersBody;
    const seller3 = Array.isArray(sellers)
      ? sellers.find((s) => s.storeName?.toLowerCase().includes('pending'))
      : null;
    if (seller3) {
      const approvRes = await fetch(`${API_URL}/seller-profile/${seller3.id}/review`, {
        method: 'PATCH',
        headers: { ...authHeaders('admin@jaz.store'), 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'APPROVED' }),
      });
      console.log(
        `PATCH /seller-profile/${seller3.id}/review APPROVED: Status ${approvRes.status} (Expected 200)`,
      );

      // Login as seller3
      const loginRes = await fetch(`${API_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'seller3@jaz.store', password: 'Seller123!' }),
      });
      console.log(
        `Login seller3@jaz.store: Status ${loginRes.status} role=${(await loginRes.json()).user?.role} (Expected SELLER)`,
      );
    } else {
      console.log('seller3 not found in seller profiles');
    }
  }

  console.log('\n--- BUYER BAN/UNBAN FLOW ---');
  if (tokens['admin@jaz.store']) {
    const usersRes = await fetch(`${API_URL}/users`, { headers: authHeaders('admin@jaz.store') });
    const usersBody = await usersRes.json();
    const users = usersBody?.data ?? usersBody;
    const buyer1 = Array.isArray(users) ? users.find((u) => u.email === 'buyer1@jaz.store') : null;
    if (buyer1) {
      const banRes = await fetch(`${API_URL}/users/${buyer1.id}/ban`, {
        method: 'PATCH',
        headers: authHeaders('admin@jaz.store'),
      });
      console.log(`PATCH /users/${buyer1.id}/ban: Status ${banRes.status} (Expected 200)`);

      // Try login as buyer1 - should fail (banned = role BUYER but refresh tokens revoked)
      const loginRes = await fetch(`${API_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'buyer1@jaz.store', password: 'Buyer123!' }),
      });
      await loginRes.json();
      console.log(
        `Login buyer1 after ban: Status ${loginRes.status} (Expected 200 but session revoked)`,
      );

      // Unban
      const unbanRes = await fetch(`${API_URL}/users/${buyer1.id}/unban`, {
        method: 'PATCH',
        headers: authHeaders('admin@jaz.store'),
      });
      console.log(`PATCH /users/${buyer1.id}/unban: Status ${unbanRes.status} (Expected 200)`);
    } else {
      console.log('buyer1 not found in users');
    }
  }

  console.log('\n--- ADMIN CANNOT BAN/DEMOTE SELF ---');
  if (tokens['admin@jaz.store']) {
    const usersRes = await fetch(`${API_URL}/users`, { headers: authHeaders('admin@jaz.store') });
    const usersBody = await usersRes.json();
    const users = usersBody?.data ?? usersBody;
    const admin = Array.isArray(users) ? users.find((u) => u.email === 'admin@jaz.store') : null;
    if (admin) {
      const banSelfRes = await fetch(`${API_URL}/users/${admin.id}/ban`, {
        method: 'PATCH',
        headers: authHeaders('admin@jaz.store'),
      });
      console.log(
        `PATCH /users/${admin.id}/ban (self): Status ${banSelfRes.status} (Expected 400)`,
      );
    }
  }

  console.log('\n--- REFUND RESTORES STOCK ---');
  if (tokens['admin@jaz.store'] && tokens['buyer1@jaz.store']) {
    // Find a DELIVERED order for buyer1
    const ordersRes = await fetch(`${API_URL}/orders`, {
      headers: authHeaders('buyer1@jaz.store'),
    });
    const ordersBody = await ordersRes.json();
    const buyerOrders = ordersBody?.data ?? ordersBody;
    const deliveredOrder = Array.isArray(buyerOrders)
      ? buyerOrders.find((o) => o.status === 'DELIVERED')
      : null;
    if (deliveredOrder) {
      // Get stock before refund
      const beforeRes = await fetch(
        `${API_URL}/products/${deliveredOrder.items?.[0]?.productId}`,
        {},
      );
      const beforeBody = await beforeRes.json();
      const beforeStock = beforeBody?.data?.stock ?? beforeBody?.stock;

      // Create refund request as buyer1
      const createRes = await fetch(`${API_URL}/refunds`, {
        method: 'POST',
        headers: { ...authHeaders('buyer1@jaz.store'), 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderId: deliveredOrder.id, amount: 100, reason: 'Test refund' }),
      });
      console.log(
        `POST /refunds (create): Status ${createRes.status} (201=created, 400=already exists)`,
      );

      const createBody = await createRes.json();
      const refundId = createBody?.data?.id ?? createBody?.id;

      if (createRes.ok && refundId) {
        // Approve refund as admin
        const approveRes = await fetch(`${API_URL}/refunds/${refundId}`, {
          method: 'PATCH',
          headers: { ...authHeaders('admin@jaz.store'), 'Content-Type': 'application/json' },
          body: JSON.stringify({ status: 'APPROVED' }),
        });
        console.log(
          `PATCH /refunds/${refundId} APPROVED: Status ${approveRes.status} (Expected 200)`,
        );

        // Check stock after refund
        const afterRes = await fetch(
          `${API_URL}/products/${deliveredOrder.items?.[0]?.productId}`,
          {},
        );
        const afterBody = await afterRes.json();
        const afterStock = afterBody?.data?.stock ?? afterBody?.stock;
        console.log(
          `Stock before=${beforeStock} after=${afterStock} (restored: ${afterStock > beforeStock})`,
        );
      } else if (createBody?.message?.includes('already exists')) {
        // Refund already exists - find and approve it
        const refundsRes = await fetch(`${API_URL}/refunds`, {
          headers: authHeaders('admin@jaz.store'),
        });
        const refundsBody = await refundsRes.json();
        const refunds = refundsBody?.data ?? refundsBody;
        const existingRefund = Array.isArray(refunds)
          ? refunds.find((r) => r.orderId === deliveredOrder.id && r.status === 'REQUESTED')
          : null;
        if (existingRefund) {
          const approveRes = await fetch(`${API_URL}/refunds/${existingRefund.id}`, {
            method: 'PATCH',
            headers: { ...authHeaders('admin@jaz.store'), 'Content-Type': 'application/json' },
            body: JSON.stringify({ status: 'APPROVED' }),
          });
          console.log(
            `PATCH /refunds/${existingRefund.id} APPROVED (existing): Status ${approveRes.status} (Expected 200)`,
          );

          const afterRes = await fetch(
            `${API_URL}/products/${deliveredOrder.items?.[0]?.productId}`,
            {},
          );
          const afterBody = await afterRes.json();
          const afterStock = afterBody?.data?.stock ?? afterBody?.stock;
          console.log(
            `Stock before=${beforeStock} after=${afterStock} (restored: ${afterStock > beforeStock})`,
          );
        } else {
          console.log(
            `Refund creation result: ${JSON.stringify(createBody?.message || createBody)}`,
          );
        }
      } else {
        console.log(`Refund creation result: ${JSON.stringify(createBody?.message || createBody)}`);
      }
    } else {
      console.log('No delivered order found for buyer1');
    }
  }

  console.log('\n--- COUPON USAGE LIMIT AT CHECKOUT ---');
  if (tokens['admin@jaz.store'] && tokens['buyer1@jaz.store']) {
    const couponsRes = await fetch(`${API_URL}/coupons`, {
      headers: authHeaders('admin@jaz.store'),
    });
    const couponsBody = await couponsRes.json();
    const coupons = couponsBody?.data ?? couponsBody;
    console.log(
      'Available coupons:',
      Array.isArray(coupons) ? coupons.map((c) => c.code).join(', ') : 'none',
    );
    const welcome10 = Array.isArray(coupons) ? coupons.find((c) => c.code === 'WELCOME10') : null;
    if (welcome10) {
      await fetch(`${API_URL}/coupons/${welcome10.id}`, {
        method: 'PATCH',
        headers: { ...authHeaders('admin@jaz.store'), 'Content-Type': 'application/json' },
        body: JSON.stringify({ usedCount: welcome10.usageLimit }),
      });
      const validateRes = await fetch(`${API_URL}/coupons/validate/WELCOME10`, {
        headers: authHeaders('admin@jaz.store'),
      });
      console.log(
        `GET /coupons/validate/WELCOME10 (at limit): Status ${validateRes.status} (Expected 400)`,
      );
      await fetch(`${API_URL}/coupons/${welcome10.id}`, {
        method: 'PATCH',
        headers: { ...authHeaders('admin@jaz.store'), 'Content-Type': 'application/json' },
        body: JSON.stringify({ usedCount: 0 }),
      });
    } else {
      console.log('WELCOME10 coupon not found (skipping limit test)');
    }
  } else {
    console.log('Skipping coupon limit test (need admin and buyer1 tokens)');
  }

  console.log('\n--- AUDIT LOG SHOWS ACTIONS ---');
  if (tokens['admin@jaz.store']) {
    const auditRes = await fetch(`${API_URL}/audit-log`, {
      headers: authHeaders('admin@jaz.store'),
    });
    const auditBody = await auditRes.json();
    const auditLogs = auditBody?.data ?? auditBody;
    const actions = Array.isArray(auditLogs) ? auditLogs.map((l) => l.action) : [];
    const hasSellerAction = actions.some((a) => a?.includes('seller'));
    const hasUserAction = actions.some((a) => a?.includes('user'));
    const hasRefundAction = actions.some((a) => a?.includes('refund'));
    console.log(`Audit log entries: ${Array.isArray(auditLogs) ? auditLogs.length : 0}`);
    console.log(`Has seller action: ${hasSellerAction} (Expected true)`);
    console.log(`Has user action: ${hasUserAction} (Expected true)`);
    console.log(`Has refund action: ${hasRefundAction} (Expected true)`);
  }

  console.log('\n--- SECURITY HARDENING TESTS ---');
  await runSecurityTests(tokens);
}

async function runSecurityTests(tokens) {
  const authHeaders = (email) => ({ Authorization: `Bearer ${tokens[email]}` });
  // 1. Rate limit returns 429
  if (tokens['buyer1@jaz.store']) {
    const promises = [];
    for (let i = 0; i < 25; i++) {
      promises.push(fetch(`${API_URL}/notifications/unread-count`, {
        headers: authHeaders('buyer1@jaz.store'),
      }));
    }
    const results = await Promise.all(promises);
    const rateLimited = results.some((r) => r.status === 429);
    console.log(`Rate limit test: ${rateLimited ? 'PASS (429 returned)' : 'FAIL (no 429)'}`);
  }

  // 2. Account lockout - fail login 5+ times
  if (tokens['buyer1@jaz.store']) {
    let locked = false;
    for (let i = 0; i < 6; i++) {
      const res = await fetch(`${API_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'buyer1@jaz.store', password: 'WrongPassword1!' }),
      });
      if (res.status === 401 && i >= 4) {
        const body = await res.json().catch(() => ({}));
        if (body?.message?.includes('locked')) {
          locked = true;
        }
      }
    }
    console.log(`Account lockout test: ${locked ? 'PASS (locked after 5 failures)' : 'FAIL (not locked)'}`);

    // Reset by logging in correctly
    await fetch(`${API_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'buyer1@jaz.store', password: 'Buyer123!' }),
    });
  }

  // 3. Oversized body rejected
  const oversized = 'x'.repeat(2 * 1024 * 1024); // 2 MB
  const oversizedRes = await fetch(`${API_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: oversized, password: 'x' }),
  });
  console.log(`Oversized body test: ${oversizedRes.status === 413 || oversizedRes.status === 400 ? 'PASS (rejected)' : 'FAIL (status ' + oversizedRes.status + ')'}`);

  // 4. Unknown fields rejected
  const unknownRes = await fetch(`${API_URL}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'sec-test@jaz.store', password: 'SecTest123!', name: 'Sec Test', unknownField: 'bad' }),
  });
  console.log(`Unknown fields test: ${unknownRes.status === 400 ? 'PASS (rejected)' : 'FAIL (status ' + unknownRes.status + ')'}`);
}

async function runAdminAudit(tokens) {
  const authHeaders = (email) => ({
    Authorization: `Bearer ${tokens[email]}`,
  });

  const cases = [
    { page: 'admin/overview', email: 'admin@jaz.store', endpoint: '/users' },
    { page: 'admin/overview', email: 'admin@jaz.store', endpoint: '/products?limit=100' },
    { page: 'admin/overview', email: 'admin@jaz.store', endpoint: '/orders' },
    { page: 'admin/overview', email: 'admin@jaz.store', endpoint: '/seller-profile' },
    { page: 'admin/users', email: 'admin@jaz.store', endpoint: '/users' },
    { page: 'admin/sellers', email: 'admin@jaz.store', endpoint: '/seller-profile' },
    { page: 'admin/products', email: 'admin@jaz.store', endpoint: '/products?limit=100' },
    { page: 'admin/categories', email: 'admin@jaz.store', endpoint: '/categories' },
    { page: 'admin/orders', email: 'admin@jaz.store', endpoint: '/orders' },
    { page: 'admin/coupons', email: 'admin@jaz.store', endpoint: '/coupons' },
    { page: 'admin/refunds', email: 'admin@jaz.store', endpoint: '/refunds' },
    { page: 'admin/reports', email: 'admin@jaz.store', endpoint: '/reports' },
    { page: 'admin/audit-log', email: 'admin@jaz.store', endpoint: '/audit-log' },
  ];

  console.log('page'.padEnd(20) + '| endpoint'.padEnd(32) + '| status | real-data | problems');
  console.log('-'.repeat(95));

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
        c.endpoint.padEnd(30) +
        '| ' +
        String(status).padEnd(6) +
        '| ' +
        realData.padEnd(8) +
        '| ' +
        (problems.length ? problems.join('; ') : 'ok'),
    );
  }
}
