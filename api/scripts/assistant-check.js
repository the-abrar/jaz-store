/* global fetch, console, process, require, setTimeout */

/**
 * assistant-check.js
 * Reads api/.env, lists Gemini models that support generateContent (never
 * prints the key), then does one test generateContent with ASSISTANT_MODEL.
 */
require('dotenv').config({ path: require('path').join(process.cwd(), '.env') });

const API_KEY = process.env.ASSISTANT_API_KEY;
const MODEL = process.env.ASSISTANT_MODEL;

async function fetchJson(url, init = {}) {
  const headers = { 'x-goog-api-key': API_KEY, ...init.headers };
  const res = await fetch(url, { ...init, headers });
  let body;
  try {
    body = await res.json();
  } catch {
    body = await res.text();
  }
  return { status: res.status, headers: res.headers, body };
}

async function main() {
  console.log('== JAz Store Assistant Check ==\n');

  if (!API_KEY) {
    console.log('ASSISTANT_API_KEY is not set in api/.env');
    console.log('Set it to your Google Gemini API key, then re-run.');
    process.exit(0);
  }

  // 1. List models that support generateContent (never print the key).
  const modelsRes = await fetchJson(
    'https://generativelanguage.googleapis.com/v1beta/models',
    { 'x-goog-api-key': API_KEY },
  );
  if (modelsRes.status !== 200) {
    console.log(`Failed to list models: HTTP ${modelsRes.status}`);
    console.log(JSON.stringify(modelsRes.body, null, 2));
    process.exit(1);
  }

  const models = modelsRes.body?.models ?? [];
  const generativeModels = models
    .filter((m) => Array.isArray(m.supportedGenerationMethods) &&
      m.supportedGenerationMethods.includes('generateContent'))
    .map((m) => m.name);

  console.log(`Models supporting generateContent (${generativeModels.length}):`);
  for (const name of generativeModels) {
    console.log(`  - ${name}`);
  }

  // 2. One test generateContent with ASSISTANT_MODEL.
  console.log(`\nTest generateContent with model: ${MODEL || '(not set)'}\n`);
  if (!MODEL) {
    console.log('ASSISTANT_MODEL is not set. Add it to api/.env, e.g.:');
    console.log('  ASSISTANT_MODEL=gemini-1.5-flash');
    process.exit(0);
  }

  const testRes = await fetchJson(
    `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: 'Say hello in one sentence.' }] }],
        generationConfig: { temperature: 0.2, maxOutputTokens: 50 },
      }),
    },
  );

  console.log(`HTTP status: ${testRes.status}`);
  if (testRes.status !== 200) {
    console.log('Error:');
    console.log(JSON.stringify(testRes.body, null, 2));
    process.exit(1);
  }
  const text = testRes.body?.candidates?.[0]?.content?.parts?.[0]?.text ?? '(no text)';
  console.log(`Reply: ${text}`);
  console.log('\nassistant-check OK');
}

main().catch((err) => {
  console.error('FATAL', err);
  process.exit(1);
});
