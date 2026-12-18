import { Suspense } from 'react';
import CategoriesClient from './CategoriesClient';
import { CardsSkeleton } from '@/components/ui';

export const metadata = { title: 'Waste Categories' };

export default function WasteCategoriesPage() {
  return (
    <>
      <section className="leaf-bg">
        <div className="container-page py-14 text-center sm:py-16">
          <p className="eyebrow">Waste categories</p>
          <h1 className="mt-3 font-display text-4xl font-semibold text-secondary sm:text-5xl">What can we collect?</h1>
          <p className="lead mx-auto mt-4 max-w-2xl">Browse every active category with accepted items and the current price per kilogram.</p>
        </div>
      </section>
      <section className="section">
        <div className="container-page">
          <Suspense fallback={<CardsSkeleton />}>
            <CategoriesClient />
          </Suspense>
        </div>
      </section>
    </>
  );
}
