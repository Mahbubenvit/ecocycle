import { Notification, AuthUser } from '../models/index.js';

export async function notify(userId, { title, message, type = 'info', link }) {
  if (!userId) return;
  try {
    await Notification.create({ user: userId, title, message, type, link });
  } catch (e) {
    console.error('[notify] failed', e.message);
  }
}

export async function notifyAdmins(payload) {
  const admins = await AuthUser.find({ role: 'admin' }).select('_id').lean();
  await Promise.all(admins.map((a) => notify(a._id, payload)));
}
