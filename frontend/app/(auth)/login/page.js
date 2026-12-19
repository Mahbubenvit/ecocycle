import { Suspense } from 'react';
import LoginForm from './LoginForm';
import { googleEnabled } from '@/lib/google';

export const metadata = { title: 'Login' };

export default function LoginPage() {
  return (
    <Suspense>
      <LoginForm googleOn={googleEnabled()} />
    </Suspense>
  );
}
