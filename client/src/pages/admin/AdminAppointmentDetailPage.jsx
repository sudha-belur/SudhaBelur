import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Phone } from 'lucide-react';
import { Button } from '../../components/ui/Button.jsx';
import { adminApi } from '../../services/api.js';
import { cn, formatDateTime } from '../../lib/utils.js';

const BADGE_CLASS = {
  pending: 'bg-muted text-foreground border-border',
  approved: 'bg-primary text-primary-foreground border-primary',
  rejected: 'bg-destructive/10 text-destructive border-destructive',
};

export function AdminAppointmentDetailPage() {
  const { id } = useParams();
  const [appointment, setAppointment] = useState(null);
  const [note, setNote] = useState('');
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    document.title = 'Appointment Details | SudhaBelur Admin';
    let cancelled = false;
    async function load() {
      try {
        setLoading(true);
        const res = await adminApi.getAppointment(id);
        if (!cancelled) setAppointment(res.appointment);
      } catch (err) {
        if (!cancelled) setError(err.message || 'Unable to load appointment details.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [id]);

  const handleDecision = async (newStatus) => {
    if (updating || !appointment) return;
    setError('');
    setNotice('');
    try {
      setUpdating(true);
      const res = await adminApi.updateAppointmentStatus(appointment.id, {
        status: newStatus,
        note: note.trim() || null,
      });
      setAppointment(res.appointment);
      setNote('');
      setNotice(`Appointment marked as ${newStatus}. Status history updated.`);
    } catch (err) {
      setError(err.message || 'Failed to update status.');
    } finally {
      setUpdating(false);
    }
  };

  if (loading) {
    return <p className="py-10 text-sm text-muted-foreground">Loading request details…</p>;
  }

  if (error && !appointment) {
    return (
      <div className="space-y-4">
        <div className="p-4 border border-destructive bg-destructive/5 text-sm text-destructive">
          {error}
        </div>
        <Link to="/admin/appointments" className="text-xs uppercase tracking-wider underline">
          Back to Appointments
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-8 max-w-4xl">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border pb-6">
        <div className="space-y-2">
          <Link
            to="/admin/appointments"
            className="inline-flex items-center gap-1.5 text-xs uppercase tracking-wider text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="size-3.5" aria-hidden="true" />
            <span>Back to Appointments</span>
          </Link>
          <h1 className="font-serif text-4xl font-light text-foreground">
            Request {appointment.reference_code}
          </h1>
          <p className="text-xs text-muted-foreground">
            Submitted on {formatDateTime(appointment.created_at)}
          </p>
        </div>

        <span
          className={cn(
            'inline-block px-3.5 py-1.5 text-xs uppercase tracking-wider border font-medium',
            BADGE_CLASS[appointment.status] || BADGE_CLASS.pending
          )}
        >
          {appointment.status}
        </span>
      </div>

      {error && (
        <div role="alert" className="p-4 border border-destructive bg-destructive/5 text-sm text-destructive">
          {error}
        </div>
      )}

      {notice && (
        <div role="status" className="p-4 border border-border bg-muted/40 text-sm text-foreground">
          {notice}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Customer Details */}
        <section className="p-6 bg-card border border-border space-y-4">
          <h2 className="font-serif text-2xl font-light text-foreground border-b border-border pb-3">
            Customer Details
          </h2>
          <dl className="space-y-4 text-sm">
            <div>
              <dt className="text-xs uppercase tracking-wider text-muted-foreground">Name</dt>
              <dd className="text-foreground font-medium mt-0.5">{appointment.customer_name}</dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wider text-muted-foreground">Phone</dt>
              <dd className="mt-0.5">
                <a
                  href={`tel:${appointment.phone}`}
                  className="inline-flex items-center gap-1.5 text-accent font-medium hover:underline"
                >
                  <Phone className="size-3.5" aria-hidden="true" />
                  <span>{appointment.phone}</span>
                </a>
              </dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wider text-muted-foreground">Address</dt>
              <dd className="text-foreground mt-0.5 whitespace-pre-line">{appointment.address}</dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wider text-muted-foreground">Pincode</dt>
              <dd className="font-mono text-foreground mt-0.5">{appointment.pincode}</dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wider text-muted-foreground">Service Type</dt>
              <dd className="text-foreground mt-0.5">{appointment.service_type}</dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wider text-muted-foreground">Related Garment</dt>
              <dd className="text-foreground mt-0.5">
                {appointment.product_name ? (
                  appointment.product_slug ? (
                    <Link
                      to={`/shop/${appointment.product_slug}`}
                      className="underline underline-offset-4 hover:text-accent"
                    >
                      {appointment.product_name}
                    </Link>
                  ) : (
                    appointment.product_name
                  )
                ) : (
                  'General tailoring consultation (or archived product)'
                )}
              </dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wider text-muted-foreground">
                Additional Message
              </dt>
              <dd className="text-muted-foreground mt-0.5 whitespace-pre-line">
                {appointment.additional_message || 'None provided'}
              </dd>
            </div>
          </dl>
        </section>

        {/* Review Action & Status History */}
        <div className="space-y-8">
          <section className="p-6 bg-card border border-border space-y-4">
            <h2 className="font-serif text-2xl font-light text-foreground border-b border-border pb-3">
              Review Decision
            </h2>
            <div className="space-y-1.5">
              <label htmlFor="admin-note" className="block text-xs uppercase tracking-wider text-muted-foreground">
                Internal Note (Never shown to customer)
              </label>
              <textarea
                id="admin-note"
                rows={3}
                maxLength={500}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Optional internal remarks (e.g., called customer on…)"
                className="w-full p-3 bg-background border border-input text-sm text-foreground"
              />
            </div>

            <div className="flex flex-wrap gap-3 pt-1">
              <Button
                type="button"
                disabled={updating || appointment.status === 'approved'}
                onClick={() => handleDecision('approved')}
              >
                {updating ? 'Updating…' : 'Approve Request'}
              </Button>
              <Button
                type="button"
                variant="destructive"
                disabled={updating || appointment.status === 'rejected'}
                onClick={() => handleDecision('rejected')}
              >
                {updating ? 'Updating…' : 'Reject Request'}
              </Button>
            </div>
          </section>

          <section className="p-6 bg-muted/30 border border-border space-y-4">
            <h2 className="font-serif text-2xl font-light text-foreground border-b border-border pb-3">
              Status History
            </h2>
            <ol className="space-y-4 text-sm">
              {(appointment.history || []).map((entry) => (
                <li key={entry.id} className="border-l-2 border-accent pl-3.5 space-y-1">
                  <p className="font-medium text-foreground uppercase text-xs tracking-wider">
                    {entry.old_status ? `${entry.old_status} → ${entry.new_status}` : `Created (${entry.new_status})`}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {formatDateTime(entry.created_at)}
                    {entry.changed_by_username ? ` · by ${entry.changed_by_username}` : ''}
                  </p>
                  {entry.note && (
                    <p className="text-xs text-foreground bg-card border border-border p-2 mt-1">
                      {entry.note}
                    </p>
                  )}
                </li>
              ))}
            </ol>
          </section>
        </div>
      </div>
    </div>
  );
}
