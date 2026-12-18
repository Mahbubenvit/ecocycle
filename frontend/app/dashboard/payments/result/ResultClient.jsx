'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { AlertTriangle, CheckCircle2, Loader2, XCircle } from 'lucide-react';
import { api } from '@/lib/api';
import { money } from '@/lib/utils';

/** The redirect from the gateway is NOT trusted: we always ask our backend, which asks the gateway server-to-server. */
export default function ResultClient() {
  const params = useSearchParams();
  const sessionId = params.get('session_id');
  const hint = params.get('status');
  const [state, setState] = useState({ loading: true });
  const ran = useRef(false);

  useEffect(() => {
    if (ran.current) return;
    ran.current = true;
    if (!sessionId) return setState({ loading: false, error: 'Missing payment session.' });
    const path = hint === 'cancelled' ? '/customer/payments/cancel' : '/customer/payments/verify';
    api(path, { method: 'POST', body: { sessionId } })
      .then((res) => setState({ loading: false, payment: res.data }))
      .catch((e) => setState({ loading: false, error: e.message }));
  }, [sessionId, hint]);

  const p = state.payment;
  return (
    <div className="dash-card mx-auto max-w-lg py-10 text-center">
      {state.loading && (
        <div role="status" aria-live="polite">
          <Loader2 className="mx-auto animate-spin text-primary" size={56} />
          <h1 className="mt-4 font-display text-2xl font-semibold text-secondary">Verifying your payment…</h1>
          <p className="mt-2 text-sm text-base-content/60">Please wait while we confirm the transaction with the payment gateway. Do not close this page.</p>
        </div>
      )}
      {!state.loading && state.error && (
        <>
          <AlertTriangle className="mx-auto text-warning" size={56} />
          <h1 className="mt-4 font-display text-2xl font-semibold text-secondary">We couldn’t verify the payment</h1>
          <p className="mt-2 text-sm text-base-content/65">{state.error}</p>
          <Link href="/dashboard/requests" className="btn btn-primary mt-6 rounded-full">Back to my requests</Link>
        </>
      )}
      {p?.status === 'PAID' && (
        <>
          <CheckCircle2 className="mx-auto text-success" size={64} />
          <h1 className="mt-4 font-display text-3xl font-semibold text-secondary">Payment successful</h1>
          <p className="mt-2 text-base-content/70">{money(p.amount)} paid for <b>{p.requestNumber}</b></p>
          <p className="mt-1 break-all font-mono text-xs text-base-content/50">Transaction {p.transactionId}</p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link href={`/dashboard/requests/${p.request}`} className="btn btn-primary rounded-full">View request</Link>
            <Link href="/dashboard/payments" className="btn btn-outline rounded-full">Payment history</Link>
          </div>
        </>
      )}
      {p && p.status !== 'PAID' && (
        <>
          {p.status === 'PENDING' ? <Loader2 className="mx-auto text-warning" size={56} /> : <XCircle className="mx-auto text-error" size={64} />}
          <h1 className="mt-4 font-display text-3xl font-semibold text-secondary">{p.status === 'PENDING' ? 'Payment still processing' : p.status === 'CANCELLED' ? 'Payment cancelled' : 'Payment failed'}</h1>
          <p className="mt-2 text-sm text-base-content/65">{p.status === 'PENDING' ? 'The gateway has not confirmed the payment yet. Refresh in a moment.' : p.failureReason || 'No money was taken. You can try again at any time.'}</p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link href={`/dashboard/requests/${p.request}`} className="btn btn-primary rounded-full">{p.status === 'PENDING' ? 'View request' : 'Try again'}</Link>
            <Link href="/dashboard/payments" className="btn btn-outline rounded-full">Payment history</Link>
          </div>
        </>
      )}
    </div>
  );
}
