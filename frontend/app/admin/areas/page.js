'use client';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Loader2, Pencil, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { useApi, useDebounced, qs } from '@/lib/hooks';
import { api } from '@/lib/api';
import { ConfirmDialog, EmptyState, ErrorState, Field, Modal, PageHeader, Pagination, SearchInput, TableSkeleton, Toggle } from '@/components/ui';

const schema = z.object({
  name: z.string().trim().min(2, 'Area name is required').max(80),
  city: z.string().trim().min(2, 'City / district is required').max(80),
  description: z.string().trim().max(300).optional(),
  isActive: z.boolean(),
});

function AreaForm({ open, onClose, editing, onSaved }) {
  const { register, handleSubmit, reset, setValue, watch, formState: { errors, isSubmitting } } = useForm({ resolver: zodResolver(schema), defaultValues: { name: '', city: '', description: '', isActive: true } });
  useEffect(() => { if (open) reset(editing ? { name: editing.name, city: editing.city, description: editing.description || '', isActive: editing.isActive } : { name: '', city: '', description: '', isActive: true }); }, [open, editing, reset]);
  const isActive = watch('isActive');
  async function onSubmit(v) {
    try {
      await api(editing ? `/admin/areas/${editing._id}` : '/admin/areas', { method: editing ? 'PUT' : 'POST', body: v });
      toast.success(editing ? 'Area updated' : 'Area created');
      onSaved(); onClose();
    } catch (e) { toast.error(e.message); }
  }
  return (
    <Modal open={open} onClose={onClose} title={editing ? 'Edit area' : 'New collection area'}
      footer={<><button className="btn btn-ghost" onClick={onClose} disabled={isSubmitting}>Cancel</button><button className="btn btn-primary" form="area-form" disabled={isSubmitting}>{isSubmitting && <Loader2 size={16} className="animate-spin" />} Save</button></>}>
      <form id="area-form" onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <Field label="Area name" required error={errors.name?.message}><input className="input input-bordered w-full" {...register('name')} /></Field>
        <Field label="City / district" required error={errors.city?.message}><input className="input input-bordered w-full" {...register('city')} /></Field>
        <Field label="Short description" error={errors.description?.message}><textarea rows={3} className="textarea textarea-bordered w-full" {...register('description')} /></Field>
        <Toggle checked={isActive} onChange={(v) => setValue('isActive', v)} label={isActive ? 'Active – customers can request here' : 'Inactive'} />
      </form>
    </Modal>
  );
}

export default function AdminAreas() {
  const [q, setQ] = useState('');
  const [active, setActive] = useState('all');
  const [sort, setSort] = useState('name');
  const [page, setPage] = useState(1);
  const dq = useDebounced(q);
  const { data, meta, isLoading, error, mutate } = useApi(`/admin/areas${qs({ q: dq, active, sort, page, limit: 8 })}`);
  const [form, setForm] = useState({ open: false, editing: null });
  const [del, setDel] = useState(null);
  const [busy, setBusy] = useState(false);

  async function remove() {
    setBusy(true);
    try { const res = await api(`/admin/areas/${del._id}`, { method: 'DELETE' }); toast.success(res.message); setDel(null); mutate(); }
    catch (e) { toast.error(e.message); } finally { setBusy(false); }
  }
  async function toggle(a) {
    try { await api(`/admin/areas/${a._id}`, { method: 'PUT', body: { isActive: !a.isActive } }); toast.success(a.isActive ? 'Area deactivated' : 'Area activated'); mutate(); }
    catch (e) { toast.error(e.message); }
  }

  return (
    <>
      <PageHeader title="Collection areas" subtitle="Customers can only request pickups from active areas." actions={<button className="btn btn-primary rounded-full" onClick={() => setForm({ open: true, editing: null })}><Plus size={16} /> Add area</button>} />
      <section className="dash-card overflow-hidden !p-0">
        <div className="flex flex-col gap-3 border-b border-base-300 p-4 sm:flex-row sm:items-center">
          <SearchInput value={q} onChange={(v) => { setQ(v); setPage(1); }} placeholder="Search name or city" />
          <select className="select select-bordered w-full sm:w-44" value={active} onChange={(e) => { setActive(e.target.value); setPage(1); }} aria-label="Status"><option value="all">All</option><option value="true">Active</option><option value="false">Inactive</option></select>
          <select className="select select-bordered w-full sm:w-44" value={sort} onChange={(e) => { setSort(e.target.value); setPage(1); }} aria-label="Sort"><option value="name">Name A–Z</option><option value="city">City A–Z</option><option value="-createdAt">Newest</option></select>
        </div>
        {isLoading ? <TableSkeleton rows={5} cols={5} /> : error ? <ErrorState error={error} onRetry={mutate} /> : !data?.length ? <EmptyState title="No areas found" /> : (
          <div className="overflow-x-auto">
            <table className="table">
              <thead><tr><th>Area</th><th>City / district</th><th>Description</th><th>Requests</th><th>Active</th><th /></tr></thead>
              <tbody>
                {data.map((a) => (
                  <tr key={a._id} className="hover">
                    <td className="font-semibold">{a.name}</td><td>{a.city}</td>
                    <td className="max-w-[260px] truncate text-sm text-base-content/65" title={a.description}>{a.description || '—'}</td>
                    <td>{a.usedInRequests}</td>
                    <td><input type="checkbox" className="toggle toggle-primary toggle-sm" checked={a.isActive} onChange={() => toggle(a)} aria-label={`Toggle ${a.name}`} /></td>
                    <td className="whitespace-nowrap text-right"><button className="btn btn-ghost btn-xs" onClick={() => setForm({ open: true, editing: a })} aria-label="Edit"><Pencil size={15} /></button><button className="btn btn-ghost btn-xs text-error" onClick={() => setDel(a)} aria-label="Delete"><Trash2 size={15} /></button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pagination meta={meta} onPage={setPage} />
      </section>
      <AreaForm open={form.open} editing={form.editing} onClose={() => setForm({ open: false, editing: null })} onSaved={mutate} />
      <ConfirmDialog open={!!del} onClose={() => setDel(null)} loading={busy} danger title="Delete area?" confirmText="Delete"
        message={del?.usedInRequests ? `“${del.name}” has ${del.usedInRequests} collection record(s) and will be deactivated instead of deleted.` : `“${del?.name}” will be permanently deleted.`} onConfirm={remove} />
    </>
  );
}
