import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { imgSrc } from '@/lib/utils';

export default function CategoryCard({ c }) {
  return (
    <article className="card-eco group flex h-full flex-col overflow-hidden">
      <div className="aspect-[16/10] overflow-hidden bg-base-200">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={imgSrc(c.image)} alt={c.name} loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
      </div>
      <div className="flex flex-1 flex-col p-5">
        <h3 className="font-display text-xl font-semibold text-secondary">{c.name}</h3>
        <p className="mt-2 line-clamp-3 flex-1 text-sm leading-relaxed text-base-content/70">{c.description}</p>
        <Link href={`/waste-categories?category=${c.slug}`} className="mt-4 inline-flex items-center gap-1.5 text-sm font-bold text-primary">
          Learn More <ArrowRight size={15} className="transition group-hover:translate-x-1" />
        </Link>
      </div>
    </article>
  );
}
