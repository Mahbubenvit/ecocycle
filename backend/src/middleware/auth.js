import { createRemoteJWKSet, jwtVerify } from 'jose';
import mongoose from 'mongoose';
import { config } from '../config.js';
import { AuthUser } from '../models/index.js';
import { asyncHandler, forbidden, unauthorized } from '../lib/errors.js';

// Better Auth's JWT plugin publishes its public keys here. jose caches + rotates them for us.
const JWKS = createRemoteJWKSet(new URL(config.auth.jwksUrl), {
  cooldownDuration: 20_000,
  cacheMaxAge: 10 * 60_000,
  timeoutDuration: 8_000,
});

/**
 * 1. Requires `Authorization: Bearer <jwt>`
 * 2. Verifies signature (JWKS), issuer, audience and expiry
 * 3. Re-loads the user from MongoDB so role / active flag can never be spoofed or stale
 */
export const authenticate = asyncHandler(async (req, res, next) => {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');
  if (scheme !== 'Bearer' || !token) throw unauthorized('Missing bearer token');

  let payload;
  try {
    ({ payload } = await jwtVerify(token, JWKS, { issuer: config.auth.issuer, audience: config.auth.audience }));
  } catch (e) {
    const expired = e?.code === 'ERR_JWT_EXPIRED';
    throw unauthorized(expired ? 'Token expired' : 'Invalid token');
  }

  const id = payload.sub || payload.id;
  if (!id || !mongoose.Types.ObjectId.isValid(String(id))) throw unauthorized('Invalid token subject');
  const user = await AuthUser.findById(id).lean();
  if (!user) throw unauthorized('User no longer exists');
  if (user.isActive === false) throw forbidden('This account has been deactivated');

  req.user = {
    id: String(user._id),
    _id: user._id,
    role: user.role || 'customer',
    name: user.name,
    email: user.email,
    phone: user.phone || '',
    image: user.image || '',
  };
  next();
});

export const requireRole =
  (...roles) =>
  (req, res, next) => {
    if (!req.user) return next(unauthorized());
    if (!roles.includes(req.user.role)) return next(forbidden(`Requires ${roles.join(' or ')} role`));
    next();
  };

export const adminOnly = [authenticate, requireRole('admin')];
export const operatorOnly = [authenticate, requireRole('operator')];
export const customerOnly = [authenticate, requireRole('customer')];
