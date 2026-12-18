'use client';
import { CalendarClock, MapPin, Phone, Truck, User } from 'lucide-react';
import { StatusBadge, RequestProgress, TimelineLog } from './ui';
import { dateFmt, imgSrc, kg, money } from '@/lib/utils';

function Info({ icon: Icon, label, children }) {
  return (
    <div className="flex gap-3">
      <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary"><Icon size={16} /></span>
      <div className="min-w-0"><p className="text-xs font-semibold uppercase tracking-wide text-base-content/50">{label}</p><div className="text-sm font-medium">{children}</div></div>
    </div>
  );
}

/** Read-only presentation of a collection request, shared by Customer, Operator and Admin. */
export default function RequestView({ r, showCustomer, showOperator = true }) {
  const recycled = r.items.reduce((s, i) => s + (i.recyclableWeight || 0), 0);
  const nonRecycled = r.items.reduce((s, i) => s + (i.nonRecyclableWeight || 0), 0);
  const anyProcessed = r.items.some((i) => i.processingStatus === 'PROCESSED');

  return (
    <div className="space-y-5">
      <section className="dash-card">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-base-content/50">Request number</p>
            <h2 className="font-display text-2xl font-semibold text-secondary">{r.requestNumber}</h2>
            <p className="text-xs text-base-content/50">Created {dateFmt(r.createdAt, true)}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <div className="text-right"><p className="mb-1 text-[11px] font-semibold uppercase text-base-content/50">Collection</p><StatusBadge status={r.status} className="badge-md" /></div>
            <div className="text-right"><p className="mb-1 text-[11px] font-semibold uppercase text-base-content/50">Payment</p><StatusBadge status={r.paymentStatus} className="badge-md" /></div>
          </div>
        </div>
        <div className="mt-5"><RequestProgress status={r.status} /></div>
        {r.status === 'REJECTED' && r.rejectionReason && <div className="alert alert-error alert-soft mt-4"><span><b>Rejection reason:</b> {r.rejectionReason}</span></div>}
        {r.status === 'CANCELLED' && r.cancelReason && <div className="alert alert-warning alert-soft mt-4"><span><b>Cancelled:</b> {r.cancelReason}</span></div>}
      </section>

      <div className="grid gap-5 lg:grid-cols-3">
        <section className="dash-card space-y-4 lg:col-span-2">
          <h3 className="font-display text-lg font-semibold text-secondary">Pickup details</h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <Info icon={MapPin} label="Pickup address">{r.pickup.address}<br /><span className="text-base-content/60">{r.pickup.areaName}, {r.pickup.city}</span></Info>
            <Info icon={CalendarClock} label="Preferred">{dateFmt(r.pickup.preferredDate)}<br /><span className="text-base-content/60">{r.pickup.preferredTimeSlot}</span></Info>
            <Info icon={CalendarClock} label="Scheduled pickup">{r.schedule?.date ? <>{dateFmt(r.schedule.date)}<br /><span className="text-base-content/60">{r.schedule.timeSlot}</span></> : <span className="text-base-content/50">Not scheduled yet</span>}</Info>
            {showOperator && <Info icon={Truck} label="Assigned operator">{r.operatorSnapshot?.name ? <>{r.operatorSnapshot.name}<br /><span className="text-base-content/60">{r.operatorSnapshot.phone}</span></> : <span className="text-base-content/50">Not assigned yet</span>}</Info>}
            {showCustomer && <Info icon={User} label="Customer">{r.customerSnapshot?.name}<br /><span className="text-base-content/60">{r.customerSnapshot?.email}</span></Info>}
            {showCustomer && <Info icon={Phone} label="Customer phone">{r.customerSnapshot?.phone || '—'}</Info>}
          </div>
          {r.pickup.instructions && <p className="rounded-xl bg-base-200 p-3 text-sm"><b>Instructions:</b> {r.pickup.instructions}</p>}
        </section>

        <section className="dash-card space-y-3">
          <h3 className="font-display text-lg font-semibold text-secondary">Fees</h3>
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between"><dt className="text-base-content/60">Estimated fee</dt><dd className="font-semibold">{money(r.estimatedFee)}</dd></div>
            <div className="flex justify-between"><dt className="text-base-content/60">Final fee</dt><dd className="font-display text-xl font-semibold text-primary">{r.finalFee != null ? money(r.finalFee) : '—'}</dd></div>
            <div className="flex justify-between"><dt className="text-base-content/60">Collected weight</dt><dd className="font-semibold">{r.totalActualWeight ? kg(r.totalActualWeight) : '—'}</dd></div>
            <div className="flex justify-between"><dt className="text-base-content/60">Paid on</dt><dd className="font-semibold">{dateFmt(r.paidAt)}</dd></div>
          </dl>
          {r.finalFee != null && r.finalFeeConfirmedAt == null && <p className="text-xs text-base-content/50">The final fee will be confirmed by your operator.</p>}
        </section>
      </div>

      <section className="dash-card overflow-hidden !p-0">
        <h3 className="px-5 pt-5 font-display text-lg font-semibold text-secondary">Waste categories</h3>
        <div className="overflow-x-auto">
          <table className="table">
            <thead><tr><th>Category</th><th className="text-right">Price / kg</th><th className="text-right">Estimated</th><th className="text-right">Actual</th><th className="text-right">Line total</th>{anyProcessed && <th>Recycling</th>}</tr></thead>
            <tbody>
              {r.items.map((i) => (
                <tr key={String(i.category)}>
                  <td>
                    <div className="flex items-center gap-3">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={imgSrc(i.categoryImage)} alt="" className="h-10 w-10 rounded-lg object-cover" />
                      <div><p className="font-semibold">{i.categoryName}</p>{i.description && <p className="max-w-[220px] truncate text-xs text-base-content/55" title={i.description}>{i.description}</p>}</div>
                      {i.image && <a href={i.image} target="_blank" rel="noreferrer" className="link text-xs">photo</a>}
                    </div>
                  </td>
                  <td className="text-right">{money(i.unitPrice)}</td>
                  <td className="text-right">{kg(i.estimatedWeight)}</td>
                  <td className="text-right font-semibold">{i.actualWeight != null ? kg(i.actualWeight) : '—'}</td>
                  <td className="text-right">{money((i.actualWeight ?? i.estimatedWeight) * i.unitPrice)}</td>
                  {anyProcessed && (
                    <td className="text-xs">
                      {i.processingStatus === 'PROCESSED' ? (
                        <div>
                          <StatusBadge status="PROCESSED" />
                          <p className="mt-1 text-success">♻ {kg(i.recyclableWeight)} recyclable</p>
                          <p className="text-base-content/55">{kg(i.nonRecyclableWeight)} non-recyclable</p>
                          {i.recyclingCenterName && <p className="text-base-content/55">{i.recyclingCenterName}</p>}
                        </div>
                      ) : <StatusBadge status="PENDING" />}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {(r.collectionNotes || r.collectionProof || anyProcessed) && (
        <div className="grid gap-5 lg:grid-cols-2">
          {(r.collectionNotes || r.collectionProof) && (
            <section className="dash-card">
              <h3 className="font-display text-lg font-semibold text-secondary">Collection notes</h3>
              <p className="mt-1 text-xs text-base-content/50">Collected {dateFmt(r.collectedAt, true)}</p>
              {r.collectionNotes && <p className="mt-3 text-sm">{r.collectionNotes}</p>}
              {r.collectionProof && (
                <a href={r.collectionProof} target="_blank" rel="noreferrer" className="mt-3 block">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={r.collectionProof} alt="Collection proof" className="h-40 w-full rounded-xl object-cover" />
                </a>
              )}
            </section>
          )}
          {anyProcessed && (
            <section className="dash-card">
              <h3 className="font-display text-lg font-semibold text-secondary">Recycling summary</h3>
              <div className="mt-4 grid grid-cols-2 gap-3 text-center">
                <div className="rounded-xl bg-success/10 p-4"><p className="font-display text-2xl font-semibold text-success">{kg(recycled)}</p><p className="text-xs text-base-content/60">Recycled</p></div>
                <div className="rounded-xl bg-base-200 p-4"><p className="font-display text-2xl font-semibold text-secondary">{kg(nonRecycled)}</p><p className="text-xs text-base-content/60">Non-recyclable</p></div>
              </div>
              {recycled + nonRecycled > 0 && <p className="mt-3 text-center text-sm text-base-content/65">Recycling rate: <b>{Math.round((recycled / (recycled + nonRecycled)) * 100)}%</b></p>}
            </section>
          )}
        </div>
      )}

      <section className="dash-card">
        <h3 className="mb-4 font-display text-lg font-semibold text-secondary">Status timeline</h3>
        <TimelineLog entries={r.timeline} />
      </section>
    </div>
  );
}
