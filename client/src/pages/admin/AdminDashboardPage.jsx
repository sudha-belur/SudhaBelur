import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, ArrowRight } from 'lucide-react';
import { adminApi } from '../../services/api.js';
import { formatDateTime } from '../../lib/utils.js';

export function AdminDashboardPage() {
  const [summary, setSummary] = useState(null);
  const [pendingList, setPendingList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    document.title = 'Dashboard | SudhaBelur Admin';
    let cancelled = false;
    async function load() {
      try {
        setLoading(true);
        const [dashRes, apptRes] = await Promise.all([
          adminApi.getDashboard(),
          adminApi.listAppointments({ status: 'pending', limit: 5 }),
        ]);
        if (cancelled) return;
        setSummary(dashRes.summary);
        setPendingList(apptRes.items || []);
      } catch (err) {
        if (!cancelled) setError(err.message || 'Unable to load dashboard.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  if (loading) {
    return <p className="text-sm text-muted-foreground py-8">Loading dashboard…</p>;
  }

  if (error) {
    return (
      <div className="p-6 border border-destructive bg-destructive/5 text-sm text-destructive">
        {error}
      </div>
    );
  }

  return (
    <div className="space-y-10">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-border pb-6">
        <div>
          <h1 className="font-serif text-4xl font-light text-foreground">Atelier Dashboard</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Overview of SudhaBelur appointment requests and catalogue items.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link
            to="/admin/products/new"
            className="inline-flex items-center gap-2 bg-primary text-primary-foreground hover:bg-primary/90 px-5 py-3 text-xs uppercase tracking-wider transition-colors"
          >
            <Plus className="size-4" aria-hidden="true" />
            <span>Add Product</span>
          </Link>
          <Link
            to="/admin/appointments?status=pending"
            className="inline-flex items-center gap-2 border border-border bg-transparent text-foreground hover:bg-accent hover:text-accent-foreground px-5 py-3 text-xs uppercase tracking-wider transition-colors"
          >
            <span>Review Pending</span>
          </Link>
        </div>
      </div>

      {/* Counts Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="p-6 bg-muted/30 border border-border space-y-2">
          <p className="text-xs uppercase tracking-wider text-muted-foreground">
            Pending Requests
          </p>
          <p className="font-serif text-4xl md:text-5xl font-light text-accent">
            {summary?.pending ?? 0}
          </p>
        </div>
        <div className="p-6 bg-muted/30 border border-border space-y-2">
          <p className="text-xs uppercase tracking-wider text-muted-foreground">
            Approved Requests
          </p>
          <p className="font-serif text-4xl md:text-5xl font-light text-foreground">
            {summary?.approved ?? 0}
          </p>
        </div>
        <div className="p-6 bg-muted/30 border border-border space-y-2">
          <p className="text-xs uppercase tracking-wider text-muted-foreground">
            Rejected Requests
          </p>
          <p className="font-serif text-4xl md:text-5xl font-light text-foreground">
            {summary?.rejected ?? 0}
          </p>
        </div>
        <div className="p-6 bg-muted/30 border border-border space-y-2">
          <p className="text-xs uppercase tracking-wider text-muted-foreground">
            Published / Total Products
          </p>
          <p className="font-serif text-4xl md:text-5xl font-light text-foreground">
            {summary?.publishedProducts ?? 0} / {summary?.totalProducts ?? 0}
          </p>
        </div>
      </div>

      {/* Pending Requests Preview */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-serif text-2xl md:text-3xl font-light text-foreground">
            Recent Pending Appointment Requests
          </h2>
          <Link
            to="/admin/appointments"
            className="text-xs uppercase tracking-wider text-foreground hover:text-accent inline-flex items-center gap-1.5"
          >
            <span>All Appointments</span>
            <ArrowRight className="size-3.5" aria-hidden="true" />
          </Link>
        </div>

        {pendingList.length === 0 ? (
          <div className="p-8 bg-card border border-border text-sm text-muted-foreground">
            There are no pending appointment requests awaiting review.
          </div>
        ) : (
          <div className="overflow-x-auto bg-card border border-border">
            <table className="w-full text-left text-sm">
              <caption className="visually-hidden">Recent pending appointment requests</caption>
              <thead className="border-b border-border bg-muted/30 text-xs uppercase tracking-wider text-muted-foreground">
                <tr>
                  <th scope="col" className="py-3.5 px-4 font-medium">Reference</th>
                  <th scope="col" className="py-3.5 px-4 font-medium">Customer</th>
                  <th scope="col" className="py-3.5 px-4 font-medium">Phone</th>
                  <th scope="col" className="py-3.5 px-4 font-medium">Service</th>
                  <th scope="col" className="py-3.5 px-4 font-medium">Submitted</th>
                  <th scope="col" className="py-3.5 px-4 font-medium text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {pendingList.map((appt) => (
                  <tr key={appt.id} className="hover:bg-muted/20">
                    <td className="py-3.5 px-4 font-mono text-xs">{appt.reference_code}</td>
                    <td className="py-3.5 px-4 font-medium">{appt.customer_name}</td>
                    <td className="py-3.5 px-4">{appt.phone}</td>
                    <td className="py-3.5 px-4 text-muted-foreground">{appt.service_type}</td>
                    <td className="py-3.5 px-4 text-muted-foreground">
                      {formatDateTime(appt.created_at)}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <Link
                        to={`/admin/appointments/${appt.id}`}
                        className="text-xs uppercase tracking-wider text-accent hover:underline"
                      >
                        Review
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
