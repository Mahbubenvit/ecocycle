'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Eye, EyeOff, Loader2, ShieldCheck, Truck, User } from 'lucide-react';
import { toast } from 'sonner';
import { authClient } from '@/lib/auth-client';
import { Field } from '@/components/ui';
import { GoogleIcon } from '@/components/SocialIcons';

// Demo accounts from the seed script (README). Hide on a real deployment with NEXT_PUBLIC_DEMO_LOGIN=false.
const DEMOS = [
  { role: 'Admin', icon: ShieldCheck, email: 'admin@ecocycle.test', password: 'Admin@12345' },
  { role: 'Operator', icon: Truck, email: 'operator@ecocycle.test', password: 'Operator@12345' },
  { role: 'Customer', icon: User, email: 'customer@ecocycle.test', password: 'Customer@12345' },
];

const schema = z.object({
  email: z.string().trim().min(1, 'Email is required').email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

export default function LoginForm() {
  const next = useSearchParams().get('next') || '';
  const [show, setShow] = useState(false);
  const [gLoading, setGLoading] = useState(false);
  const { register, handleSubmit, setValue, formState: { errors, isSubmitting } } = useForm({ resolver: zodResolver(schema), defaultValues: { email: '', password: '' } });
  const demoOn = process.env.NEXT_PUBLIC_DEMO_LOGIN !== 'false';
  const [picked, setPicked] = useState('');
  const googleOn = process.env.NEXT_PUBLIC_GOOGLE_ENABLED === 'true';

  async function onSubmit(values) {
    const { error } = await authClient.signIn.email({ email: values.email, password: values.password });
    if (error) {
      toast.error(error.message || 'Invalid email or password');
      return;
    }
    toast.success('Welcome back!');
    // full page load, so nothing cached from a previous account survives
    window.location.assign(`/go${next ? `?next=${encodeURIComponent(next)}` : ''}`);
  }

  function fillDemo(d) {
    setValue('email', d.email, { shouldValidate: true });
    setValue('password', d.password, { shouldValidate: true });
    setPicked(d.role);
  }

  async function google() {
    setGLoading(true);
    const { error } = await authClient.signIn.social({ provider: 'google', callbackURL: '/go' });
    if (error) {
      toast.error(error.message || 'Google sign-in failed');
      setGLoading(false);
    }
  }

  return (
    <div>
      <h1 className="font-display text-3xl font-semibold text-secondary">Welcome back</h1>
      <p className="mt-1 text-sm text-base-content/60">Log in to manage your pickups and payments.</p>
      {demoOn && (
        <div className="mt-6 rounded-2xl border border-base-300 bg-base-200/60 p-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-base-content/55">Try a demo account</p>
          <div className="mt-2 grid grid-cols-3 gap-2">
            {DEMOS.map((d) => (
              <button key={d.role} type="button" onClick={() => fillDemo(d)} aria-pressed={picked === d.role}
                className={`flex flex-col items-center gap-1 rounded-xl border px-2 py-2 text-xs font-semibold transition ${picked === d.role ? 'border-primary bg-primary/10 text-primary' : 'border-base-300 bg-base-100 hover:border-primary/50'}`}>
                <d.icon size={18} /> {d.role}
              </button>
            ))}
          </div>
          <p className="mt-2 text-[11px] text-base-content/50">Click a role to fill the form, then press Login.</p>
        </div>
      )}
      <form onSubmit={handleSubmit(onSubmit)} className="mt-5 space-y-4" noValidate>
        <Field label="Email address" error={errors.email?.message}>
          <input type="email" autoComplete="email" className="input input-bordered w-full" placeholder="you@example.com" {...register('email')} />
        </Field>
        <Field label="Password" error={errors.password?.message}>
          <div className="relative">
            <input type={show ? 'text' : 'password'} autoComplete="current-password" className="input input-bordered w-full pr-11" placeholder="••••••••" {...register('password')} />
            <button type="button" onClick={() => setShow((s) => !s)} className="absolute right-3 top-1/2 -translate-y-1/2 text-base-content/50" aria-label={show ? 'Hide password' : 'Show password'}>{show ? <EyeOff size={18} /> : <Eye size={18} />}</button>
          </div>
        </Field>
        <button type="submit" disabled={isSubmitting} className="btn btn-primary w-full rounded-full">
          {isSubmitting && <Loader2 size={16} className="animate-spin" />} {isSubmitting ? 'Signing in…' : 'Login'}
        </button>
      </form>
      {googleOn && (
        <>
          <div className="divider my-6 text-xs text-base-content/40">OR</div>
          <button onClick={google} disabled={gLoading} className="btn w-full rounded-full border-base-300 bg-base-100">
            {gLoading ? <Loader2 size={16} className="animate-spin" /> : <GoogleIcon width={18} height={18} />} Continue with Google
          </button>
        </>
      )}
      <p className="mt-8 text-center text-sm text-base-content/65">
        New to EcoCycle? <Link href="/register" className="font-bold text-primary">Create an account</Link>
      </p>
    </div>
  );
}
