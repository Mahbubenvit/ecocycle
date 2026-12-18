'use client';
import { useState } from 'react';
import { Download, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { api } from '@/lib/api';
import { downloadCsv } from '@/lib/csv';
import { dateFmt } from '@/lib/utils';

const HEAD = ['Request', 'Created', 'Customer', 'Categories', 'Area', 'Pickup date', 'Status', 'Payment', 'Collected kg', 'Fee'];

/** Exports every request matching the current filters (all pages) as a CSV. `path` = list endpoint + filter query, without page/limit. */
export default function ExportCsvButton({ path, filename = 'ecocycle-requests.csv', includeCustomer = false }) {
  const [busy, setBusy] = useState(false);
  async function run() {
    setBusy(true);
    try {
      const rows = [];
      const join = path.includes('?') ? '&' : '?';
      for (let page = 1; page <= 40; page++) {
        const res = await api(`${path}${join}page=${page}&limit=50`);
        rows.push(...(res.data || []));
        if (page >= (res.meta?.totalPages || 1)) break;
      }
      if (!rows.length) return toast.info('Nothing to export for the current filters');
      const head = includeCustomer ? HEAD : HEAD.filter((h) => h !== 'Customer');
      const body = rows.map((r) => {
        const cells = [
          r.requestNumber, dateFmt(r.createdAt), r.customerSnapshot?.name || '', (r.items || []).map((i) => i.categoryName).join('; '),
          r.pickup?.areaName || '', dateFmt(r.schedule?.date || r.pickup?.preferredDate), r.status, r.paymentStatus, r.totalActualWeight ?? '', r.finalFee ?? r.estimatedFee ?? '',
        ];
        return includeCustomer ? cells : cells.filter((_, i) => HEAD[i] !== 'Customer');
      });
      downloadCsv(filename, [head, ...body]);
      toast.success(`Exported ${rows.length} request${rows.length === 1 ? '' : 's'}`);
    } catch (e) {
      toast.error(e.message || 'Export failed');
    } finally {
      setBusy(false);
    }
  }
  return (
    <button onClick={run} disabled={busy} className="btn btn-outline btn-sm rounded-full">
      {busy ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />} Export CSV
    </button>
  );
}
