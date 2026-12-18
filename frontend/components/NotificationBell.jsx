'use client';
import { useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { Bell, CheckCheck } from 'lucide-react';
import { useApi } from '@/lib/hooks';
import { api } from '@/lib/api';
import { dateFmt } from '@/lib/utils';

export default function NotificationBell() {
  const router = useRouter();
  const { data, extra, mutate, isLoading } = useApi('/notifications?limit=12', { refreshInterval: 15000, revalidateOnFocus: true });
  const unread = extra?.unread || 0;
  const seen = useRef(null);
  useEffect(() => {
    if (!data) return;
    if (seen.current) {
      data.filter((n) => !n.isRead && !seen.current.has(n._id)).slice(0, 3).forEach((n) => toast(n.title, { description: n.message, action: n.link ? { label: 'View', onClick: () => router.push(n.link) } : undefined }));
    }
    seen.current = new Set(data.map((n) => n._id));
  }, [data, router]);

  async function open(n) {
    if (!n.isRead) {
      await api(`/notifications/${n._id}/read`, { method: 'PATCH' }).catch(() => {});
      mutate();
    }
    if (n.link) router.push(n.link);
  }
  async function readAll() {
    await api('/notifications/read-all', { method: 'POST' }).catch(() => {});
    mutate();
  }

  return (
    <div className="dropdown dropdown-end">
      <button tabIndex={0} className="btn btn-ghost btn-circle relative" aria-label={`Notifications${unread ? `, ${unread} unread` : ''}`}>
        <Bell size={20} />
        {unread > 0 && <span className="absolute right-1 top-1 grid h-4 min-w-4 place-items-center rounded-full bg-error px-1 text-[10px] font-bold text-white">{unread > 9 ? '9+' : unread}</span>}
      </button>
      <div tabIndex={0} className="dropdown-content z-50 mt-2 w-[min(22rem,92vw)] rounded-2xl border border-base-300 bg-base-100 shadow-xl">
        <div className="flex items-center justify-between border-b border-base-300 px-4 py-3">
          <p className="font-display font-semibold text-secondary">Notifications</p>
          {unread > 0 && <button onClick={readAll} className="flex items-center gap-1 text-xs font-semibold text-primary"><CheckCheck size={14} /> Mark all read</button>}
        </div>
        <ul className="max-h-96 overflow-y-auto">
          {isLoading && <li className="p-4 text-sm text-base-content/50">Loading…</li>}
          {!isLoading && !data?.length && <li className="p-6 text-center text-sm text-base-content/50">You're all caught up.</li>}
          {data?.map((n) => (
            <li key={n._id}>
              <button onClick={() => open(n)} className={`w-full border-b border-base-200 px-4 py-3 text-left last:border-0 hover:bg-base-200 ${n.isRead ? '' : 'bg-primary/5'}`}>
                <div className="flex items-start gap-2">
                  {!n.isRead && <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-primary" />}
                  <div className="min-w-0">
                    <p className="text-sm font-semibold">{n.title}</p>
                    <p className="line-clamp-2 text-xs text-base-content/65">{n.message}</p>
                    <p className="mt-1 text-[11px] text-base-content/40">{dateFmt(n.createdAt, true)}</p>
                  </div>
                </div>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
