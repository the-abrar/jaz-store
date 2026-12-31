const DEFAULT_JWT_ACCESS_SECRET = 'change-me-access-secret-min-32-chars';
const DEFAULT_JWT_REFRESH_SECRET = 'change-me-refresh-secret-min-32-chars';

export function getEnv(key: string, fallback?: string): string {
  const value = process.env[key] ?? fallback;
  if (value === undefined || value === '') {
    throw new Error(`Missing required environment variable: ${key}`);
  }
  return value;
}

const nodeEnv = getEnv('NODE_ENV', 'development');

export const config = {
  port: Number(getEnv('PORT', '4000')),
  host: getEnv('HOST', '0.0.0.0'),
  nodeEnv,
  apiUrl: getEnv('API_URL', 'http://localhost:4000'),
  webUrl: getEnv('WEB_URL', 'http://localhost:3000'),
  corsOrigins: getEnv('CORS_ORIGINS', 'http://localhost:3000')
    .split(',')
    .map((origin) => origin.trim())
    .filter((origin) => origin.length > 0),
  databaseUrl: getEnv('DATABASE_URL'),
  jwtAccessSecret: getEnv('JWT_ACCESS_SECRET'),
  jwtRefreshSecret: getEnv('JWT_REFRESH_SECRET'),
  jwtAccessExpiresIn: getEnv('JWT_ACCESS_EXPIRES_IN', '15m'),
  jwtRefreshExpiresIn: getEnv('JWT_REFRESH_EXPIRES_IN', '7d'),
  bcryptSaltRounds: Number(getEnv('BCRYPT_SALT_ROUNDS', '12')),
  cookieSameSite: getEnv('COOKIE_SAME_SITE', 'lax') as 'lax' | 'strict' | 'none',
  cookieSecure: getEnv('COOKIE_SECURE', 'false') === 'true',
  cookieDomain: process.env.COOKIE_DOMAIN || undefined,
  rateLimitEnabled: getEnv('RATE_LIMIT_ENABLED', 'true') === 'true',
  rateLimitGlobalPerMin: Number(
    getEnv('RATE_LIMIT_GLOBAL_PER_MIN', nodeEnv === 'production' ? '600' : '5000'),
  ),
  resendApiKey: process.env.RESEND_API_KEY || '',
  resendFromEmail: process.env.RESEND_FROM_EMAIL || 'JAz Store <onboarding@resend.dev>',
  payhereMerchantId: process.env.PAYHERE_MERCHANT_ID || '',
  payhereMerchantSecret: process.env.PAYHERE_MERCHANT_SECRET || '',
  payhereSandbox: (process.env.PAYHERE_SANDBOX || 'true') === 'true',
};

export function validateEnv(): void {
  getEnv('DATABASE_URL');
  getEnv('API_URL');
  getEnv('WEB_URL');
  getEnv('JWT_ACCESS_SECRET');
  getEnv('JWT_REFRESH_SECRET');
  getEnv('CORS_ORIGINS');

  if (config.nodeEnv === 'production') {
    const secrets: Array<[string, string]> = [
      ['JWT_ACCESS_SECRET', config.jwtAccessSecret],
      ['JWT_REFRESH_SECRET', config.jwtRefreshSecret],
    ];
    for (const [key, value] of secrets) {
      if (value.length < 32) {
        throw new Error(`Production: ${key} must be at least 32 characters long`);
      }
      if (value === DEFAULT_JWT_ACCESS_SECRET || value === DEFAULT_JWT_REFRESH_SECRET) {
        throw new Error(`Production: ${key} must not be the default or example value`);
      }
    }
  }

  if (process.env.STORAGE_PROVIDER === 'cloudinary') {
    getEnv('CLOUDINARY_CLOUD_NAME');
    getEnv('CLOUDINARY_API_KEY');
    getEnv('CLOUDINARY_API_SECRET');
  }
}
