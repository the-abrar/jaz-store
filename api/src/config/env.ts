export function getEnv(key: string, fallback?: string): string {
  const value = process.env[key] ?? fallback;
  if (value === undefined || value === '') {
    throw new Error(`Missing required environment variable: ${key}`);
  }
  return value;
}

export const config = {
  port: Number(getEnv('PORT', '4000')),
  host: getEnv('HOST', '0.0.0.0'),
  nodeEnv: getEnv('NODE_ENV', 'development'),
  apiUrl: getEnv('API_URL', 'http://localhost:4000'),
  webUrl: getEnv('WEB_URL', 'http://localhost:3000'),
  corsOrigin: getEnv('CORS_ORIGIN', 'http://localhost:3000'),
  databaseUrl: getEnv('DATABASE_URL'),
  jwtAccessSecret: getEnv('JWT_ACCESS_SECRET'),
  jwtRefreshSecret: getEnv('JWT_REFRESH_SECRET'),
  jwtAccessExpiresIn: getEnv('JWT_ACCESS_EXPIRES_IN', '15m'),
  jwtRefreshExpiresIn: getEnv('JWT_REFRESH_EXPIRES_IN', '7d'),
  bcryptSaltRounds: Number(getEnv('BCRYPT_SALT_ROUNDS', '12')),
  cookieSameSite: getEnv('COOKIE_SAME_SITE', 'lax') as 'lax' | 'strict' | 'none',
  cookieSecure: getEnv('COOKIE_SECURE', 'false') === 'true',
  cookieDomain: process.env.COOKIE_DOMAIN || undefined,
};
