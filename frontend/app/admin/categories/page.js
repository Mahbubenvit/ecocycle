'use client';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Eye, Loader2, Pencil, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { useApi, useDebounced, qs } from '@/lib/hooks';
import { api } from '@/lib/api';
import { ConfirmDialog, EmptyState, ErrorState, Field, ImageUpload, Modal, PageHeader, Pagination, SearchInput, TableSkeleton, Toggle } from '@/components/ui';
import { imgSrc, money } from '@/lib/utils';

const schema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(60),
  description: z.string().trim().min(10, 'Description must be at least 10 characters').max(500),
  pricePerKg: z.coerce.number({ error: 'Enter a price' }).min(0.01, 'Price must be greater than 0').max(10000),
  examples: z.string().max(400).optional(),
  image: z.string().min(1, 'A category image is required'),
  imagePublicId: z.string().optional(),
  isActive: z.boolean(),
});

function CategoryForm({ open, onClose, editing, onSaved }) {
  const { register, handleSubmit, reset, setValue, watch, formState: { errors, isSubmitting } } = useForm({ resolver: zodResolver(schema), defaultValues: { name: '', description: '', pricePerKg: '', examples: '', image: '', isActive: true } });
  useEffect(() => {
    if (!open) return;
    reset(editing ? { name: editing.name, description: editing.description, pricePerKg: editing.pricePerKg, examples: (editing.acceptedExamples || []).join(', '), image: editing.image, imagePublicId: editing.imagePublicId, isActive: editing.isActive } : { name: '', description: '', pricePerKg: '', examples: '', image: '', isActive: true });
  }, [open, editing, reset]);
  const image = watch('image');
  const isActive = watch('isActive');

  async function onSubmit(v) {
    const body = { name: v.name, description: v.description, pricePerKg: v.pricePerKg, image: v.image, imagePublicId: v.imagePublicId, isActive: v.isActive, acceptedExamples: (v.examples || '').split(',').map((s) => s.trim()).filter(Boolean) };
    try {
      await api(editing ? `/admin/categories/${editing._id}` : '/admin/categories', { method: editing ? 'PUT' : 'POST', body });
      toast.success(editing ? 'Category updated' : 'Category created');
      onSaved();
      onClose();
    } catch (e) {
      toast.error(e.message);
    }
  }

  return (
    <Modal open={open} onClose={onClose} title={editing ? 'Edit category' : 'New category'} wide
      footer={<><button className="btn btn-ghost" onClick={onClose} disabled={isSubmitting}>Cancel</button><button className="btn btn-primary" form="cat-form" disabled={isSubmitting}>{isSubmitting && <Loader2 size={16} className="animate-spin" />} {editing ? 'Save changes' : 'Create category'}</button></>}>
      <form id="cat-form" onSubmit={handleSubmit(onSubmit)} className="grid gap-4 md:grid-cols-2" noValidate>
        <Field label="Category name" required error={errors.name?.message}><input className="input input-bordered w-full" {...register('name')} /></Field>
        <Field label="Price per kg" required error={errors.pricePerKg?.message}><input type="number" step="0.01" min="0" className="input input-bordered w-full" {...register('pricePerKg')} /></Field>
        <div className="md:col-span-2"><Field label="Description" required error={errors.description?.message}><textarea rows={3} className="textarea textarea-bordered w-full" {...register('description')} /></Field></div>
        <div className="md:col-span-2"><Field label="Accepted examples" hint="Comma separated, e.g. PET bottles, Milk jugs" error={errors.examples?.message}><input className="input input-bordered w-full" {...register('examples')} /></Field></div>
        <div>
          <ImageUpload folder="categories" required label="Category image" value={image} onChange={(url, pid) => { setValue('image', url, { shouldValidate: true }); setValue('imagePublicId', pid || ''); }} />
          {errors.image && <p className="field-error">{errors.image.message}</p>}
        </div>
        <div className="flex items-end"><Toggle checked={isActive} onChange={(v) => setValue('isActive', v)} label={isActive ? 'Active – visible to customers' : 'Inactive – hidden from customers'} /></div>
      </form>
    </Modal>
  );
}

