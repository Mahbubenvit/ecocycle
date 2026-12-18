'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Eye, Loader2, Pencil, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { useApi, useDebounced, qs } from '@/lib/hooks';
import { api } from '@/lib/api';
import { ConfirmDialog, EmptyState, ErrorState, Field, ImageUpload, Modal, PageHeader, Pagination, SearchInput, Skeleton, StatusBadge, TableSkeleton, Toggle } from '@/components/ui';
import { Avatar } from '@/components/Navbar';
import { dateFmt, kg } from '@/lib/utils';

const phone = z.string().trim().regex(/^\+?[0-9][0-9\s-]{6,17}$/, 'Enter a valid phone number');
const createSchema = z.object({
  name: z.string().trim().min(2, 'Full name is required').max(80),
  email: z.string().trim().min(1, 'Email is required').email('Enter a valid email'),
  phone,
  password: z.string().min(8, 'Temporary password must be at least 8 characters').regex(/[A-Za-z]/, 'Include at least one letter').regex(/[0-9]/, 'Include at least one number'),
  image: z.string().optional(),
});
const editSchema = z.object({ name: z.string().trim().min(2, 'Full name is required').max(80), phone, image: z.string().optional(), isActive: z.boolean() });

function OperatorForm({ open, onClose, editing, onSaved }) {
  const schema = editing ? editSchema : createSchema;
  const { register, handleSubmit, reset, setValue, watch, formState: { errors, isSubmitting } } = useForm({ resolver: zodResolver(schema), defaultValues: { name: '', email: '', phone: '', password: '', image: '', isActive: true } });
  useEffect(() => { if (open) reset(editing ? { name: editing.name, phone: editing.phone, image: editing.image || '', isActive: editing.isActive } : { name: '', email: '', phone: '', password: '', image: '', isActive: true }); }, [open, editing, reset]);
  const image = watch('image');
  const isActive = watch('isActive');

  async function onSubmit(v) {
    try {
      if (editing) await api(`/admin/operators/${editing.id}`, { method: 'PUT', body: { name: v.name, phone: v.phone, image: v.image || '', isActive: v.isActive } });
      else await api('/admin/operators', { method: 'POST', body: { name: v.name, email: v.email, phone: v.phone, password: v.password, image: v.image || '' } });
      toast.success(editing ? 'Operator updated' : 'Operator account created');
      onSaved(); onClose();
    } catch (e) { toast.error(e.message); }
  }

  return (
    <Modal open={open} onClose={onClose} title={editing ? 'Edit operator' : 'Create operator account'}
      footer={<><button className="btn btn-ghost" onClick={onClose} disabled={isSubmitting}>Cancel</button><button className="btn btn-primary" form="op-form" disabled={isSubmitting}>{isSubmitting && <Loader2 size={16} className="animate-spin" />} {editing ? 'Save changes' : 'Create operator'}</button></>}>
      <form id="op-form" onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <ImageUpload compact folder="profiles" label="Profile image (optional)" value={image} onChange={(u) => setValue('image', u)} />
        <Field label="Full name" required error={errors.name?.message}><input className="input input-bordered w-full" {...register('name')} /></Field>
        {!editing ? <Field label="Email" required error={errors.email?.message}><input type="email" className="input input-bordered w-full" {...register('email')} /></Field> : <Field label="Email" hint="Email cannot be changed"><input className="input input-bordered w-full" value={editing.email} disabled readOnly /></Field>}
        <Field label="Phone number" required error={errors.phone?.message}><input className="input input-bordered w-full" {...register('phone')} /></Field>
        {!editing && <Field label="Temporary password" required hint="Share it securely – the operator can use it to log in." error={errors.password?.message}><input type="text" autoComplete="off" className="input input-bordered w-full font-mono" {...register('password')} /></Field>}
        {editing && <Toggle checked={isActive} onChange={(v) => setValue('isActive', v)} label={isActive ? 'Active' : 'Deactivated – cannot log in'} />}
      </form>
    </Modal>
  );
}

function OperatorDetails({ id, onClose }) {
  const { data, isLoading } = useApi(id ? `/admin/operators/${id}` : null);
  return (
    <Modal open={!!id} onClose={onClose} title="Operator details" wide>
      {isLoading || !data ? <Skeleton className="h-48" /> : (
        <div className="space-y-5">
          <div className="flex items-center gap-4"><Avatar user={data} size={64} /><div><p className="font-display text-xl font-semibold text-secondary">{data.name}</p><p className="text-sm text-base-content/60">{data.email} · {data.phone}</p><span className={`badge badge-sm mt-1 ${data.isActive ? 'badge-success' : 'badge-error'}`}>{data.isActive ? 'Active' : 'Deactivated'}</span></div></div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 text-center">
            {[['Assigned', data.assigned], ['Active', data.active], ['Completed', data.completed], ['Collected', kg(data.collectedWeight)]].map(([k, v]) => <div key={k} className="rounded-xl bg-base-200 p-3"><p className="font-display text-xl font-semibold text-secondary">{v}</p><p className="text-xs text-base-content/55">{k}</p></div>)}
          </div>
          <div>
            <h4 className="mb-2 font-semibold">Assigned requests</h4>
            {!data.requests.length ? <p className="text-sm text-base-content/55">No requests assigned yet.</p> : (
              <div className="overflow-x-auto rounded-xl border border-base-300"><table className="table table-sm"><thead><tr><th>Request</th><th>Customer</th><th>Area</th><th>Status</th></tr></thead>
                <tbody>{data.requests.map((r) => <tr key={r._id}><td><Link className="font-semibold text-primary" href={`/admin/requests/${r._id}`}>{r.requestNumber}</Link></td><td>{r.customerSnapshot?.name}</td><td>{r.pickup?.areaName}</td><td><StatusBadge status={r.status} /></td></tr>)}</tbody></table></div>
            )}
          </div>
          <p className="text-xs text-base-content/45">Joined {dateFmt(data.createdAt)}</p>
        </div>
      )}
    </Modal>
  );
}

