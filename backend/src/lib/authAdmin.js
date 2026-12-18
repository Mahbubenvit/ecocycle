import mongoose from 'mongoose';
import { betterAuth } from 'better-auth';
import { mongodbAdapter } from 'better-auth/adapters/mongodb';
import { config } from '../config.js';
import { conflict } from './errors.js';

/**
 * A headless Better Auth instance bound to the SAME database as the Next.js app.
 * It is used only for server-side account provisioning (seeding the Admin,
 * Admin-created Operators) so passwords are hashed exactly like Better Auth does.
 */
let ctxPromise;
export function getAuthContext() {
  if (!ctxPromise) {
    const db = mongoose.connection.getClient().db(mongoose.connection.name);
    const auth = betterAuth({
      baseURL: config.auth.url,
      secret: config.auth.secret,
      database: mongodbAdapter(db),
      emailAndPassword: { enabled: true },
      user: {
        additionalFields: {
          role: { type: 'string', required: false, defaultValue: 'customer', input: false },
          phone: { type: 'string', required: false },
          isActive: { type: 'boolean', required: false, defaultValue: true, input: false },
        },
      },
    });
    ctxPromise = auth.$context;
  }
  return ctxPromise;
}

export async function createUserWithPassword({ name, email, phone, password, role, image }) {
  const ctx = await getAuthContext();
  const normalized = email.toLowerCase().trim();
  const existing = await ctx.internalAdapter.findUserByEmail(normalized);
  if (existing?.user) throw conflict('A user with this email already exists');
  const hash = await ctx.password.hash(password);
  const user = await ctx.internalAdapter.createUser({
    name,
    email: normalized,
    emailVerified: true,
    phone,
    role,
    isActive: true,
    image: image || null,
  });
  await ctx.internalAdapter.linkAccount({
    userId: user.id,
    providerId: 'credential',
    accountId: String(user.id),
    password: hash,
  });
  return user;
}

export async function deleteAuthUser(userId) {
  const ctx = await getAuthContext();
  await ctx.internalAdapter.deleteUser(String(userId));
}

export async function revokeSessions(userId) {
  const ctx = await getAuthContext();
  await ctx.internalAdapter.deleteSessions(String(userId));
}
