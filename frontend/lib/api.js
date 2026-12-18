'use client';
import { authClient } from './auth-client';
import { API_URL } from './utils';

let cache = { token: null, exp: 0 };

function decodeExp(token) {
  try {
    const p = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
    return (p.exp || 0) * 1000;
  } catch {
    return 0;
  }
}

/** Gets the Better Auth JWT (cached until ~1 min before expiry). */
export async function getToken(force = false) {
  if (!force && cache.token && cache.exp - Date.now() > 60_000) return cache.token;
  const { data, error } = await authClient.token();
  if (error || !data?.token) {
    cache = { token: null, exp: 0 };
    return null;
  }
  cache = { token: data.token, exp: decodeExp(data.token) };
  return cache.token;
}

export class ApiError extends Error {
  constructor(message, status, errors) {
    super(message);
    this.status = status;
    this.errors = errors;
  }
}

/**
 * Calls the Express API with `Authorization: Bearer <jwt>`.
 * `body` may be a plain object (JSON) or FormData (uploads).
 */
export async function api(path, { method = 'GET', body, auth = true, signal } = {}) {
  const run = async (force) => {
    const headers = {};
    if (auth) {
      const token = await getToken(force);
      if (token) headers.Authorization = `Bearer ${token}`;
    }
    const isForm = typeof FormData !== 'undefined' && body instanceof FormData;
    if (body && !isForm) headers['Content-Type'] = 'application/json';
    return fetch(`${API_URL}/api${path}`, { method, headers, body: body ? (isForm ? body : JSON.stringify(body)) : undefined, signal });
  };
  let res;
  try {
    res = await run(false);
    if (res.status === 401 && auth) res = await run(true); // token may have expired – retry once with a fresh one
  } catch (e) {
    if (e.name === 'AbortError') throw e;
    throw new ApiError('Cannot reach the server. Check your connection and try again.', 0);
  }
  let json = null;
  try {
    json = await res.json();
  } catch {
    /* ignore */
  }
  if (!res.ok) throw new ApiError(json?.message || `Request failed (${res.status})`, res.status, json?.errors);
  return json;
}

// public catalogue endpoints are fetched without a token (keeps logged-out visitors free of 401 noise)
const PUBLIC_PATH = /^\/(categories|areas)(\/|\?|$)/;
export const fetcher = (path) => api(path, { auth: !PUBLIC_PATH.test(path) });

export async function uploadImage(file, folder) {
  const allowed = ['image/jpeg', 'image/png', 'image/webp'];
  if (!allowed.includes(file.type)) throw new ApiError('Only JPG, PNG or WEBP images are allowed', 400);
  if (file.size > 5 * 1024 * 1024) throw new ApiError('Image must be 5MB or smaller', 400);
  const fd = new FormData();
  fd.append('folder', folder);
  fd.append('file', file);
  const json = await api('/upload', { method: 'POST', body: fd });
  return json.data; // { url, publicId }
}