export default function AdminCategories() {
  const [q, setQ] = useState('');
  const [active, setActive] = useState('all');
  const [sort, setSort] = useState('name');
  const [page, setPage] = useState(1);
  const dq = useDebounced(q);
  const { data, meta, isLoading, error, mutate } = useApi(`/admin/categories${qs({ q: dq, active, sort, page, limit: 8 })}`);
  const [form, setForm] = useState({ open: false, editing: null });
  const [view, setView] = useState(null);
  const [del, setDel] = useState(null);
  const [busy, setBusy] = useState(false);

  async function remove() {
    setBusy(true);
    try {
      const res = await api(`/admin/categories/${del._id}`, { method: 'DELETE' });
      toast.success(res.message);
      setDel(null);
      mutate();
    } catch (e) {
      toast.error(e.message);
    } finally {
      setBusy(false);
    }
  }
  async function toggleActive(c) {
    try {
      await api(`/admin/categories/${c._id}`, { method: 'PUT', body: { isActive: !c.isActive } });
      toast.success(c.isActive ? 'Category deactivated' : 'Category activated');
      mutate();
    } catch (e) {
      toast.error(e.message);
    }
  }

  return (
    <>
      <PageHeader title="Waste categories" subtitle="Manage categories, pricing and availability." actions={<button className="btn btn-primary rounded-full" onClick={() => setForm({ open: true, editing: null })}><Plus size={16} /> Add category</button>} />
      <section className="dash-card overflow-hidden !p-0">
        <div className="flex flex-col gap-3 border-b border-base-300 p-4 sm:flex-row sm:items-center">
          <SearchInput value={q} onChange={(v) => { setQ(v); setPage(1); }} placeholder="Search categories" />
          <select className="select select-bordered w-full sm:w-44" value={active} onChange={(e) => { setActive(e.target.value); setPage(1); }} aria-label="Status"><option value="all">All</option><option value="true">Active</option><option value="false">Inactive</option></select>
          <select className="select select-bordered w-full sm:w-48" value={sort} onChange={(e) => { setSort(e.target.value); setPage(1); }} aria-label="Sort"><option value="name">Name A–Z</option><option value="-name">Name Z–A</option><option value="-price">Price high → low</option><option value="price">Price low → high</option><option value="-createdAt">Newest</option></select>
        </div>
        {isLoading ? <TableSkeleton rows={6} cols={5} /> : error ? <ErrorState error={error} onRetry={mutate} /> : !data?.length ? <EmptyState title="No categories found" /> : (
          <div className="overflow-x-auto">
            <table className="table">
              <thead><tr><th>Category</th><th className="text-right">Price / kg</th><th>Used in</th><th>Active</th><th /></tr></thead>
              <tbody>
                {data.map((c) => (
                  <tr key={c._id} className="hover">
                    <td><div className="flex items-center gap-3">{/* eslint-disable-next-line @next/next/no-img-element */}<img src={imgSrc(c.image)} alt="" className="h-12 w-16 rounded-lg object-cover" /><div><p className="font-semibold">{c.name}</p><p className="max-w-[260px] truncate text-xs text-base-content/55">{c.description}</p></div></div></td>
                    <td className="text-right font-semibold">{money(c.pricePerKg)}</td>
                    <td className="text-sm">{c.usedInRequests} request{c.usedInRequests === 1 ? '' : 's'}</td>
                    <td><input type="checkbox" className="toggle toggle-primary toggle-sm" checked={c.isActive} onChange={() => toggleActive(c)} aria-label={`Toggle ${c.name}`} /></td>
                    <td className="whitespace-nowrap text-right">
                      <button className="btn btn-ghost btn-xs" onClick={() => setView(c)} aria-label="View"><Eye size={15} /></button>
                      <button className="btn btn-ghost btn-xs" onClick={() => setForm({ open: true, editing: c })} aria-label="Edit"><Pencil size={15} /></button>
                      <button className="btn btn-ghost btn-xs text-error" onClick={() => setDel(c)} aria-label="Delete"><Trash2 size={15} /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pagination meta={meta} onPage={setPage} />
      </section>

      <CategoryForm open={form.open} editing={form.editing} onClose={() => setForm({ open: false, editing: null })} onSaved={mutate} />
      <Modal open={!!view} onClose={() => setView(null)} title={view?.name || ''}>
        {view && (
          <div className="space-y-3 text-sm">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={imgSrc(view.image)} alt={view.name} className="aspect-[16/9] w-full rounded-xl object-cover" />
            <p>{view.description}</p>
            <p><b>Price:</b> {money(view.pricePerKg)} / kg · <b>Status:</b> {view.isActive ? 'Active' : 'Inactive'} · <b>Used in:</b> {view.usedInRequests} requests</p>
            {view.acceptedExamples?.length > 0 && <div className="flex flex-wrap gap-1.5">{view.acceptedExamples.map((e) => <span key={e} className="badge badge-ghost">{e}</span>)}</div>}
          </div>
        )}
      </Modal>
      <ConfirmDialog open={!!del} onClose={() => setDel(null)} loading={busy} danger title="Delete category?" confirmText="Delete"
        message={del?.usedInRequests ? `“${del?.name}” is used in ${del.usedInRequests} collection record(s). It will be deactivated instead of deleted so existing requests keep their data.` : `“${del?.name}” will be permanently deleted.`} onConfirm={remove} />
    </>
  );
}
