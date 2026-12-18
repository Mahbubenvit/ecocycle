import { LogoMark } from '@/components/Logo';

export default function Loading() {
  return (
    <div className="grid min-h-[60vh] place-items-center" role="status" aria-label="Loading">
      <div className="flex flex-col items-center gap-4">
        <div className="animate-pulse"><LogoMark size={56} /></div>
        <span className="loading loading-dots loading-md text-primary" />
      </div>
    </div>
  );
}
