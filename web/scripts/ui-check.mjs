import { chromium } from 'playwright';

const BASE = 'http://localhost:3000';
const API = 'http://localhost:4000';

const VIEWPORTS = [
  { name: 'desktop', width: 1440, height: 900 },
  { name: 'mobile', width: 390, height: 844 },
];

const IDLE_MS = 90 * 1000;

function isApiUrl(url) {
  try {
    const u = new URL(url);
    return u.hostname === 'localhost' && u.port === '4000';
  } catch {
    return url.includes('/backend/') || url.includes('/api/');
  }
}

function apiPath(url) {
  try {
    return new URL(url).pathname + new URL(url).search;
  } catch {
    return url;
  }
}

async function discoverSlugs() {
  let productSlug = 'atomic-habits-book';
  let storeSlug = null;
  try {
    const res = await fetch(`${API}/products?limit=100`);
    const body = await res.json().catch(() => ({}));
    const items = body?.data?.items ?? body?.items ?? body ?? [];
    if (Array.isArray(items) && items.length > 0) {
      const exact = items.find((p) => p.slug === 'atomic-habits-book');
      productSlug = exact ? exact.slug : items[0].slug;
    }
  } catch {
    /* ignore; fall back to defaults */
  }
  try {
    const res = await fetch(`${API}/seller-profile`);
    const body = await res.json().catch(() => ({}));
    const list = body?.data ?? body ?? [];
    if (Array.isArray(list) && list.length > 0) storeSlug = list[0].slug;
  } catch {
    /* ignore */
  }
  return { productSlug, storeSlug };
}

async function gatherConsole(page) {
  const errors = [];
  const warnings = [];
  page.on('console', (msg) => {
    const type = msg.type();
    const text = msg.text();
    if (
      type === 'error' ||
      type === 'console-api-error' ||
      text.toLowerCase().includes('hydration')
    ) {
      errors.push({ type, text, location: msg.location() });
    } else if (type === 'warning') {
      warnings.push({ type, text, location: msg.location() });
    }
  });
  page.on('pageerror', (err) => {
    errors.push({ type: 'pageerror', text: err.message, location: {} });
  });
  return { errors, warnings };
}

async function checkImages(page, label) {
  const broken = await page.evaluate(() => {
    const cards = document.querySelectorAll('article, [class*="card"], [class*="rounded-card"]');
    const inCard = (el) => {
      let node = el;
      while (node && node !== document.documentElement) {
        if (cards.has(node)) return true;
        node = node.parentElement;
      }
      return false;
    };
    const imgs = Array.from(document.querySelectorAll('img'));
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const out = [];
    for (const img of imgs) {
      try {
        const rect = img.getBoundingClientRect();
        const inViewport = rect.bottom > 0 && rect.right > 0 && rect.top < vh && rect.left < vw;
        const cardImg = inCard(img);
        if (!inViewport && !cardImg) continue;
        const style = window.getComputedStyle(img);
        const opacity = parseFloat(style.opacity || '1');
        const naturalWidth = img.naturalWidth || 0;
        if (naturalWidth === 0 || opacity < 0.9) {
          out.push({
            src: img.src,
            alt: img.alt || '',
            inViewport,
            inCard: cardImg,
            naturalWidth,
            opacity,
            rect: {
              top: Math.round(rect.top),
              left: Math.round(rect.left),
              width: Math.round(rect.width),
              height: Math.round(rect.height),
            },
            classes: img.className || '',
          });
        }
      } catch {
        /* ignore individual image errors */
      }
    }
    return out;
  });
  if (broken.length > 0) {
    console.log(
      `  [IMAGES ${label}] ${broken.length} image(s) with naturalWidth 0 or opacity < 0.9:`,
    );
    for (const b of broken) {
      console.log(
        `    - naturalWidth=${b.naturalWidth} opacity=${b.opacity.toFixed(2)} inViewport=${b.inViewport} inCard=${b.inCard} classes="${b.classes}" rect=${JSON.stringify(b.rect)} alt="${b.alt}" src=${b.src}`,
      );
    }
  } else {
    console.log(`  [IMAGES ${label}] 0 broken images.`);
  }
  return broken;
}

async function checkGradientText(page, label) {
  const info = await page.evaluate(() => {
    const candidates = Array.from(document.querySelectorAll('*')).filter((el) => {
      const cls = el.className || '';
      return /bg-gradient|from-|via-|to-|clip-text|text-transparent|gradient/.test(cls);
    });
    const out = [];
    for (const el of candidates) {
      try {
        const style = window.getComputedStyle(el);
        const clip = style.webkitBackgroundClip || style.backgroundClip || '';
        const color = style.color || '';
        const isTextClip = clip === 'text' || clip.includes('text');
        out.push({
          tag: el.tagName,
          classes: el.className || '',
          clip: clip || '(none)',
          color: color || '(none)',
          isTextClip,
          transparent: color === 'rgba(0, 0, 0, 0)' || color === 'transparent',
          text: (el.textContent || '').trim().slice(0, 60),
        });
      } catch {
        /* ignore */
      }
    }
    return out;
  });
  console.log(`  [GRADIENT ${label}] ${info.length} gradient-text candidate(s):`);
  for (const g of info) {
    console.log(
      `    - <${g.tag}> clip="${g.clip}" color="${g.color}" textClip=${g.isTextClip} transparent=${g.transparent} classes="${g.classes}" text="${g.text}"`,
    );
  }
  return info;
}

