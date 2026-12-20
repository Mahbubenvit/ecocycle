'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Eye, EyeOff, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { authClient } from '@/lib/auth-client';
import { Field } from '@/components/ui';
import { GoogleIcon } from '@/components/SocialIcons';

const schema = z
  .object({
    name: z.string().trim().min(2, 'Full name must be at least 2 characters').max(80),
    email: z.string().trim().min(1, 'Email is required').email('Enter a valid email address'),
    phone: z.string().trim().regex(/^\+?[0-9][0-9\s-]{6,17}$/, 'Enter a valid phone number'),
    password: z.string().min(8, 'Password must be at least 8 characters').regex(/[A-Za-z]/, 'Include at least one letter').regex(/[0-9]/, 'Include at least one number'),
    confirm: z.string().min(1, 'Please confirm your password'),
  })
  .refine((d) => d.password === d.confirm, { path: ['confirm'], message: 'Passwords do not match' });

export default function RegisterForm({ googleOn }) {
  const [show, setShow] = useState(false);
  const [gLoading, setGLoading] = useState(false);
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({ resolver: zodResolver(schema), defaultValues: { name: '', email: '', phone: '', password: '', confirm: '' } });

  async function onSubmit(v) {
    // NOTE: no role is sent – the server always creates a Customer
    const { error } = await authClient.signUp.email({ name: v.name, email: v.email, password: v.password, phone: v.phone });
    if (error) {
      toast.error(/exist|already/i.test(error.message || '') ? 'An account with this email already exists' : error.message || 'Registration failed');
      return;
    }
    toast.success('Account created! Welcome to EcoCycle 🌱');
    // full page load, so nothing cached from a previous account survives
    window.location.assign('/go');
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
      <h1 className="font-display text-3xl font-semibold text-secondary">Create your account</h1>
      <p className="mt-1 text-sm text-base-content/60">Join EcoCycle and request your first pickup in minutes. This creates a customer account; operators are added by the administrator.</p>
      <form onSubmit={handleSubmit(onSubmit)} className="mt-7 space-y-4" noValidate>
        <Field label="Full name" required error={errors.name?.message}><input autoComplete="name" className="input input-bordered w-full" placeholder="Jane Doe" {...register('name')} /></Field>
        <Field label="Email address" required error={errors.email?.message}><input type="email" autoComplete="email" className="input input-bordered w-full" placeholder="you@example.com" {...register('email')} /></Field>
        <Field label="Phone number" required error={errors.phone?.message}><input type="tel" autoComplete="tel" className="input input-bordered w-full" placeholder="+1 555 123 4567" {...register('phone')} /></Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Password" required error={errors.password?.message}>
            <div className="relative">
              <input type={show ? 'text' : 'password'} autoComplete="new-password" className="input input-bordered w-full pr-10" {...register('password')} />
              <button type="button" onClick={() => setShow((s) => !s)} className="absolute right-3 top-1/2 -translate-y-1/2 text-base-content/50" aria-label={show ? 'Hide password' : 'Show password'}>{show ? <EyeOff size={16} /> : <Eye size={16} />}</button>
            </div>
          </Field>
          <Field label="Confirm password" required error={errors.confirm?.message}><input type={show ? 'text' : 'password'} autoComplete="new-password" className="input input-bordered w-full" {...register('confirm')} /></Field>
        </div>
        <button type="submit" disabled={isSubmitting} className="btn btn-primary w-full rounded-full">
          {isSubmitting && <Loader2 size={16} className="animate-spin" />} {isSubmitting ? 'Creating account…' : 'Register'}
        </button>
        <p className="text-center text-xs text-base-content/50">By registering you agree to our <Link href="/terms" className="underline">Terms</Link> and <Link href="/privacy" className="underline">Privacy Policy</Link>.</p>
      </form>
      {googleOn && (
        <>
          <div className="divider my-5 text-xs text-base-content/40">OR</div>
          <button onClick={google} disabled={gLoading} className="btn w-full rounded-full border-base-300 bg-base-100">
            {gLoading ? <Loader2 size={16} className="animate-spin" /> : <GoogleIcon width={18} height={18} />} Sign up with Google
          </button>
        </>
      )}
      <p className="mt-6 text-center text-sm text-base-content/65">Already have an account? <Link href="/login" className="font-bold text-primary">Login</Link></p>
    </div>
  );
}
