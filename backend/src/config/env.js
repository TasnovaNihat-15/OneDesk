import 'dotenv/config';

const isProd = process.env.NODE_ENV === 'production';

function need(name) {
    const value = process.env[name];
    if (!value) throw new Error(`Missing environment variable: ${name}`);
    return value;
}

for (const name of ['DB_HOST', 'DB_USER', 'DB_NAME']) need(name);

const jwtSecret = need('JWT_SECRET');

if (isProd && (jwtSecret.length < 32 || jwtSecret.startsWith('paste-'))) {
    throw new Error('JWT_SECRET must be a long random string in production');
}

export const env = {
    isProd,
    port: Number(process.env.PORT || 4000),
    // No trailing slash, so it matches the browser's Origin header exactly.
    frontendUrl: need('FRONTEND_URL').replace(/\/+$/, ''),
    demoPayment: process.env.DEMO_PAYMENT === 'true',
};