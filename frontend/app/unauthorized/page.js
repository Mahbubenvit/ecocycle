import Link from 'next/link';
import { LogIn } from 'lucide-react';
import ErrorShell from '@/components/ErrorShell';

export const metadata = { title: 'Unauthorized' };

export default function Unauthorized() {
  return (
    <ErrorShell
      code="401"
      icon={LogIn}
      title="Please sign in to continue"
      text="Your session has expired, your account is inactive, or you are not signed in. Log in to access this page."
      actions={
        <>
          <Link href="/login" className="btn-eco">Go to login</Link>
          <Link href="/" className="btn-eco-outline">Back to home</Link>
        </>
      }
    />
  );
}