async function runPage(browser, viewport, pagePath, productSlug, storeSlug) {
  const context = await browser.newContext({
    viewport: { width: viewport.width, height: viewport.height },
  });
  const page = await context.newPage();

  const consoleInfo = await gatherConsole(page);

  const loadRequests = [];
  const idleRequests = [];
  const badResponses = [];
  let loadPhase = true;

  page.on('request', (req) => {
    if (!isApiUrl(req.url())) return;
    const entry = {
      method: req.method(),
      url: apiPath(req.url()),
      phase: loadPhase ? 'load' : 'idle',
    };
    (loadPhase ? loadRequests : idleRequests).push(entry);
  });
  page.on('response', (res) => {
    const status = res.status();
    if (status === 429 || (status >= 400 && status < 600)) {
      badResponses.push({
        status,
        url: apiPath(res.url()),
        method: res.request().method(),
      });
    }
  });

  const t0 = Date.now();
  await page.goto(`${BASE}${pagePath}`, { waitUntil: 'load', timeout: 60000 });
  const loadMs = Date.now() - t0;
  loadPhase = false;

  // Idle window: keep listening for 90s
  await new Promise((r) => setTimeout(r, IDLE_MS));

  await checkImages(page, `${viewport.name} ${pagePath}`);
  await checkGradientText(page, `${viewport.name} ${pagePath}`);

  await context.close();

  console.log(`\n== ${viewport.name.toUpperCase()} ${pagePath} (${loadMs}ms load) ==`);
  console.log(
    `  [CONSOLE] errors=${consoleInfo.errors.length} warnings=${consoleInfo.warnings.length}`,
  );
  for (const e of consoleInfo.errors) {
    console.log(`    ERROR ${e.type}: ${e.text}`);
  }
  for (const w of consoleInfo.warnings) {
    console.log(`    WARN ${w.type}: ${w.text}`);
  }
  console.log(`  [API LOAD] ${loadRequests.length} request(s):`);
  for (const r of loadRequests) console.log(`    ${r.method} ${r.url}`);
  console.log(`  [API IDLE ${IDLE_MS / 1000}s] ${idleRequests.length} request(s):`);
  for (const r of idleRequests) console.log(`    ${r.method} ${r.url}`);
  console.log(`  [BAD RESPONSES] ${badResponses.length}:`);
  for (const b of badResponses) console.log(`    ${b.status} ${b.method} ${b.url}`);

  return {
    viewport: viewport.name,
    page: pagePath,
    loadMs,
    consoleErrors: consoleInfo.errors.length,
    consoleWarnings: consoleInfo.warnings.length,
    consoleDetail: { errors: consoleInfo.errors, warnings: consoleInfo.warnings },
    apiLoad: loadRequests,
    apiIdle: idleRequests,
    badResponses,
  };
}

async function main() {
  const { productSlug, storeSlug } = await discoverSlugs();
  console.log(`Discovered product slug: ${productSlug}`);
  console.log(`Discovered store slug: ${storeSlug ?? '(none)'}`);

  const pages = [`/`, `/products`, `/products/${productSlug}`];
  if (storeSlug) pages.push(`/stores/${storeSlug}`);

  const browser = await chromium.launch({ headless: true });
  const summary = [];
  let totalConsoleErrors = 0;
  let totalBad = 0;
  let totalBrokenImages = 0;

  for (const pagePath of pages) {
    for (const viewport of VIEWPORTS) {
      const res = await runPage(browser, viewport, pagePath, productSlug, storeSlug);
      summary.push(res);
      totalConsoleErrors += res.consoleErrors;
      totalBad += res.badResponses.length;
    }
  }

  await browser.close();

  console.log('\n========================================');
  console.log('UI CHECK BASELINE SUMMARY');
  console.log('========================================');
  console.log(`Pages: ${pages.join(', ')}`);
  console.log(`Viewports: ${VIEWPORTS.map((v) => v.name).join(', ')}`);
  console.log(`Total console errors: ${totalConsoleErrors}`);
  console.log(`Total 4xx/5xx/429 responses: ${totalBad}`);
  for (const s of summary) {
    console.log(
      `${s.viewport.padEnd(9)} ${s.page.padEnd(30)} load=${s.loadMs}ms consoleErr=${s.consoleErrors} consoleWarn=${s.consoleWarnings} apiLoad=${s.apiLoad.length} apiIdle=${s.apiIdle.length} bad=${s.badResponses.length}`,
    );
  }
  process.exit(totalConsoleErrors > 0 || totalBad > 0 ? 1 : 0);
}

main().catch((err) => {
  console.error('FATAL', err);
  process.exit(2);
});
