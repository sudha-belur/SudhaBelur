import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { MapPin, Phone, Mail, Clock } from 'lucide-react';
import { PageShell } from '../components/layout/PageShell.jsx';
import { publicApi } from '../services/api.js';

export function ContactPage() {
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    publicApi
      .getSiteSettings()
      .then((res) => {
        if (!cancelled) setSettings(res.settings);
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <PageShell title="Contact Us">
      <div className="max-w-5xl mx-auto">
        <div className="mb-12 text-center">
          <h1 className="font-serif text-4xl md:text-6xl font-light text-foreground mb-4">
            Contact Us
          </h1>
          <p className="text-muted-foreground max-w-2xl mx-auto leading-relaxed">
            SudhaBelur serves customers in Belur, Hassan District, Karnataka. Reach out directly
            or submit an appointment request online.
          </p>
        </div>

        {loading ? (
          <p className="py-12 text-center text-sm text-muted-foreground">
            Loading business contact information…
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="p-8 bg-muted/30 border border-border space-y-6">
              <h2 className="font-serif text-2xl md:text-3xl font-light text-foreground">
                {settings?.business_name || 'SudhaBelur'}
              </h2>

              <dl className="space-y-5 text-sm">
                <div className="flex items-start gap-3">
                  <MapPin className="size-4 text-accent mt-1 shrink-0" aria-hidden="true" />
                  <div>
                    <dt className="text-xs uppercase tracking-wider text-muted-foreground mb-1">
                      Atelier Location
                    </dt>
                    <dd className="text-foreground leading-relaxed">
                      {settings?.address ||
                        'Belur, Hassan District, Karnataka, India (Full street address pending owner confirmation)'}
                    </dd>
                    {settings?.map_url && (
                      <a
                        href={settings.map_url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-block mt-1.5 text-xs uppercase tracking-wider text-accent hover:underline"
                      >
                        Open Map Directions
                      </a>
                    )}
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Phone className="size-4 text-accent mt-1 shrink-0" aria-hidden="true" />
                  <div>
                    <dt className="text-xs uppercase tracking-wider text-muted-foreground mb-1">
                      Phone
                    </dt>
                    <dd className="text-foreground">
                      {settings?.contact_phone || 'Owner contact number pending confirmation'}
                    </dd>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Mail className="size-4 text-accent mt-1 shrink-0" aria-hidden="true" />
                  <div>
                    <dt className="text-xs uppercase tracking-wider text-muted-foreground mb-1">
                      Email
                    </dt>
                    <dd className="text-foreground">
                      {settings?.contact_email || 'Owner email pending confirmation'}
                    </dd>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Clock className="size-4 text-accent mt-1 shrink-0" aria-hidden="true" />
                  <div>
                    <dt className="text-xs uppercase tracking-wider text-muted-foreground mb-1">
                      Consultation &amp; Hours
                    </dt>
                    <dd className="text-muted-foreground leading-relaxed">
                      {settings?.opening_hours_text ||
                        'Visit and tailoring hours are confirmed manually after reviewing your request.'}
                    </dd>
                  </div>
                </div>
              </dl>
            </div>

            <div className="p-8 bg-card border border-border flex flex-col justify-between space-y-6">
              <div className="space-y-4">
                <h2 className="font-serif text-2xl md:text-3xl font-light text-foreground">
                  Request a Tailoring Consultation
                </h2>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  You do not need an account to request an appointment. Share your name, phone
                  number, address, pincode, and service preference, and our team will contact you
                  manually once your request is reviewed.
                </p>
              </div>

              <div className="space-y-3">
                <Link
                  to="/appointments/request"
                  className="block w-full text-center bg-primary text-primary-foreground hover:bg-primary/90 py-4 px-6 text-xs md:text-sm uppercase tracking-wider transition-colors"
                >
                  Submit Appointment Request
                </Link>
                <Link
                  to="/appointments/status"
                  className="block w-full text-center border border-border bg-transparent text-foreground hover:bg-accent hover:text-accent-foreground hover:border-accent py-4 px-6 text-xs md:text-sm uppercase tracking-wider transition-colors"
                >
                  Check Existing Request Status
                </Link>
              </div>
            </div>
          </div>
        )}
      </div>
    </PageShell>
  );
}
