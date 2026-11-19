import { resolve } from 'path';
import { config as dotenvConfig } from 'dotenv';

// Load .env.test (gitignored local file) so tests never touch the dev database.
dotenvConfig({ path: resolve(__dirname, '../.env.test'), override: true });

// Refuse to run if TEST_DATABASE_URL is missing or points to a non-test database.
if (!process.env.TEST_DATABASE_URL) {
  throw new Error('TEST_DATABASE_URL must be set for tests.');
}
if (!/test/i.test(process.env.TEST_DATABASE_URL)) {
  throw new Error(
    'TEST_DATABASE_URL must point to a test database (database name should contain "test").',
  );
}
