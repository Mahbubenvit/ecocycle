'use client';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { Field, ImageUpload, PageHeader, Skeleton } from './ui';
import { useApi } from '@/lib/hooks';
import { api } from '@/lib/api';
import { useSession } from '@/lib/auth-client';
import { dateFmt } from '@/lib/utils';
import { Avatar } from './Navbar';

const schema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(80),
  phone: z.string().trim().regex(/^\+?[0-9][0-9\s-]{6,17}$/, 'Enter a valid phone number'),
  image: z.string().optional(),
});

export default function ProfileForm() {
  const { data, isLoading, mutate } = useApi('/me');
  const session = useSession();
  const { register, handleSubmit, reset, setValue, watch, formState: { errors, isSubmitting, isDirty } } = useForm({ resolver: zodResolver(schema), defaultValues: { name: '', phone: '', image: '' } });
  const image = watch('image');

  useEffect(() => {
    if (data) reset({ name: data.name, phone: data.phone || '', image: data.image || '' });
  }, [data, reset]);

  async function onSubmit(v) {
    try {
      await api('/me', { method: 'PATCH', body: { name: v.name, phone: v.phone, image: v.image || '' } });
      toast.success('Profile updated');
      await mutate();
      session.refetch?.();
    } catch (e) {
      toast.error(e.message);
    }
  }

  return (
    <>
      <PageHeader title="My Profile" subtitle="View and update your personal information." />
      <div className="grid gap-5 lg:grid-cols-3">
        <section className="dash-card flex flex-col items-center gap-3 text-center">
          {isLoading ? <Skeleton className="h-24 w-24 rounded-full" /> : <Avatar user={{ name: data?.name, image: image || data?.image }} size={96} />}
          <p className="font-display text-xl font-semibold text-secondary">{data?.name || '…'}</p>
          <p className="text-sm text-base-content/60">{data?.email}</p>
          <span className="badge badge-primary capitalize">{data?.role}</span>
          <p className="text-xs text-base-content/50">Member since {dateFmt(data?.createdAt)}</p>
        </section>
        <section className="dash-card lg:col-span-2">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
            <ImageUpload folder="profiles" label="Profile image (optional)" value={image} onChange={(url) => setValue('image', url, { shouldDirty: true })} />
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Full name" required error={errors.name?.message}><input className="input input-bordered w-full" {...register('name')} /></Field>
              <Field label="Phone number" required error={errors.phone?.message}><input className="input input-bordered w-full" {...register('phone')} /></Field>
            </div>
            <Field label="Email address" hint="Email cannot be changed."><input className="input input-bordered w-full" value={data?.email || ''} disabled readOnly /></Field>
            <button className="btn btn-primary rounded-full px-8" disabled={isSubmitting || !isDirty}>{isSubmitting && <Loader2 size={16} className="animate-spin" />} Save changes</button>
          </form>
        </section>
      </div>
    </>
  );
}
