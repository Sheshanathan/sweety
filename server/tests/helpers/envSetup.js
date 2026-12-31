const crypto = require('crypto');
const dotenv = require('dotenv');

dotenv.config({ quiet: true });

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = process.env.JWT_SECRET || crypto.randomBytes(32).toString('hex');
process.env.JWT_EXPIRES_IN = '1h';

if (process.env.TEST_DATABASE_URL) {
  process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;
} else if (process.env.DATABASE_URL) {
  const url = new URL(process.env.DATABASE_URL);
  url.pathname = '/sweety_test';
  process.env.DATABASE_URL = url.toString();
} else {
  throw new Error('DATABASE_URL or TEST_DATABASE_URL must be configured for tests.');
}

// Safety guard: never allow tests to wipe the development database
const parsed = new URL(process.env.DATABASE_URL);
const dbName = parsed.pathname.replace(/^\//, '');
if (!dbName.endsWith('_test')) {
  throw new Error(`Refusing to run destructive tests against non-test database: "${dbName}".`);
}
