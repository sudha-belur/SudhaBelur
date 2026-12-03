import { useState } from 'react';
import { Link } from 'react-router-dom';
import { PageShell } from '../components/layout/PageShell.jsx';
import { Button } from '../components/ui/Button.jsx';
import { publicApi } from '../services/api.js';
import { cn, formatDateTime } from '../lib/utils.js';

const STATUS_BADGE = {
  pending: 'bg-muted text-foreground border-border',
  approved: 'bg-primary text-primary-foreground border-primary',
  rejected: 'bg-destructive/10 text-destructive border-destructive',
};

export function AppointmentStatusPage() {
  const [credential, setCredential] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (loading) return;
    const trimmed = credential.trim();
    if (trimmed.length < 8) {
      setError('Enter the complete private tracking credential issued after submission.');
      setResult(null);
      return;
    }

    try {
      setLoading(true);
      setError('');
      const res = await publicApi.lookupAppointmentStatus(trimmed);
      setResult(res);
    } catch (err) {
      setResult(null);
      setError(
        err.message ||
          'No matching appointment request was found. Please verify your credential or contact SudhaBelur.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <PageShell title="Track Request Status">
      <div className="max-w-xl mx-auto space-y-8">
        <div className="text-center">
          <h1 className="font-serif text-4xl md:text-6xl font-light text-foreground mb-4">
            Check Request Status
          </h1>
          <p className="text-muted-foreground leading-relaxed">
            Enter the private tracking credential provided when you submitted your appointment
            request. For your privacy, personal contact details are never shown here.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="p-6 md:p-8 bg-card border border-border space-y-5">
          <div className="space-y-1.5">
            <label htmlFor="tracking_credential" className="block text-sm font-medium text-foreground">
              Private Tracking Credential <span className="text-destructive" aria-hidden="true">*</span>
            </label>
            <p id="hint-credential" className="text-xs text-muted-foreground">
              Example format: SBK-…
            </p>
            <input
              id="tracking_credential"
              name="tracking_credential"
              type="text"
              required
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              value={credential}
              onChange={(e) => setCredential(e.target.value)}
              aria-describedby="hint-credential"
              className="w-full min-h-12 px-3.5 bg-background border border-input font-mono text-sm text-foreground"
            />
          </div>

          <Button type="submit" size="lg" disabled={loading} className="w-full py-4">
            {loading ? 'Checking Status…' : 'Check Status'}
          </Button>
        </form>

        {error && (
          <div
            role="alert"
            className="p-5 border border-destructive/50 bg-destructive/5 text-sm text-destructive"
          >
            {error}
          </div>
        )}

        {result && (
          <section
            aria-live="polite"
            className="p-6 md:p-8 bg-muted/30 border border-border space-y-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-4">
              <div>
                <p className="text-xs uppercase tracking-wider text-muted-foreground">
                  Reference Code
                </p>
                <p className="font-mono text-xl text-foreground">{result.reference_code}</p>
              </div>
              <span
                className={cn(
                  'inline-block px-3.5 py-1.5 text-xs uppercase tracking-wider border font-medium',
                  STATUS_BADGE[result.status] || STATUS_BADGE.pending
                )}
              >
                {result.status}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-xs uppercase tracking-wider text-muted-foreground mb-1">
                  Submitted
                </p>
                <p className="text-foreground">{formatDateTime(result.created_at)}</p>
              </div>
              <div>
                <p className="text-xs uppercase tracking-wider text-muted-foreground mb-1">
                  Last Updated
                </p>
                <p className="text-foreground">{formatDateTime(result.updated_at)}</p>
              </div>
            </div>

            <div className="p-4 bg-card border border-border space-y-1.5">
              <p className="text-xs uppercase tracking-wider text-muted-foreground">Next Step</p>
              <p className="text-sm text-foreground leading-relaxed">{result.next_step}</p>
            </div>
          </section>
        )}

        <p className="text-center text-xs text-muted-foreground">
          Lost your tracking credential?{' '}
          <Link to="/contact" className="text-accent underline underline-offset-4">
            Contact SudhaBelur directly
          </Link>
          .
        </p>
      </div>
    </PageShell>
  );
}
