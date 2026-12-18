import { Suspense } from 'react';
import RequestWizard from './RequestWizard';

export const metadata = { title: 'Request pickup' };

export default function Page() {
  return (
    <Suspense>
      <RequestWizard />
    </Suspense>
  );
}
