import { Trash2 } from 'lucide-react';
import ErrorShell from '@/components/ErrorShell';

export const metadata = { title: 'Page not found' };

export default function NotFound() {
  return <ErrorShell code="404" icon={Trash2} title="This page ended up in the bin" text="The page you are looking for doesn’t exist or has been moved. Let’s get you back on track." />;
}
