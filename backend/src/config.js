import 'dotenv/config';

const frontendUrl = (process.env.FRONTEND_URL || 'http://localhost:3000').replace(/\/$/, '');
const authUrl = (process.env.BETTER_AUTH_URL || frontendUrl).replace(/\/$/, '');

export const config = {
  env: process.env.NODE_ENV || 'development',
  isProd: process.env.NODE_ENV === 'production',
  port: Number(process.env.PORT) || 5000,
  mongoUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/ecocycle',
  frontendUrl,
  corsOrigins: (process.env.CORS_ORIGINS || frontendUrl).split(',').map((s) => s.trim().replace(/\/$/, '')),
  publicApiUrl: (process.env.PUBLIC_API_URL || `http://localhost:${process.env.PORT || 5000}`).replace(/\/$/, ''),
  auth: {
    url: authUrl,
    secret: process.env.BETTER_AUTH_SECRET || 'dev-secret-change-me-dev-secret-change-me',
    jwksUrl: `${authUrl}/api/auth/jwks`,
    issuer: authUrl,
    audience: authUrl,
  },
  stripe: {
    secretKey: process.env.STRIPE_SECRET_KEY || '',
    webhookSecret: process.env.STRIPE_WEBHOOK_SECRET || '',
    currency: (process.env.PAYMENT_CURRENCY || 'usd').toLowerCase(),
  },
  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME || '',
    apiKey: process.env.CLOUDINARY_API_KEY || '',
    apiSecret: process.env.CLOUDINARY_API_SECRET || '',
  },
  gemini: {
    apiKey: process.env.GEMINI_API_KEY || '',
    model: process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite',
  },
};

export const hasCloudinary = () =>
  Boolean(config.cloudinary.cloudName && config.cloudinary.apiKey && config.cloudinary.apiSecret);
