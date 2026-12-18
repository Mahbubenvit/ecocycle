import { API_URL } from './utils';

/** Server-side / public fetch without a token (used in server components). */
export async function publicFetch(path) {
  const base = (process.env.API_URL || API_URL).replace(/\/$/, '');
  try {
    const res = await fetch(`${base}/api${path}`, { cache: 'no-store' });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}
