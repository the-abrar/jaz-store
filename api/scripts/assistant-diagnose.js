/* global fetch, console */

/**
 * assistant-diagnose.js
 *
 * Calls POST /assistant/chat as a guest and as buyer1 with 5 diagnostic
 * messages and prints status, response time, reply length and product count
 * for each. Tokens are kept in memory and never printed.
 */
const API_URL = 'http://localhost:4000';

const MESSAGES = [
  'I need a cap',
  'I need something',
  'show me watches',
  'gift under 2000',
  'cap venum',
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

function headers(token) {
  const h = { 'Content-Type': 'application/json' };
  if (token) h['Authorization'] = `Bearer ${token}`;
  return h;
}

async function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function run() {
  // Log in as buyer1 (token kept in memory, never printed).
  let buyerToken;
  try {
    buyerToken = await login('buyer1@jaz.store', 'Buyer123!');
  } catch (e) {
    console.log(`buyer1 login failed: ${e.message}`);
  }

  console.log('=== ASSISTANT DIAGNOSE ===\n');
  console.log(`(Gemini key present in env: ${process.env.ASSISTANT_API_KEY ? 'yes' : 'no'})`);

  let failures = 0;

  for (const mode of ['guest', 'buyer1']) {
    const token = mode === 'buyer1' ? buyerToken : undefined;
    console.log(`--- ${mode.toUpperCase()} ---`);
    for (const msg of MESSAGES) {
      const t0 = Date.now();
      let status, reply, productCount, bodyText;
      try {
        const res = await fetch(`${API_URL}/assistant/chat`, {
          method: 'POST',
          headers: headers(token),
          body: JSON.stringify({ message: msg }),
        });
        status = res.status;
        bodyText = await res.text();
        let parsed;
        try {
          parsed = JSON.parse(bodyText);
        } catch {
          parsed = {};
        }
        const data = parsed.data ?? parsed;
        reply = data.reply ?? '';
        productCount = Array.isArray(data.products) ? data.products.length : 0;
      } catch (e) {
        status = 'ERR';
        reply = '';
        productCount = 0;
        bodyText = e.message;
      }
      const dt = Date.now() - t0;
      const ok = status === 200 && dt < 10000 && reply.length > 0 && productCount > 0;
      if (!ok) failures++;
      console.log(
        `[${mode}] ${JSON.stringify(msg)} | status=${status} ${dt}ms replyLen=${reply.length} products=${productCount} | "${(reply ?? '').slice(0, 60)}"`,
      );
      await sleep(700);
    }
    console.log();
  }

  console.log(`=== ${failures === 0 ? 'ALL OK' : failures + ' FAILURES'} ===`);
  process.exit(failures === 0 ? 0 : 1);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
