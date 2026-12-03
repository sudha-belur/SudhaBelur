import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Check, Copy, AlertCircle } from 'lucide-react';
import { PageShell } from '../components/layout/PageShell.jsx';
import { Button } from '../components/ui/Button.jsx';
import { ApiError, publicApi } from '../services/api.js';
import { cn, formatInrPrice } from '../lib/utils.js';

const SERVICE_OPTIONS = [
  'Tailoring service',
  'Bridal & occasion tailoring',
  'Embroidery & handwork',
  'Custom alterations',
];

const INITIAL_FORM = {
  customer_name: '',
  phone: '',
  address: '',
  pincode: '',
  service_type: 'Tailoring service',
  additional_message: '',
};

export function AppointmentRequestPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const productSlug = searchParams.get('product') || '';

  const [relatedProduct, setRelatedProduct] = useState(null);
  const [productNotice, setProductNotice] = useState('');
  const [form, setForm] = useState(INITIAL_FORM);
  const [touched, setTouched] = useState({});
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [confirmation, setConfirmation] = useState(null);
  const [copied, setCopied] = useState(false);

  const formRef = useRef(null);

  useEffect(() => {
    if (!productSlug) {
      setRelatedProduct(null);
      setProductNotice('');
      return;
    }
    let cancelled = false;
    publicApi
      .getProductBySlug(productSlug)
      .then((res) => {
        if (cancelled) return;
        const p = res.product;
        if (p.availability === 'unavailable') {
          setRelatedProduct(null);
          setProductNotice(
            `"${p.name}" is currently unavailable for product-based booking. You can still submit a general tailoring consultation below.`
          );
        } else {
          setRelatedProduct(p);
          setProductNotice('');
        }
      })
      .catch(() => {
        if (!cancelled) {
          setRelatedProduct(null);
          setProductNotice('The selected garment could not be loaded. Submitting as a general tailoring request.');
        }
      });
    return () => {
      cancelled = true;
    };
  }, [productSlug]);

  const validateField = (name, value) => {
    const v = String(value || '').trim();
    if (name === 'customer_name') {
      if (v.length < 2) return 'Enter your full name (at least 2 characters).';
      return '';
    }
    if (name === 'phone') {
      const cleaned = v.replace(/\s+/g, '');
      if (!/^(?:\+?91[\s-]?)?[6-9]\d{9}$/.test(cleaned)) {
        return 'Enter a valid 10-digit Indian mobile number.';
      }
      return '';
    }
    if (name === 'address') {
      if (v.length < 5) return 'Enter your complete street or locality address.';
      return '';
    }
    if (name === 'pincode') {
      if (!/^[1-9]\d{5}$/.test(v)) return 'Enter a valid 6-digit Indian pincode.';
      return '';
    }
    if (name === 'service_type') {
      if (!SERVICE_OPTIONS.includes(v)) return 'Select a tailoring service.';
      return '';
    }
    return '';
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (fieldErrors[name]) {
      const msg = validateField(name, value);
      setFieldErrors((prev) => ({ ...prev, [name]: msg }));
    }
  };

  const handleBlur = (e) => {
    const { name, value } = e.target;
    setTouched((prev) => ({ ...prev, [name]: true }));
    const msg = validateField(name, value);
    setFieldErrors((prev) => ({ ...prev, [name]: msg }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setFormError('');

    const nextTouched = {
      customer_name: true,
      phone: true,
      address: true,
      pincode: true,
      service_type: true,
    };
    setTouched(nextTouched);

    const errors = {};
    for (const key of Object.keys(nextTouched)) {
      const msg = validateField(key, form[key]);
      if (msg) errors[key] = msg;
    }
    setFieldErrors(errors);

    const firstInvalidKey = Object.keys(errors)[0];
    if (firstInvalidKey) {
      const el = formRef.current?.querySelector(`[name="${firstInvalidKey}"]`);
      el?.focus();
      return;
    }

    try {
      setSubmitting(true);
      const res = await publicApi.createAppointment({
        customer_name: form.customer_name.trim(),
        phone: form.phone.trim(),
        address: form.address.trim(),
        pincode: form.pincode.trim(),
        service_type: form.service_type,
        additional_message: form.additional_message.trim() || null,
        product_id: relatedProduct ? relatedProduct.id : null,
      });
      setConfirmation(res);
      setForm(INITIAL_FORM);
      setTouched({});
      setFieldErrors({});
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      if (err instanceof ApiError && err.fields) {
        setFieldErrors((prev) => ({ ...prev, ...err.fields }));
      }
      setFormError(err.message || 'Could not submit your request. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyCredential = async () => {
    if (!confirmation?.tracking_credential) return;
    try {
      await navigator.clipboard.writeText(confirmation.tracking_credential);
      setCopied(true);
      setTimeout(() => setCopied(false), 3000);
    } catch {
      // Fallback: user can copy manually
    }
  };

  if (confirmation) {
    return (
      <PageShell title="Request Submitted">
        <div className="max-w-2xl mx-auto">
          <div className="p-8 md:p-10 bg-card border border-border space-y-6">
            <div className="space-y-2 border-b border-border pb-6">
              <p className="text-xs uppercase tracking-[0.2em] text-accent font-medium">
                Request Recorded · Pending Review
              </p>
              <h1 className="font-serif text-3xl md:text-5xl font-light text-foreground">
                Thank you. Your appointment request has been received.
              </h1>
              <p className="text-sm text-muted-foreground leading-relaxed pt-1">
                This submission is a request and not a confirmed appointment. SudhaBelur will
                review your details and reach out manually via phone if approved.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-4 bg-muted/30 border border-border">
                <p className="text-xs uppercase tracking-wider text-muted-foreground mb-1">
                  Reference Code
                </p>
                <p className="font-mono text-lg text-foreground">{confirmation.reference_code}</p>
              </div>
              <div className="p-4 bg-muted/30 border border-border">
                <p className="text-xs uppercase tracking-wider text-muted-foreground mb-1">
                  Initial Status
                </p>
                <p className="text-lg font-serif font-light text-foreground capitalize">
                  {confirmation.status}
                </p>
              </div>
            </div>

            <div className="p-6 bg-muted/40 border border-accent/60 space-y-3">
              <div className="flex items-center justify-between gap-4">
                <p className="text-xs uppercase tracking-wider text-foreground font-medium">
                  Private Tracking Credential (Save Now)
                </p>
                <Button type="button" variant="outline" size="sm" onClick={handleCopyCredential}>
                  {copied ? (
                    <>
                      <Check className="size-3.5" aria-hidden="true" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="size-3.5" aria-hidden="true" />
                      <span>Copy</span>
                    </>
                  )}
                </Button>
              </div>
              <p className="font-mono text-base md:text-lg break-all text-foreground select-all bg-background p-3 border border-border">
                {confirmation.tracking_credential}
              </p>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Important: This credential is displayed only once and cannot be retrieved by phone
                number online. Keep it safe so you can check your request status anytime.
              </p>
            </div>

            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                to="/appointments/status"
                className="bg-primary text-primary-foreground hover:bg-primary/90 px-6 py-3.5 text-xs uppercase tracking-wider transition-colors"
              >
                Go to Status Lookup
              </Link>
              <Link
                to="/shop"
                className="border border-border bg-transparent text-foreground hover:bg-accent hover:text-accent-foreground px-6 py-3.5 text-xs uppercase tracking-wider transition-colors"
              >
                Return to Shop
              </Link>
            </div>
          </div>
        </div>
      </PageShell>
    );
  }

  return (
    <PageShell title="Request Appointment">
      <div className="max-w-2xl mx-auto">
        <div className="mb-10 text-center">
          <h1 className="font-serif text-4xl md:text-6xl font-light text-foreground mb-4">
            Request an Appointment
          </h1>
          <p className="text-muted-foreground leading-relaxed">
            No account required. Share your details below and SudhaBelur will review your
            tailoring request manually.
          </p>
        </div>

        {productNotice && (
          <div
            role="status"
            className="mb-6 p-4 border border-destructive/40 bg-destructive/5 text-sm text-destructive flex items-start gap-2.5"
          >
            <AlertCircle className="size-4 shrink-0 mt-0.5" aria-hidden="true" />
            <p>{productNotice}</p>
          </div>
        )}

        {relatedProduct && (
          <div className="mb-8 p-5 bg-muted/30 border border-border flex items-center justify-between gap-4">
            <div className="flex items-center gap-4 min-w-0">
              {relatedProduct.images?.[0] && (
                <img
                  src={relatedProduct.images[0].image_url}
                  alt={relatedProduct.name}
                  className="w-16 h-20 object-cover bg-muted border border-border shrink-0"
                />
              )}
              <div className="min-w-0">
                <p className="text-xs uppercase tracking-wider text-muted-foreground">
                  Selected Garment · {relatedProduct.category_label}
                </p>
                <p className="font-serif text-xl font-light text-foreground truncate">
                  {relatedProduct.name}
                </p>
                {formatInrPrice(relatedProduct.price) && (
                  <p className="text-xs text-muted-foreground">
                    {formatInrPrice(relatedProduct.price)}
                  </p>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setRelatedProduct(null);
                setSearchParams({});
              }}
              className="text-xs uppercase tracking-wider text-muted-foreground hover:text-destructive underline underline-offset-4 shrink-0 cursor-pointer"
            >
              Remove
            </button>
          </div>
        )}

        <form
          ref={formRef}
          onSubmit={handleSubmit}
          noValidate
          className="p-6 md:p-10 bg-card border border-border space-y-6"
        >
          {formError && (
            <div
              role="alert"
              className="p-4 border border-destructive bg-destructive/5 text-sm text-destructive"
            >
              {formError}
            </div>
          )}

          {/* Full Name */}
          <div className="space-y-1.5">
            <label htmlFor="customer_name" className="block text-sm font-medium text-foreground">
              Full Name <span className="text-destructive" aria-hidden="true">*</span>
            </label>
            <input
              id="customer_name"
              name="customer_name"
              type="text"
              required
              autoComplete="name"
              enterKeyHint="next"
              maxLength={120}
              value={form.customer_name}
              onChange={handleChange}
              onBlur={handleBlur}
              aria-invalid={Boolean(touched.customer_name && fieldErrors.customer_name)}
              aria-describedby={
                touched.customer_name && fieldErrors.customer_name ? 'err-customer_name' : undefined
              }
              className={cn(
                'atelier-input w-full min-h-12 px-3.5 bg-background border border-input text-base text-foreground',
                touched.customer_name && fieldErrors.customer_name && 'border-destructive'
              )}
            />
            {touched.customer_name && fieldErrors.customer_name && (
              <p id="err-customer_name" className="text-xs text-destructive">
                Error: {fieldErrors.customer_name}
              </p>
            )}
          </div>

          {/* Phone */}
          <div className="space-y-1.5">
            <label htmlFor="phone" className="block text-sm font-medium text-foreground">
              Mobile Phone Number <span className="text-destructive" aria-hidden="true">*</span>
            </label>
            <p id="hint-phone" className="text-xs text-muted-foreground">
              10-digit Indian mobile number so SudhaBelur can contact you manually.
            </p>
            <input
              id="phone"
              name="phone"
              type="tel"
              inputMode="tel"
              required
              autoComplete="tel"
              enterKeyHint="next"
              maxLength={20}
              value={form.phone}
              onChange={handleChange}
              onBlur={handleBlur}
              aria-invalid={Boolean(touched.phone && fieldErrors.phone)}
              aria-describedby={
                touched.phone && fieldErrors.phone ? 'hint-phone err-phone' : 'hint-phone'
              }
              className={cn(
                'atelier-input w-full min-h-12 px-3.5 bg-background border border-input text-base text-foreground',
                touched.phone && fieldErrors.phone && 'border-destructive'
              )}
            />
            {touched.phone && fieldErrors.phone && (
              <p id="err-phone" className="text-xs text-destructive">
                Error: {fieldErrors.phone}
              </p>
            )}
          </div>

          {/* Address */}
          <div className="space-y-1.5">
            <label htmlFor="address" className="block text-sm font-medium text-foreground">
              Address <span className="text-destructive" aria-hidden="true">*</span>
            </label>
            <textarea
              id="address"
              name="address"
              required
              rows={3}
              autoComplete="street-address"
              maxLength={500}
              value={form.address}
              onChange={handleChange}
              onBlur={handleBlur}
              aria-invalid={Boolean(touched.address && fieldErrors.address)}
              aria-describedby={touched.address && fieldErrors.address ? 'err-address' : undefined}
              className={cn(
                'atelier-input w-full p-3.5 bg-background border border-input text-base text-foreground',
                touched.address && fieldErrors.address && 'border-destructive'
              )}
            />
            {touched.address && fieldErrors.address && (
              <p id="err-address" className="text-xs text-destructive">
                Error: {fieldErrors.address}
              </p>
            )}
          </div>

          {/* Pincode & Service Type */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div className="space-y-1.5">
              <label htmlFor="pincode" className="block text-sm font-medium text-foreground">
                Pincode <span className="text-destructive" aria-hidden="true">*</span>
              </label>
              <p id="hint-pincode" className="text-xs text-muted-foreground">
                6-digit postal code (e.g. 573115).
              </p>
              <input
                id="pincode"
                name="pincode"
                type="text"
                inputMode="numeric"
                pattern="[1-9][0-9]{5}"
                maxLength={6}
                required
                autoComplete="postal-code"
                enterKeyHint="next"
                value={form.pincode}
                onChange={handleChange}
                onBlur={handleBlur}
                aria-invalid={Boolean(touched.pincode && fieldErrors.pincode)}
                aria-describedby={
                  touched.pincode && fieldErrors.pincode ? 'hint-pincode err-pincode' : 'hint-pincode'
                }
                className={cn(
                  'atelier-input w-full min-h-12 px-3.5 bg-background border border-input text-base text-foreground',
                  touched.pincode && fieldErrors.pincode && 'border-destructive'
                )}
              />
              {touched.pincode && fieldErrors.pincode && (
                <p id="err-pincode" className="text-xs text-destructive">
                  Error: {fieldErrors.pincode}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <label htmlFor="service_type" className="block text-sm font-medium text-foreground">
                Service Type <span className="text-destructive" aria-hidden="true">*</span>
              </label>
              <p id="hint-service" className="text-xs text-muted-foreground">
                Select the tailoring assistance you need.
              </p>
              <select
                id="service_type"
                name="service_type"
                required
                value={form.service_type}
                onChange={handleChange}
                onBlur={handleBlur}
                aria-describedby="hint-service"
                className="w-full min-h-12 px-3.5 bg-background border border-input text-base text-foreground"
              >
                {SERVICE_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Optional Additional Message */}
          <div className="space-y-1.5">
            <label htmlFor="additional_message" className="block text-sm font-medium text-foreground">
              Additional Message <span className="text-xs text-muted-foreground">(Optional)</span>
            </label>
            <p id="hint-msg" className="text-xs text-muted-foreground">
              Share garment preferences, fabric notes, or questions for the tailor.
            </p>
            <textarea
              id="additional_message"
              name="additional_message"
              rows={3}
              maxLength={1000}
              value={form.additional_message}
              onChange={handleChange}
              aria-describedby="hint-msg"
              className="w-full p-3.5 bg-background border border-input text-base text-foreground"
            />
          </div>

          <div className="p-4 bg-muted/30 border border-border text-xs text-muted-foreground leading-relaxed">
            Note: Submitting this form records an appointment request for manual review. No
            appointment date or time slot is scheduled or guaranteed online.
          </div>

          <Button type="submit" size="lg" disabled={submitting} className="w-full py-5">
            {submitting ? 'Submitting Request…' : 'Submit Appointment Request'}
          </Button>
        </form>
      </div>
    </PageShell>
  );
}
