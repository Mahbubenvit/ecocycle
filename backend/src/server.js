import mongoose from 'mongoose';
import { config } from './config.js';
import { createApp } from './app.js';
import { Area, Category, CollectionRequest, Notification, Payment, RecyclingCenter } from './models/index.js';

async function main() {
  mongoose.set('strictQuery', true);
  await mongoose.connect(config.mongoUri, { serverSelectionTimeoutMS: 15000 });
  console.log(`[db] connected to "${mongoose.connection.name}"`);
  // Only operators can be deactivated. Repair any admin or customer switched off by mistake.
  const healed = await mongoose.connection.db.collection('user').updateMany({ role: { $ne: 'operator' }, isActive: false }, { $set: { isActive: true } });
  if (healed.modifiedCount) console.log(`[db] re-activated ${healed.modifiedCount} non-operator account(s)`);
  // make sure unique / partial indexes (one PAID payment per request, unique txn id) exist
  // createIndexes (never syncIndexes): the `user` collection belongs to Better Auth and must not be touched
  await Promise.all([Area, Category, CollectionRequest, Notification, Payment, RecyclingCenter].map((m) => m.createIndexes())).catch((e) => console.error('[db] index warning:', e.message));

  const app = createApp();
  app.listen(config.port, () => console.log(`[api] listening on :${config.port} (${config.env})`));
}

main().catch((e) => {
  console.error('Failed to start server', e);
  process.exit(1);
});
