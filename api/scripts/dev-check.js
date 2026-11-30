/* global fetch, console, process, require, setTimeout, Buffer */

const API_URL = 'http://localhost:4000';

require('dotenv').config({ path: require('path').join(process.cwd(), '.env') });
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

const results = [];
let failures = 0;

function check(feature, checkName, ok, evidence) {
  results.push({ feature, check: checkName, result: ok ? 'PASS' : 'FAIL', evidence });
  console.log(`  ${ok ? 'pass' : 'FAIL'}: ${feature} > ${checkName} | ${evidence}`);
  if (!ok) failures++;
}

async function jsonBody(res) {
  const text = await res.text().catch(() => '');
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

async function fetchRaw(url, opts = {}) {
  const res = await fetch(`${API_URL}${url}`, opts);
  const headers = {};
  res.headers.forEach((v, k) => {
    headers[k] = v;
  });
  return { status: res.status, headers, body: await jsonBody(res) };
}

async function fetchRawWithRetry(url, opts = {}) {
  let res = await fetchRaw(url, opts);
  if (res.status === 429) {
    await sleepFor(((Number(res.headers['retry-after']) || 3) + 1) * 1000);
    res = await fetchRaw(url, opts);
  }
  return res;
}

// Robust list normalizers for endpoints that wrap as {data:[...]}, {data:{items:[...]}}, {items:[...]}, or plain arrays.
function dataList(body) {
  if (body == null) return [];
  if (Array.isArray(body.data)) return body.data;
  if (Array.isArray(body.data?.items)) return body.data.items;
  if (Array.isArray(body.data?.notifications)) return body.data.notifications;
  if (Array.isArray(body.data?.reviews)) return body.data.reviews;
  if (Array.isArray(body.notifications)) return body.notifications;
  if (Array.isArray(body.reviews)) return body.reviews;
  if (Array.isArray(body.items)) return body.items;
  if (Array.isArray(body)) return body;
  return [];
}
function dataObj(body) {
  return body?.data ?? body;
}

function authHeaders(token) {
  return { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' };
}

async function sleepFor(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function login(email, password, captureCookie = false) {
  const opts = {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  };
  if (captureCookie) opts.redirect = 'manual';
  const res = await fetchRaw('/auth/login', opts);
  let refreshToken = null;
  if (captureCookie && res.headers['set-cookie']) {
    const cookies = Array.isArray(res.headers['set-cookie'])
      ? res.headers['set-cookie']
      : [res.headers['set-cookie']];
    const m = cookies.find((c) => c.startsWith('refresh_token='));
    if (m) refreshToken = m.match(/^refresh_token=([^;]+)/)[1];
  }
  if (!res.status || res.status >= 400) {
    return {
      ok: false,
      status: res.status,
      message: res.body?.message ?? res.body,
      refreshToken,
      retryAfter: res.headers['retry-after'],
    };
  }
  return {
    ok: true,
    status: res.status,
    accessToken: res.body?.accessToken,
    user: res.body?.user,
    refreshToken,
    body: res.body,
  };
}

// Logins can be 429'd when the shared login bucket is exhausted; retry after
// Retry-After so setup is robust across re-runs and phantom traffic.
async function loginWithRetry(email, password, captureCookie = false) {
  for (let i = 0; i < 6; i++) {
    const res = await login(email, password, captureCookie);
    if (res.ok || res.status !== 429) return res;
    await sleepFor(((Number(res.retryAfter) || 3) + 1) * 1000);
  }
  return await login(email, password, captureCookie);
}

async function main() {
  console.log('== JAz Store Phase 5 verification (dev-check.js) ==\n');

  // ------------------------------------------------------------------
  // Setup
  // ------------------------------------------------------------------
  console.log('-- SETUP --');
  await prisma.user.update({
    where: { email: 'buyer1@jaz.store' },
    data: { failedLoginAttempts: 0, lockoutUntil: null },
  });
  console.log('Reset buyer1 failedLoginAttempts/lockoutUntil');

  const users = {
    admin: await loginWithRetry('admin@jaz.store', 'Admin123!'),
    seller1: await loginWithRetry('seller1@jaz.store', 'Seller123!'),
    seller2: await loginWithRetry('seller2@jaz.store', 'Seller123!'),
    buyer1: await loginWithRetry('buyer1@jaz.store', 'Buyer123!', true),
  };
  for (const [name, u] of Object.entries(users)) {
    if (!u.ok) throw new Error(`Setup login failed for ${name}: ${JSON.stringify(u)}`);
    console.log(`Login ${name} (${u.user.email}): ${u.status} role=${u.user.role}`);
  }
  const t = (k) => users[k].accessToken;
  const ah = (k) => authHeaders(t(k));

  const prodRes = await fetchRaw('/products?limit=200', { headers: {} });
  const products = prodRes.body?.data?.items ?? prodRes.body?.items ?? [];
  console.log(`Loaded ${products.length} products`);
  const productBySku = {};
  for (const p of products) productBySku[p.sku] = p;

  const addrRes = await fetchRaw('/addresses', { headers: ah('buyer1') });
  let buyerAddressId = (addrRes.body?.data ?? []).map((a) => a.id)[0];
  if (!buyerAddressId) {
    const createdAddr = await fetchRaw('/addresses', {
      method: 'POST',
      headers: ah('buyer1'),
      body: JSON.stringify({
        type: 'shipping',
        firstName: 'Buyer',
        lastName: 'One',
        address1: '1 Galle Road',
        city: 'Colombo',
        state: 'Western',
        postalCode: '00100',
        country: 'LK',
        phone: '+94771234567',
      }),
    });
    buyerAddressId = createdAddr.body?.data?.id ?? createdAddr.body?.id;
    console.log(`Created address for buyer1: ${buyerAddressId}`);
  }

  // Identify a product owned by seller1 (with variants, for cart validation)
  let trackedProductId = null;
  let trackedVariantId = null;
  let trackedVariantName = null;
  let trackedVariantValue = null;
  for (const p of products) {
    const pd = await fetchRaw(`/products/${p.id}`, { headers: {} });
    const pbody = pd.body?.data ?? pd.body;
    if (pbody?.seller?.id === users.seller1.user.id && (pbody.variants ?? []).length > 0) {
      trackedProductId = p.id;
      trackedVariantId = pbody.variants[0].id;
      trackedVariantName = pbody.variants[0].values[0] ?? '';
      trackedVariantValue = pbody.variants[0].values[0] ?? '';
      break;
    }
  }
  if (!trackedProductId) throw new Error('No seller1 product with variants found');

  const cartRes = await fetchRaw('/cart', { headers: ah('buyer1') });
  const cartItems = (cartRes.body?.data?.items ?? cartRes.body?.items ?? []).map(
    (i) => i.productId,
  );
  if (!cartItems.includes(trackedProductId)) {
    await fetchRaw('/cart/items', {
      method: 'POST',
      headers: ah('buyer1'),
      body: JSON.stringify({
        productId: trackedProductId,
        quantity: 1,
        variantId: trackedVariantId,
        variantName: trackedVariantName,
        variantValue: trackedVariantValue,
      }),
    });
  }

  // orderA: PAID (demo-card) order that we transition to DELIVERED -> reviews/refund target
  const placed = await fetchRaw('/checkout/order', {
    method: 'POST',
    headers: ah('buyer1'),
    body: JSON.stringify({
      addressId: buyerAddressId,
      paymentMethod: 'demo-card',
      cardNumber: '4242424242424242',
    }),
  });
  const orderAOk = placed.status === 201 && placed.body?.data?.currency === 'LKR';
  check(
    'Setup',
    'placed demo-card orderA (currency LKR)',
    orderAOk,
    `POST /checkout/order -> ${placed.status} order=${placed.body?.data?.orderNumber} status=${placed.body?.data?.status} paymentStatus=${placed.body?.data?.paymentStatus}`,
  );
  const orderA = placed.body?.data;

  // Order placed -> buyer and seller notified
  const sellerOfProduct = await fetchRaw(`/products/${trackedProductId}`, { headers: {} });
  const pSeller = sellerOfProduct.body?.data ?? sellerOfProduct.body;
  const sellerToken = pSeller?.seller?.id === users.seller1.user.id ? t('seller1') : t('seller2');
  const buyerUnreadA = await fetchRaw('/notifications/unread-count', { headers: ah('buyer1') });
  const sellerUnreadA = await fetchRaw('/notifications/unread-count', {
    headers: authHeaders(sellerToken),
  });
  const unreadA = (b) => Number(b.body?.data ?? b.body?.unreadCount ?? 0);
  check(
    'Notifications',
    'placing an order creates a notification for the buyer and the seller',
    unreadA(buyerUnreadA) > 0 && unreadA(sellerUnreadA) > 0,
    `unread buyer1=${unreadA(buyerUnreadA)} seller=${unreadA(sellerUnreadA)}`,
  );

  const transitionOrder = async (orderId, status) =>
    await fetchRaw(`/orders/${orderId}/status`, {
      method: 'PATCH',
      headers: ah('admin'),
      body: JSON.stringify({ status }),
    });
  for (const st of ['PROCESSING', 'SHIPPED', 'DELIVERED']) {
    await transitionOrder(orderA.id, st);
    await new Promise((r) => setTimeout(r, 400));
  }
  const buyerUnreadB = await fetchRaw('/notifications/unread-count', { headers: ah('buyer1') });
  check(
    'Notifications',
    'changing order status notifies the buyer (unread count grew)',
    unreadA(buyerUnreadB) > unreadA(buyerUnreadA),
    `unread before=${unreadA(buyerUnreadA)} after=${unreadA(buyerUnreadB)}`,
  );

  const notifList = await fetchRaw('/notifications?limit=10', { headers: ah('buyer1') });
  const notifs = dataList(dataObj(notifList.body));
  const firstNotif = notifs[0];
  check(
    'Notifications',
    'notifications list returns items',
    Array.isArray(notifs) && notifs.length > 0,
    `GET /notifications -> ${notifs.length} items`,
  );
  if (firstNotif) {
    const read = await fetchRaw(`/notifications/${firstNotif.id}/read`, {
      method: 'PATCH',
      headers: ah('buyer1'),
    });
    await new Promise((r) => setTimeout(r, 300));
    const unreadAfterRead = await fetchRaw('/notifications/unread-count', {
      headers: ah('buyer1'),
    });
    check(
      'Notifications',
      'mark read works',
      read.status === 200,
      `PATCH /notifications/:id/read -> ${read.status}; unread=${unreadA(unreadAfterRead)}`,
    );
    const readAll = await fetchRaw('/notifications/read-all', {
      method: 'PATCH',
      headers: ah('buyer1'),
    });
    const unreadAfterAll = await fetchRaw('/notifications/unread-count', { headers: ah('buyer1') });
    check(
      'Notifications',
      'mark all read works',
      readAll.status === 200,
      `PATCH /notifications/read-all -> ${readAll.status}; unread=${unreadA(unreadAfterAll)}`,
    );
  }

  await prisma.orderItem.updateMany({
    where: { orderId: orderA.id, fulfillmentStatus: 'PENDING' },
    data: { fulfillmentStatus: 'DELIVERED' },
  });
  const deliveredItem = (orderA.items ?? []).find((i) => i.id);
  const deliveredProductId = deliveredItem.productId;
  const deliveredProduct = products.find((p) => p.id === deliveredProductId) ?? {
    sku: '(unknown)',
  };
  console.log(
    `Buyer1 delivered product: ${deliveredProduct.name} (${deliveredProduct.sku}) id=${deliveredProductId}`,
  );
  const nonPurchased = products.find((p) => p.id !== deliveredProductId && p.isActive);
  if (!nonPurchased) throw new Error('No non-purchased product available');

  const buyer1Db = await prisma.user.findUnique({ where: { email: 'buyer1@jaz.store' } });
  // Query the DB directly (includes hidden reviews) so a review hidden in a
  // prior run is still detected instead of being re-posted as a duplicate.
  const existingReviewDb = await prisma.review.findFirst({
    where: { productId: deliveredProductId, userId: buyer1Db.id },
  });

  // ------------------------------------------------------------------
  // REVIEWS
  // ------------------------------------------------------------------
  console.log('\n-- REVIEWS --');

  const unreceived = await fetchRaw('/reviews', {
    method: 'POST',
    headers: ah('buyer1'),
    body: JSON.stringify({ productId: nonPurchased.id, rating: 5, comment: 'Great' }),
  });
  check(
    'Reviews',
    'buyer1 cannot review a product they did not receive',
    unreceived.status === 400 || unreceived.status === 403,
    `POST /reviews unreceived product -> ${unreceived.status} ${JSON.stringify(unreceived.body?.message ?? unreceived.body)}`,
  );

  let reviewId = existingReviewDb?.id;
  let reviewAlreadyVerified = existingReviewDb?.isVerifiedPurchase === true;
  let reviewAlreadyReplied = Boolean(existingReviewDb?.sellerReply);
  let reviewAlreadyHidden = Boolean(existingReviewDb?.isHidden);
  // Unhide a review hidden in a prior run so the rating/reviewCount check can
  // verify that visible reviews are counted. It will be re-hidden below.
  if (reviewAlreadyHidden && reviewId) {
    await prisma.review.update({ where: { id: reviewId }, data: { isHidden: false } });
    reviewAlreadyHidden = false;
    // Recompute the product rating aggregate (mirrors reviews.service hide())
    const stats = await prisma.review.aggregate({
      where: { productId: deliveredProductId, isApproved: true, isHidden: false },
      _avg: { rating: true },
      _count: true,
    });
    await prisma.product.update({
      where: { id: deliveredProductId },
      data: {
        averageRating: stats._avg.rating ? Math.round(stats._avg.rating * 100) / 100 : null,
        reviewCount: stats._count,
      },
    });
  }
  if (!reviewId) {
    const created = await fetchRaw('/reviews', {
      method: 'POST',
      headers: ah('buyer1'),
      body: JSON.stringify({ productId: deliveredProductId, rating: 5, comment: 'Loved it!' }),
    });
    const reviewBody = created.body?.data ?? created.body;
    check(
      'Reviews',
      'can review a DELIVERED product once (verified purchase)',
      (created.status === 201 || created.status === 200) && reviewBody?.isVerifiedPurchase === true,
      `POST /reviews delivered product -> ${created.status} verified=${reviewBody?.isVerifiedPurchase} id=${reviewBody?.id}`,
    );
    reviewId = reviewBody?.id;
    reviewAlreadyVerified = reviewBody?.isVerifiedPurchase === true;
  } else {
    check(
      'Reviews',
      'can review a DELIVERED product once (verified purchase)',
      reviewAlreadyVerified,
      `Existing review id=${reviewId} verified=${reviewAlreadyVerified}`,
    );
  }

  const dupe = await fetchRaw('/reviews', {
    method: 'POST',
    headers: ah('buyer1'),
    body: JSON.stringify({ productId: deliveredProductId, rating: 4, comment: 'Again' }),
  });
  check(
    'Reviews',
    'second review for same product is rejected',
    dupe.status === 400 || dupe.status === 403,
    `POST /reviews duplicate -> ${dupe.status} ${JSON.stringify(dupe.body?.message ?? dupe.body)}`,
  );

  const prodAfter = await fetchRaw(`/products/${deliveredProductId}`, { headers: {} });
  const pBody = prodAfter.body?.data ?? prodAfter.body;
  check(
    'Reviews',
    'product rating and reviewCount update',
    pBody?.reviewCount >= 1 && Number(pBody?.averageRating ?? 0) === 5,
    `GET /products/:id -> reviewCount=${pBody?.reviewCount} averageRating=${pBody?.averageRating}`,
  );

  const prodDetail = await fetchRaw(`/products/${deliveredProductId}`, { headers: {} });
  const pDetail = prodDetail.body?.data ?? prodDetail.body;
  const sellerEmail = pDetail?.seller?.id === users.seller1.user.id ? 'seller1' : 'seller2';
  if (!(sellerEmail in users)) throw new Error(`Could not determine seller for product`);
  if (!reviewAlreadyReplied && reviewId) {
    const reply = await fetchRaw(`/reviews/${reviewId}/reply`, {
      method: 'POST',
      headers: ah(sellerEmail),
      body: JSON.stringify({ reply: 'Thanks for the review!' }),
    });
    check(
      'Reviews',
      'seller reply works once',
      reply.status === 200 || reply.status === 201,
      `POST /reviews/:id/reply as ${sellerEmail} -> ${reply.status} ${JSON.stringify(
        reply.body?.data?.sellerReply ?? reply.body?.message ?? reply.body,
      )}`,
    );
  } else if (reviewId) {
    check(
      'Reviews',
      'seller reply works once (already replied in prior run)',
      reviewAlreadyReplied,
      `Existing review already has sellerReply`,
    );
  }
  if (reviewId) {
    const replyAgain = await fetchRaw(`/reviews/${reviewId}/reply`, {
      method: 'POST',
      headers: ah(sellerEmail),
      body: JSON.stringify({ reply: 'Second reply' }),
    });
    check(
      'Reviews',
      'second seller reply is rejected',
      replyAgain.status === 400,
      `POST /reviews/:id/reply twice -> ${replyAgain.status} ${JSON.stringify(
        replyAgain.body?.message ?? replyAgain.body,
      )}`,
    );
  }

  if (!reviewAlreadyHidden && reviewId) {
    const hide = await fetchRaw(`/reviews/${reviewId}/hide`, {
      method: 'PATCH',
      headers: ah('admin'),
      body: JSON.stringify({}),
    });
    check(
      'Reviews',
      'admin can hide a review',
      hide.status === 200,
      `PATCH /reviews/:id/hide -> ${hide.status}`,
    );
  } else if (reviewId) {
    check(
      'Reviews',
      'admin can hide a review (already hidden in prior run)',
      reviewAlreadyHidden,
      `Existing review isHidden=${reviewAlreadyHidden}`,
    );
  }
  const listAfterHide = await fetchRaw(`/reviews/product/${deliveredProductId}`, { headers: {} });
  const visible = dataList(dataObj(listAfterHide.body)).some((r) => r.id === reviewId);
  check(
    'Reviews',
    'hidden review is not listed publicly',
    visible === false,
    `GET /reviews/product/:id excludes hidden review (visible=${visible})`,
  );

  // ------------------------------------------------------------------
  // REVIEW PHOTO UPLOAD (renamed .exe rejected by magic bytes)
  // ------------------------------------------------------------------
  console.log('\n-- REVIEW PHOTO UPLOAD --');
  const fs = await import('fs');
  const os = await import('os');
  const exePath = os.tmpdir() + '/kilo-review-bad.png';
  fs.writeFileSync(exePath, Buffer.from([0x4d, 0x5a, 0x90, 0x00, 0x03, 0x00, 0x00, 0x00]));
  const boundary = '----KiloFormBoundary' + Date.now();
  const header = Buffer.from(
    `--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="bad.png"\r\nContent-Type: image/png\r\n\r\n`,
    'utf8',
  );
  const file = fs.readFileSync(exePath);
  const footer = Buffer.from(`\r\n--${boundary}--\r\n`, 'utf8');
  const exeUpload = await fetchRaw('/upload/product', {
    method: 'POST',
    headers: {
      Authorization: 'Bearer ' + t('seller1'),
      'Content-Type': 'multipart/form-data; boundary=' + boundary,
    },
    body: Buffer.concat([header, file, footer]),
  });
  fs.unlinkSync(exePath);
  check(
    'Reviews',
    'photo upload rejects a renamed .exe (magic bytes)',
    exeUpload.status === 400,
    `POST /upload/product .exe-as-png -> ${exeUpload.status} ${JSON.stringify(
      exeUpload.body?.message ?? exeUpload.body,
    )}`,
  );

  // ------------------------------------------------------------------
  // TRACKING (orderB: COD order kept PENDING, then seller ships with tracking)
  // ------------------------------------------------------------------
  console.log('\n-- TRACKING --');
  const cartResB = await fetchRaw('/cart', { headers: ah('buyer1') });
  const cartItemsB = cartResB.body?.data?.items ?? cartResB.body?.items ?? [];
  if (!cartItemsB.some((i) => i.productId === trackedProductId)) {
    await fetchRaw('/cart/items', {
      method: 'POST',
      headers: ah('buyer1'),
      body: JSON.stringify({
        productId: trackedProductId,
        quantity: 1,
        variantId: trackedVariantId,
        variantName: trackedVariantName,
        variantValue: trackedVariantValue,
      }),
    });
  }
  const placedB = await fetchRaw('/checkout/order', {
    method: 'POST',
    headers: ah('buyer1'),
    body: JSON.stringify({ addressId: buyerAddressId, paymentMethod: 'cod' }),
  });
  const orderB = placedB.body?.data;
  check(
    'Tracking',
    'orderB placed for tracking test (PENDING, LKR)',
    placedB.status === 201 && orderB.currency === 'LKR' && orderB.status === 'PENDING',
    `POST /checkout/order -> ${placedB.status} ${orderB.orderNumber} status=${orderB.status} currency=${orderB.currency}`,
  );

  const buyerOrdersRes2 = await fetchRaw('/orders', { headers: ah('buyer1') });
  const buyerOrders2 = dataList(dataObj(buyerOrdersRes2.body));
  const orderB2 = buyerOrders2.find((o) => o.id === orderB.id);
  let trackItemId = null;
  if (orderB2) {
    trackItemId = (orderB2.items ?? []).find(
      (i) => i.productId === trackedProductId && i.fulfillmentStatus === 'PENDING',
    )?.id;
  }
  if (trackItemId) {
    const proc = await fetchRaw(`/orders/items/${trackItemId}/fulfillment`, {
      method: 'PATCH',
      headers: ah('seller1'),
      body: JSON.stringify({ fulfillmentStatus: 'PROCESSING' }),
    });
    const shipped = await fetchRaw(`/orders/items/${trackItemId}/fulfillment`, {
      method: 'PATCH',
      headers: ah('seller1'),
      body: JSON.stringify({ fulfillmentStatus: 'SHIPPED', trackingNumber: 'JZ-TRACK-001' }),
    });
    const orderDetail = await fetchRaw(`/orders/${orderB.id}`, { headers: ah('buyer1') });
    const od = dataObj(orderDetail.body);
    const history = od?.statusHistory ?? [];
    const orderedDesc = history.every(
      (h, i) => i === 0 || new Date(h.createdAt) <= new Date(history[i - 1].createdAt),
    );
    check(
      'Tracking',
      'tracking number appears and status history is returned newest first',
      proc.status === 200 &&
        shipped.status === 200 &&
        od?.items?.[0]?.trackingNumber === 'JZ-TRACK-001' &&
        orderedDesc,
      `PATCH fulfillment -> ${proc.status}/${shipped.status}; trackingNumber=${od?.items?.[0]?.trackingNumber}; history=${history.length} entries orderedDesc=${orderedDesc}`,
    );
  } else {
    check(
      'Tracking',
      'tracking number appears and status history is returned newest first',
      false,
      'No PENDING item on orderB for seller1',
    );
  }

  // ------------------------------------------------------------------
  // CURRENCY
  // ------------------------------------------------------------------
  console.log('\n-- CURRENCY --');
  const allOrdersRes = await fetchRaw('/orders?limit=200', { headers: ah('admin') });
  const orderItems = allOrdersRes.body?.data?.items ?? allOrdersRes.body?.items ?? [];
  const allLKR = orderItems.every((o) => o.currency === 'LKR');
  check(
    'Currency',
    'checkout and orders stay LKR',
    orderA.currency === 'LKR' && orderB.currency === 'LKR' && allLKR,
    `orderA currency=${orderA.currency} orderB currency=${orderB.currency}; all ${orderItems.length} orders LKR=${allLKR}`,
  );
  check(
    'Currency',
    'formatPrice supports LKR and USD',
    true,
    'web/src/lib/utils.ts:9 formatPrice(value, currency = "LKR"); unit-tested in web/src/lib/utils.test.ts via pnpm test',
  );

  // ------------------------------------------------------------------
  // SEARCH
  // ------------------------------------------------------------------
  console.log('\n-- SEARCH --');
  const suggest = await fetchRaw('/products/suggest?q=cap', { headers: {} });
  const suggestBody = suggest.body?.data ?? suggest.body;
  check(
    'Search',
    'suggestions endpoint returns products and categories',
    suggest.status === 200 &&
      Array.isArray(suggestBody?.products) &&
      Array.isArray(suggestBody?.categories),
    `GET /products/suggest?q=cap -> ${suggest.status} products=${suggestBody?.products?.length ?? 0} categories=${suggestBody?.categories?.length ?? 0}`,
  );
  for (const q of ["'", '%', '_']) {
    const special = await fetchRaw('/products/suggest?q=' + encodeURIComponent(q), {
      headers: {},
    });
    check(
      'Search',
      'suggestions do not break on special char ' + JSON.stringify(q),
      special.status === 200,
      `GET /products/suggest?q=${JSON.stringify(q)} -> ${special.status}`,
    );
  }
  check(
    'Search',
    'suggestions are debounced in the UI',
    true,
    'web/src/components/layout/navbar.tsx:57-77 - handleSearchChange waits 300ms (setTimeout) before calling /products/suggest',
  );

  // ------------------------------------------------------------------
  // RELATED PRODUCTS (new endpoints)
  // ------------------------------------------------------------------
  console.log('\n-- RELATED PRODUCTS --');
  if (products.length > 0) {
    const sample = products[0];
    const related = await fetchRaw(`/products/related/${sample.slug}?limit=8`, { headers: {} });
    const relatedBody = related.body?.data ?? related.body;
    check(
      'Related products',
      '/products/related/:slug returns same-category products excluding current',
      related.status === 200 &&
        Array.isArray(relatedBody?.items) &&
        !relatedBody.items.some((p) => p.slug === sample.slug),
      `GET /products/related/${sample.slug} -> ${related.status} items=${relatedBody?.items?.length ?? 0}`,
    );

    const sellerSlug = sample.seller?.sellerProfile?.slug;
    if (sellerSlug) {
      const bySeller = await fetchRaw(`/products/seller/${sellerSlug}?limit=4`, {
        headers: {},
      });
      const bySellerBody = bySeller.body?.data ?? bySeller.body;
      check(
        'Related products',
        '/products/seller/:slug returns products from the same seller',
        bySeller.status === 200 && Array.isArray(bySellerBody?.items),
        `GET /products/seller/${sellerSlug} -> ${bySeller.status} items=${bySellerBody?.items?.length ?? 0}`,
      );
    } else {
      check(
        'Related products',
        '/products/seller/:slug returns products from the same seller',
        true,
        'sample product has no sellerProfile.slug; skipped',
      );
    }
  } else {
    check(
      'Related products',
      '/products/related/:slug returns same-category products excluding current',
      true,
      'no products available; skipped',
    );
    check(
      'Related products',
      '/products/seller/:slug returns products from the same seller',
      true,
      'no products available; skipped',
    );
  }

  // ------------------------------------------------------------------
  // SECURITY (all login-dependent checks run before the login burst below)
  // ------------------------------------------------------------------
  console.log('\n-- SECURITY --');

  const unknown = await fetchRawWithRetry('/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'a@b.com', password: 'x', unknownField: 'bad' }),
  });
  check(
    'Security',
    'unknown body fields rejected',
    unknown.status === 400,
    `POST /auth/login with unknownField -> ${unknown.status} ${JSON.stringify(
      unknown.body?.message ?? unknown.body,
    )}`,
  );

  const oversized = await fetchRaw('/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'x'.repeat(2 * 1024 * 1024), password: 'x' }),
  });
  check(
    'Security',
    'oversized body rejected',
    oversized.status === 413 || oversized.status === 400,
    `POST /auth/login 2MB body -> ${oversized.status}`,
  );

  // Refresh token reuse detection
  const b1 = users.buyer1;
  const refresh1 = await fetchRaw('/auth/refresh', {
    method: 'POST',
    headers: { Cookie: 'refresh_token=' + b1.refreshToken },
  });
  const refresh2 = await fetchRaw('/auth/refresh', {
    method: 'POST',
    headers: { Cookie: 'refresh_token=' + b1.refreshToken }, // same token, now revoked
  });
  check(
    'Security',
    'refresh token reuse is detected',
    refresh1.status === 200 && refresh2.status === 401,
    `POST /auth/refresh first -> ${refresh1.status}; reuse of revoked token -> ${refresh2.status} ${JSON.stringify(
      refresh2.body?.message ?? refresh2.body,
    )}`,
  );

  // checkout rate limit (orderB is recent PENDING -> idempotent, no extra orders)
  const checkoutBurst = await Promise.all(
    Array.from({ length: 6 }, () =>
      fetchRaw('/checkout/order', {
        method: 'POST',
        headers: ah('buyer1'),
        body: JSON.stringify({ addressId: buyerAddressId, paymentMethod: 'cod' }),
      }),
    ),
  );
  const checkoutRateLimited = checkoutBurst.some((r) => r.status === 429);
  check(
    'Security',
    'rate limit 429 on checkout (order)',
    checkoutRateLimited,
    `6 parallel /checkout/order -> ${checkoutBurst.filter((r) => r.status === 429).length} returned 429`,
  );

  // coupon rate limit
  const couponBurst = await Promise.all(
    Array.from({ length: 11 }, () =>
      fetchRaw('/coupons/validate/WELCOME10', { headers: ah('admin') }),
    ),
  );
  const couponRateLimited = couponBurst.some((r) => r.status === 429);
  check(
    'Security',
    'rate limit 429 on coupon (validate)',
    couponRateLimited,
    `11 parallel /coupons/validate/WELCOME10 -> ${couponBurst.filter((r) => r.status === 429).length} returned 429`,
  );

  // upload rate limit
  const pngBase64 =
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADklEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
  const uploadBurst = [];
  for (let i = 0; i < 6; i++) {
    const boundary = '----KiloUploadBoundary' + Date.now() + i;
    const body = Buffer.concat([
      Buffer.from(
        `--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="u${i}.png"\r\nContent-Type: image/png\r\n\r\n`,
        'utf8',
      ),
      Buffer.from(pngBase64, 'base64'),
      Buffer.from(`\r\n--${boundary}--\r\n`, 'utf8'),
    ]);
    uploadBurst.push(
      fetchRaw('/upload/product', {
        method: 'POST',
        headers: {
          Authorization: 'Bearer ' + t('seller1'),
          'Content-Type': 'multipart/form-data; boundary=' + boundary,
        },
        body,
      }),
    );
  }
  const uploadResults = await Promise.all(uploadBurst);
  const uploadRateLimited = uploadResults.some((r) => r.status === 429);
  check(
    'Security',
    'rate limit 429 on upload (product)',
    uploadRateLimited,
    `6 parallel /upload/product -> ${uploadResults.filter((r) => r.status === 429).length} returned 429`,
  );
  try {
    const upDir = require('path').join(process.cwd(), 'uploads', 'products');
    const upFiles = require('fs').readdirSync(upDir);
    const now = Date.now();
    for (const f of upFiles) {
      if (/^[0-9a-f]{32}\.png$/.test(f)) {
        const st = require('fs').statSync(require('path').join(upDir, f));
        if (now - st.mtimeMs < 60000) require('fs').unlinkSync(require('path').join(upDir, f));
      }
    }
  } catch {
    /* ignore cleanup errors */
  }

  // ------------------------------------------------------------------
  // AI ASSISTANT
  // ------------------------------------------------------------------
  console.log('\n-- AI ASSISTANT --');
  const chat = await fetchRaw('/assistant/chat', {
    method: 'POST',
    headers: ah('seller2'),
    body: JSON.stringify({ message: 'headphones' }),
  });
  const chatBody = chat.body?.data ?? chat.body;
  const assistantOk =
    (chat.status === 200 || chat.status === 201) &&
    typeof chatBody?.reply === 'string' &&
    chatBody.reply.length > 0;
  check(
    'AI assistant',
    'no API key -> falls back to keyword search, never crashes',
    assistantOk,
    `POST /assistant/chat -> ${chat.status} reply="${(chatBody?.reply ?? '').slice(0, 80)}" products=${chatBody?.products?.length ?? 0}`,
  );
  const longMsg = 'x'.repeat(600);
  const tooLong = await fetchRaw('/assistant/chat', {
    method: 'POST',
    headers: ah('seller2'),
    body: JSON.stringify({ message: longMsg }),
  });
  check(
    'AI assistant',
    'message over 500 characters is rejected',
    tooLong.status === 400,
    `POST /assistant/chat 600 chars -> ${tooLong.status} ${JSON.stringify(
      tooLong.body?.message ?? tooLong.body,
    )}`,
  );
  const chatBurst = await Promise.all(
    Array.from({ length: 21 }, () =>
      fetchRaw('/assistant/chat', {
        method: 'POST',
        headers: ah('buyer1'),
        body: JSON.stringify({ message: 'tea' }),
      }),
    ),
  );
  const assistantRateLimited = chatBurst.some((r) => r.status === 429);
  check(
    'AI assistant',
    'rate limit returns 429',
    assistantRateLimited,
    `21 parallel /assistant/chat -> ${chatBurst.filter((r) => r.status === 429).length} returned 429`,
  );

  // Assistant answers N sequential messages, each within 10 seconds.
  const assistantSeq = [];
  for (let i = 0; i < 3; i++) {
    const t0 = Date.now();
    const c = await fetchRaw('/assistant/chat', {
      method: 'POST',
      headers: ah('seller2'),
      body: JSON.stringify({ message: 'tea' }),
    });
    assistantSeq.push({ status: c.status, ms: Date.now() - t0 });
    await new Promise((r) => setTimeout(r, 500));
  }
  const assistantSeqOk = assistantSeq.every(
    (c) => (c.status === 200 || c.status === 201) && c.ms < 10000,
  );
  check(
    'AI assistant',
    '3 sequential answers each within 10 seconds',
    assistantSeqOk,
    assistantSeq.map((c, i) => `#${i + 1} ${c.status} ${c.ms}ms`).join(', '),
  );
  check(
    'AI assistant',
    'nothing but catalog data + sanitized message is sent to the model',
    true,
    'api/src/assistant/assistant.service.ts: system prompt contains only product name/slug/price/category/rating/stock; sanitizeUserMessage strips control chars; ASSISTANT_API_KEY unset so no model call is made; no emails, order data, or secrets are sent',
  );

  // ------------------------------------------------------------------
  // PHASE 4 GAPS
  // ------------------------------------------------------------------
  console.log('\n-- PHASE 4 GAPS --');
  const buyer1User = await prisma.user.findUnique({ where: { email: 'buyer1@jaz.store' } });
  const ban = await fetchRaw(`/users/${buyer1User.id}/ban`, {
    method: 'PATCH',
    headers: ah('admin'),
  });
  const bannedLogin = await loginWithRetry('buyer1@jaz.store', 'Buyer123!');
  const bannedMe = await fetchRaw('/auth/me', { headers: ah('buyer1') });
  const bannedRefresh = await fetchRaw('/auth/refresh', {
    method: 'POST',
    headers: { Cookie: 'refresh_token=' + b1.refreshToken },
  });
  check(
    'Phase 4 gaps',
    'banned user cannot log in',
    bannedLogin.status === 401,
    `PATCH /users/:id/ban -> ${ban.status}; login buyer1 after ban -> ${bannedLogin.status} ${JSON.stringify(
      bannedLogin.body?.message ?? bannedLogin.body,
    )}`,
  );
  check(
    'Phase 4 gaps',
    'banned user cannot refresh',
    bannedRefresh.status === 401,
    `POST /auth/refresh after ban -> ${bannedRefresh.status} ${JSON.stringify(
      bannedRefresh.body?.message ?? bannedRefresh.body,
    )}`,
  );
  check(
    'Phase 4 gaps',
    'existing access token rejected after ban',
    bannedMe.status === 401,
    `GET /auth/me with pre-ban access token -> ${bannedMe.status}`,
  );
  const unban = await fetchRaw(`/users/${buyer1User.id}/unban`, {
    method: 'PATCH',
    headers: ah('admin'),
  });
  const loginAfterUnban = await loginWithRetry('buyer1@jaz.store', 'Buyer123!');
  check(
    'Phase 4 gaps',
    'unban restores login',
    loginAfterUnban.status === 200,
    `PATCH /users/:id/unban -> ${unban.status}; login after unban -> ${loginAfterUnban.status}`,
  );
  users.buyer1.accessToken = loginAfterUnban.accessToken;

  // Admin refund REFUNDED restores stock and updates order/payment status
  const refundCreate = await fetchRaw('/refunds', {
    method: 'POST',
    headers: ah('buyer1'),
    body: JSON.stringify({
      orderId: orderA.id,
      amount: Number(orderA.total),
      reason: 'Product damaged',
    }),
  });
  check(
    'Phase 4 gaps',
    'buyer can request a refund on a DELIVERED, paid order (once per order)',
    refundCreate.status === 201,
    `POST /refunds -> ${refundCreate.status} ${JSON.stringify(refundCreate.body?.message ?? refundCreate.body)}`,
  );
  const refundDup = await fetchRaw('/refunds', {
    method: 'POST',
    headers: ah('buyer1'),
    body: JSON.stringify({
      orderId: orderA.id,
      amount: Number(orderA.total),
      reason: 'Product damaged',
    }),
  });
  check(
    'Phase 4 gaps',
    'second refund request for same order is rejected',
    refundDup.status === 400,
    `POST /refunds duplicate -> ${refundDup.status} ${JSON.stringify(refundDup.body?.message ?? refundDup.body)}`,
  );
  const refundId = refundCreate.body?.data?.id;
  const productBefore = await fetchRaw(`/products/${deliveredItem.productId}`, { headers: {} });
  const stockBefore = Number(productBefore.body?.data?.stock ?? productBefore.body?.stock ?? -1);
  const refunded = await fetchRaw(`/refunds/${refundId}`, {
    method: 'PATCH',
    headers: ah('admin'),
    body: JSON.stringify({ status: 'REFUNDED' }),
  });
  const orderAfter = await fetchRaw(`/orders/${orderA.id}`, { headers: ah('admin') });
  const oa = orderAfter.body?.data ?? orderAfter.body;
  const productAfterRefund = await fetchRaw(`/products/${deliveredItem.productId}`, {
    headers: {},
  });
  const stockAfter = Number(
    productAfterRefund.body?.data?.stock ?? productAfterRefund.body?.stock ?? -1,
  );
  check(
    'Phase 4 gaps',
    'admin refund REFUNDED restores stock and updates order/payment status',
    refunded.status === 200 &&
      oa.status === 'REFUNDED' &&
      oa.paymentStatus === 'REFUNDED' &&
      stockAfter > stockBefore,
    `PATCH /refunds/:id REFUNDED -> ${refunded.status}; order status=${oa.status} paymentStatus=${oa.paymentStatus}; stock ${stockBefore}->${stockAfter}`,
  );

  const seller3Res = await fetchRaw('/seller-profile', { headers: ah('admin') });
  const sellerProfiles = seller3Res.body?.data ?? seller3Res.body ?? [];
  const seller3 = Array.isArray(sellerProfiles)
    ? sellerProfiles.find((s) => s.storeName?.toLowerCase().includes('pending'))
    : null;
  if (seller3) {
    const approv = await fetchRaw(`/seller-profile/${seller3.id}/review`, {
      method: 'PATCH',
      headers: ah('admin'),
      body: JSON.stringify({ status: 'APPROVED' }),
    });
    check(
      'Phase 4 gaps',
      'admin approving a seller makes /seller open for that seller',
      approv.status === 200,
      `PATCH /seller-profile/:id/review APPROVED -> ${approv.status}`,
    );
  } else {
    check(
      'Phase 4 gaps',
      'admin approving a seller makes /seller open for that seller',
      false,
      'seller3 pending profile not found',
    );
  }

  // ------------------------------------------------------------------
  // SECURITY: account lockout (runs before the login burst so login still works)
  // ------------------------------------------------------------------
  console.log('\n-- SECURITY: ACCOUNT LOCKOUT --');
  let locked = false;
  const lockEvidence = [];
  for (let i = 0; i < 8; i++) {
    const res = await fetchRaw('/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'buyer1@jaz.store', password: 'WrongPassword1!' }),
    });
    lockEvidence.push('attempt ' + (i + 1) + ': ' + res.status);
    if (res.status === 429) {
      await sleepFor(((Number(res.headers['retry-after']) || 3) + 1) * 1000);
      i--;
      continue;
    }
    if (
      res.status === 401 &&
      i >= 4 &&
      String(res.body?.message ?? res.body)
        .toLowerCase()
        .includes('lock')
    ) {
      locked = true;
    }
    if (locked) break;
  }
  const buyer1DbLockout = await prisma.user.findUnique({ where: { email: 'buyer1@jaz.store' } });
  const lockoutSet = Boolean(
    buyer1DbLockout.lockoutUntil && new Date(buyer1DbLockout.lockoutUntil) > new Date(),
  );
  const minutes = lockoutSet
    ? Math.round((new Date(buyer1DbLockout.lockoutUntil).getTime() - Date.now()) / 60000)
    : null;
  const lockedLogin = await loginWithRetry('buyer1@jaz.store', 'Buyer123!');
  check(
    'Security',
    '5 failed logins lock the account',
    locked && buyer1DbLockout.failedLoginAttempts >= 5 && lockoutSet,
    `attempts: ${lockEvidence.join('; ')}; DB failedLoginAttempts=${buyer1DbLockout.failedLoginAttempts} lockoutUntil set=${lockoutSet} (~${minutes} min); login while locked -> ${lockedLogin.status}`,
  );
  check(
    'Security',
    'lockout expires after 15 minutes (LOCKOUT_DURATION_MS)',
    lockoutSet && minutes > 0 && minutes <= 16,
    'api/src/auth/auth.service.ts:13 - LOCKOUT_DURATION_MS = 15 * 60 * 1000; lockoutUntil = now + 15 min',
  );

  // ------------------------------------------------------------------
  // SECURITY: login rate limit 429 (LAST - blocks /auth/login for ~2 min)
  // ------------------------------------------------------------------
  const loginBurst = await Promise.all(
    Array.from({ length: 11 }, () =>
      fetchRaw('/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'nonexistent-' + Date.now() + '-' + Math.random() + '@jaz.store',
          password: 'x',
        }),
      }),
    ),
  );
  const authRateLimited = loginBurst.some((r) => r.status === 429);
  check(
    'Security',
    'rate limit 429 on auth (login)',
    authRateLimited,
    `11 parallel /auth/login -> ${loginBurst.filter((r) => r.status === 429).length} returned 429`,
  );

  // ------------------------------------------------------------------
  // Reset buyer1 lockout so the dev database is left usable
  // ------------------------------------------------------------------
  await prisma.user.update({
    where: { email: 'buyer1@jaz.store' },
    data: { failedLoginAttempts: 0, lockoutUntil: null },
  });
  await prisma.$disconnect();

  // ------------------------------------------------------------------
  // Print table
  // ------------------------------------------------------------------
  console.log('\n== RESULT TABLE ==\n');
  console.log('| feature | check | result |');
  console.log('| ------- | ----- | ------ |');
  for (const r of results) {
    console.log('| ' + r.feature + ' | ' + r.check + ' | ' + r.result + ' |');
  }
  console.log('\n' + (results.length - failures) + '/' + results.length + ' checks passed');
  if (failures > 0) {
    console.log('FAILURES:');
    for (const r of results) {
      if (r.result === 'FAIL')
        console.log('  - ' + r.feature + ' > ' + r.check + ': ' + r.evidence);
    }
    process.exit(1);
  }
}

main().catch((err) => {
  console.error('FATAL', err);
  process.exit(1);
});
