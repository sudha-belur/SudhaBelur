import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { adminApi } from '../../services/api.js';
import { cn, formatDateTime } from '../../lib/utils.js';

const STATUS_TABS = [
  { value: '', label: 'All' },
  { value: 'pending', label: 'Pending' },
  { value: 'approved', label: 'Approved' },
  { value: 'rejected', label: 'Rejected' },
];

const BADGE_CLASS = {
  pending: 'bg-muted text-foreground border-border',
  approved: 'bg-primary text-primary-foreground border-primary',
  rejected: 'bg-destructive/10 text-destructive border-destructive',
};

export function AdminAppointmentsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const statusFilter = searchParams.get('status') || '';
  const page = Math.max(1, Number.parseInt(searchParams.get('page') || '1', 10) || 1);

  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, total_pages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    document.title = 'Appointments | SudhaBelur Admin';
    let cancelled = false;
    async function load() {
      try {
        setLoading(true);
        setError('');
        const res = await adminApi.listAppointments({
          status: statusFilter || undefined,
          page,
          limit: 20,
        });
        if (cancelled) return;
        setItems(res.items || []);
        setPagination(res.pagination || { total: 0, page: 1, total_pages: 1 });
      } catch (err) {
        if (!cancelled) setError(err.message || 'Unable to load appointments.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [statusFilter, page]);

  const setStatus = (val) => {
    const next = new URLSearchParams();
    if (val) next.set('status', val);
    setSearchParams(next);
  };

  return (
    <div className="space-y-8">
      <div className="border-b border-border pb-6">
        <h1 className="font-serif text-4xl font-light text-foreground">
          Appointment Requests
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Review submitted customer details, approve or reject requests, and follow up manually
          by phone.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {STATUS_TABS.map((tab) => {
          const active = statusFilter === tab.value;
          return (
            <button
              key={tab.label}
              type="button"
              onClick={() => setStatus(tab.value)}
              aria-pressed={active}
              className={cn(
                'px-4 py-2 text-xs uppercase tracking-wider border transition-colors cursor-pointer',
                active
                  ? 'bg-primary text-primary-foreground border-primary'
                  : 'bg-transparent text-foreground border-border hover:border-accent hover:text-accent'
              )}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {error && (
        <div role="alert" className="p-4 border border-destructive bg-destructive/5 text-sm text-destructive">
          {error}
        </div>
      )}

      {loading ? (
        <p className="py-10 text-sm text-muted-foreground">Loading appointment requests…</p>
      ) : items.length === 0 ? (
        <div className="p-8 bg-card border border-border text-sm text-muted-foreground">
          No appointment requests match the selected filter.
        </div>
      ) : (
        <div className="overflow-x-auto bg-card border border-border">
          <table className="w-full text-left text-sm">
            <caption className="visually-hidden">Appointment requests list</caption>
            <thead className="border-b border-border bg-muted/30 text-xs uppercase tracking-wider text-muted-foreground">
              <tr>
                <th scope="col" className="py-3.5 px-4 font-medium">Reference</th>
                <th scope="col" className="py-3.5 px-4 font-medium">Customer</th>
                <th scope="col" className="py-3.5 px-4 font-medium">Phone</th>
                <th scope="col" className="py-3.5 px-4 font-medium">Service</th>
                <th scope="col" className="py-3.5 px-4 font-medium">Product</th>
                <th scope="col" className="py-3.5 px-4 font-medium">Status</th>
                <th scope="col" className="py-3.5 px-4 font-medium">Submitted</th>
                <th scope="col" className="py-3.5 px-4 font-medium text-right">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {items.map((appt) => (
                <tr key={appt.id} className="hover:bg-muted/20">
                  <td className="py-3.5 px-4 font-mono text-xs">{appt.reference_code}</td>
                  <td className="py-3.5 px-4 font-medium">{appt.customer_name}</td>
                  <td className="py-3.5 px-4">
                    <a href={`tel:${appt.phone}`} className="hover:text-accent underline underline-offset-4">
                      {appt.phone}
                    </a>
                  </td>
                  <td className="py-3.5 px-4 text-muted-foreground">{appt.service_type}</td>
                  <td className="py-3.5 px-4 text-muted-foreground">
                    {appt.product_name || 'General consultation'}
                  </td>
                  <td className="py-3.5 px-4">
                    <span
                      className={cn(
                        'inline-block px-2.5 py-0.5 text-xs uppercase tracking-wider border',
                        BADGE_CLASS[appt.status] || BADGE_CLASS.pending
                      )}
                    >
                      {appt.status}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-muted-foreground">
                    {formatDateTime(appt.created_at)}
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    <Link
                      to={`/admin/appointments/${appt.id}`}
                      className="text-xs uppercase tracking-wider text-accent hover:underline"
                    >
                      View
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {pagination.total_pages > 1 && (
        <div className="flex items-center justify-between pt-4 text-sm">
          <button
            type="button"
            disabled={pagination.page <= 1}
            onClick={() => setSearchParams({ ...(statusFilter ? { status: statusFilter } : {}), page: String(pagination.page - 1) })}
            className="px-4 py-2 border border-border text-xs uppercase tracking-wider disabled:opacity-40 cursor-pointer"
          >
            Previous
          </button>
          <span className="text-muted-foreground">
            Page {pagination.page} of {pagination.total_pages}
          </span>
          <button
            type="button"
            disabled={pagination.page >= pagination.total_pages}
            onClick={() => setSearchParams({ ...(statusFilter ? { status: statusFilter } : {}), page: String(pagination.page + 1) })}
            className="px-4 py-2 border border-border text-xs uppercase tracking-wider disabled:opacity-40 cursor-pointer"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}
