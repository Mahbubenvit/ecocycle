import { betterAuth } from 'better-auth';
import { mongodbAdapter } from 'better-auth/adapters/mongodb';
import { jwt } from 'better-auth/plugins';
import { nextCookies } from 'better-auth/next-js';
import { APIError, createAuthMiddleware } from 'better-auth/api';
import { MongoClient, ObjectId } from 'mongodb';

const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/ecocycle';
const baseURL = (process.env.BETTER_AUTH_URL || 'http://localhost:3000').replace(/\/$/, '');

// reuse the connection across hot reloads / serverless invocations
const g = globalThis;
const client = g.__mongoClient || (g.__mongoClient = new MongoClient(uri));
export const db = client.db();

const phoneRe = /^\+?[0-9][0-9\s-]{6,17}$/;
const googleEnabled = Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);

export const auth = betterAuth({
  appName: 'EcoCycle',
  baseURL,
  secret: process.env.BETTER_AUTH_SECRET,
  trustedOrigins: [baseURL],
  database: mongodbAdapter(db),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    maxPasswordLength: 64,
    autoSignIn: true,
  },
  socialProviders: googleEnabled
    ? { google: { clientId: process.env.GOOGLE_CLIENT_ID, clientSecret: process.env.GOOGLE_CLIENT_SECRET } }
    : {},
  user: {
    additionalFields: {
      // `input: false` => can NEVER be supplied by a client (sign-up or update-user). Public sign-up is always `customer`.
      role: { type: 'string', required: false, defaultValue: 'customer', input: false },
      isActive: { type: 'boolean', required: false, defaultValue: true, input: false },
      phone: { type: 'string', required: false, input: true },
    },
  },
  account: { accountLinking: { enabled: true, trustedProviders: ['google'] } },
  hooks: {
    before: createAuthMiddleware(async (ctx) => {
      if (ctx.path === '/sign-up/email') {
        const { name, phone, password } = ctx.body || {};
        if (!name || String(name).trim().length < 2) throw new APIError('BAD_REQUEST', { message: 'Full name is required' });
        if (!phone || !phoneRe.test(String(phone).trim())) throw new APIError('BAD_REQUEST', { message: 'Enter a valid phone number' });
        if (!/[A-Za-z]/.test(password || '') || !/[0-9]/.test(password || '')) {
          throw new APIError('BAD_REQUEST', { message: 'Password must contain letters and numbers' });
        }
      }
    }),
  },
  databaseHooks: {
    session: {
      create: {
        before: async (session) => {
          try {
            const u = await db.collection('user').findOne({ _id: new ObjectId(String(session.userId)) });
            if (u && u.isActive === false) {
              // Only operators can be deactivated, so any other account switched off by mistake is restored here.
              if (u.role !== 'operator') await db.collection('user').updateOne({ _id: u._id }, { $set: { isActive: true } });
              else throw new APIError('FORBIDDEN', { message: 'Your account has been deactivated. Contact an administrator.' });
            }
          } catch (e) {
            if (e instanceof APIError) throw e;
          }
        },
      },
    },
  },
  plugins: [
    jwt({
      jwt: {
        issuer: baseURL,
        audience: baseURL,
        expirationTime: '15m',
        // keep the token small: identity + role (the Express API re-checks both against MongoDB)
        definePayload: ({ user }) => ({ id: user.id, email: user.email, name: user.name, role: user.role || 'customer' }),
      },
    }),
    nextCookies(), // must be last
  ],
});
