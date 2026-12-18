'use client';
import { useEffect, useState } from 'react';
import useSWR from 'swr';
import { fetcher } from './api';

/** SWR wrapper that returns the whole API envelope pieces. `path = null` skips the request. */
export function useApi(path, options = {}) {
  const { data, error, isLoading, isValidating, mutate } = useSWR(path, fetcher, { revalidateOnFocus: false, keepPreviousData: true, ...options });
  return { data: data?.data, meta: data?.meta, extra: data, error, isLoading, isValidating, mutate };
}

export function useDebounced(value, ms = 400) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}

export const qs = (obj) => {
  const p = new URLSearchParams();
  Object.entries(obj).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '' && v !== 'all') p.set(k, v);
  });
  const s = p.toString();
  return s ? `?${s}` : '';
};