export default function AdminOperators() {
  const [q, setQ] = useState('');
  const [active, setActive] = useState('all');
  const [sort, setSort] = useState('-createdAt');
  const [page, setPage] = useState(1);
  const dq = useDebounced(q);
  const { data, meta, isLoading, error, mutate } = useApi(`/admin/operators${qs({ q: dq, active, sort, page, limit: 8 })}`);
  const [form, setForm] = useState({ open: false, editing: null });
  const [view, setView] = useState(null);
  const [del, setDel] = useState(null);
  const [busy, setBusy] = useState(false);

  async function remove() {
    setBusy(true);
    try { const res = await api(`/admin/operators/${del.id}`, { method: 'DELETE' }); toast.success(res.message); setDel(null); mutate(); }
    catch (e) { toast.error(e.message); } finally { setBusy(false); }
  }
  async function toggle(o) {
    try { await api(`/admin/operators/${o.id}`, { method: 'PUT', body: { isActive: !o.isActive } }); toast.success(o.isActive ? 'Operator deactivated' : 'Operator activated'); mutate(); }
    catch (e) { toast.error(e.message); }
  }

  return (
    <>
      <PageHeader title="Operators" subtitle="Only administrators can create operator accounts." actions={<button className="btn btn-primary rounded-full" onClick={() => setForm({ open: true, editing: null })}><Plus size={16} /> Add operator</button>} />
      <section className="dash-card overflow-hidden !p-0">
        <div className="flex flex-col gap-3 border-b border-base-300 p-4 sm:flex-row sm:items-center">
          <SearchInput value={q} onChange={(v) => { setQ(v); setPage(1); }} placeholder="Search name, email or phone" />
          <select className="select select-bordered w-full sm:w-44" value={active} onChange={(e) => { setActive(e.target.value); setPage(1); }} aria-label="Status"><option value="all">All</option><option value="true">Active</option><option value="false">Deactivated</option></select>
          <select className="select select-bordered w-full sm:w-44" value={sort} onChange={(e) => { setSort(e.target.value); setPage(1); }} aria-label="Sort"><option value="-createdAt">Newest</option><option value="createdAt">Oldest</option><option value="name">Name A–Z</option></select>
        </div>
        {isLoading ? <TableSkeleton rows={5} cols={6} /> : error ? <ErrorState error={error} onRetry={mutate} /> : !data?.length ? <EmptyState title="No operators found" text="Create the first operator account to start assigning requests." /> : (
          <div className="overflow-x-auto">
            <table className="table">
              <thead><tr><th>Operator</th><th>Phone</th><th className="text-right">Assigned</th><th className="text-right">Completed</th><th>Active</th><th /></tr></thead>
              <tbody>
                {data.map((o) => (
                  <tr key={o.id} className="hover">
                    <td><div className="flex items-center gap-3"><Avatar user={o} size={40} /><div><p className="font-semibold">{o.name}</p><p className="text-xs text-base-content/55">{o.email}</p></div></div></td>
                    <td className="whitespace-nowrap text-sm">{o.phone}</td>
                    <td className="text-right">{o.assigned}</td><td className="text-right">{o.completed}</td>
                    <td><input type="checkbox" className="toggle toggle-primary toggle-sm" checked={o.isActive} onChange={() => toggle(o)} aria-label={`Toggle ${o.name}`} /></td>
                    <td className="whitespace-nowrap text-right"><button className="btn btn-ghost btn-xs" onClick={() => setView(o.id)} aria-label="View"><Eye size={15} /></button><button className="btn btn-ghost btn-xs" onClick={() => setForm({ open: true, editing: o })} aria-label="Edit"><Pencil size={15} /></button><button className="btn btn-ghost btn-xs text-error" onClick={() => setDel(o)} aria-label="Delete"><Trash2 size={15} /></button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pagination meta={meta} onPage={setPage} />
      </section>
      <OperatorForm open={form.open} editing={form.editing} onClose={() => setForm({ open: false, editing: null })} onSaved={mutate} />
      <OperatorDetails id={view} onClose={() => setView(null)} />
      <ConfirmDialog open={!!del} onClose={() => setDel(null)} loading={busy} danger title="Delete operator?" confirmText="Delete"
        message={del?.assigned ? `${del.name} has ${del.assigned} collection record(s). The account will be deactivated instead of deleted.` : `${del?.name}'s account will be permanently deleted.`} onConfirm={remove} />
    </>
  );
}
