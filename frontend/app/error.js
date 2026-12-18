'use client';
import { useEffect } from 'react';
import Link from 'next/link';
import { ServerCrash } from 'lucide-react';
import ErrorShell from '@/components/ErrorShell';

export default function ErrorPage({ error, reset }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <ErrorShell
      code="500"
      icon={ServerCrash}
      title="Something went wrong on our side"
      text="An unexpected error occurred. Our team has been notified – please try again in a moment."
      actions={
        <>
          <button onClick={() => reset()} className="btn-eco">Try again</button>
          <Link href="/" className="btn-eco-outline">Back to home</Link>
        </>
      }
    />
  );
}
