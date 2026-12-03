import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { PageShell } from '../components/layout/PageShell.jsx';
import { Button } from '../components/ui/Button.jsx';

const FAQ_ITEMS = [
  {
    q: 'How do appointment requests work at SudhaBelur?',
    a: 'You can request an appointment directly from any Available product page or via the general Request Appointment form without creating an account. Every submission begins as Pending and is reviewed manually by the SudhaBelur administrator.',
  },
  {
    q: 'Is submitting the form a confirmed appointment?',
    a: 'No. Submitting the form creates an appointment request only—it does not guarantee a date, time, or slot. When your request is approved, SudhaBelur contacts you manually using the phone number you submitted to coordinate next steps.',
  },
  {
    q: 'Why is there no date or time picker in the booking form?',
    a: 'Because bespoke tailoring, hand embroidery, and bridal fittings depend on current atelier capacity and garment complexity, SudhaBelur does not promise automated appointment dates or delivery timelines online.',
  },
  {
    q: 'How do I check the status of my appointment request?',
    a: 'Immediately after submitting your request, the confirmation page displays a one-time private tracking credential. Save that credential and enter it on the Track Request Status page to see whether your request is Pending, Approved, or Rejected.',
  },
  {
    q: 'What happens if I lose my private tracking credential?',
    a: 'For your privacy, SudhaBelur does not allow looking up personal appointments by phone number or name online. If you misplace your credential, please contact the atelier directly via the Contact Us page.',
  },
  {
    q: 'Why do some garments not show a price?',
    a: 'Pricing for custom tailoring and intricate embroidery depends on fabric, measurements, and handwork requirements. Prices are displayed only when entered by the administrator; otherwise pricing is discussed manually during consultation.',
  },
  {
    q: 'Can I book an item marked Unavailable?',
    a: 'No. Items marked Unavailable in red are shown for reference only and cannot be booked through a product-based appointment request. You may still submit a general tailoring request if you would like to discuss a custom commission.',
  },
];

export function FaqsPage() {
  const sectionRef = useRef(null);
  const [allExpanded, setAllExpanded] = useState(false);

  const toggleAll = () => {
    const next = !allExpanded;
    setAllExpanded(next);
    const items = sectionRef.current?.querySelectorAll('details');
    if (items) {
      for (const el of items) {
        el.open = next;
      }
    }
  };

  const handleItemToggle = () => {
    const items = sectionRef.current?.querySelectorAll('details');
    if (!items || items.length === 0) return;
    setAllExpanded(Array.from(items).every((el) => el.open));
  };

  return (
    <PageShell title="FAQs">
      <div className="max-w-3xl mx-auto">
        <div className="mb-12 text-center">
          <h1 className="font-serif text-4xl md:text-6xl font-light text-foreground mb-4">
            Frequently Asked Questions
          </h1>
          <p className="text-muted-foreground max-w-2xl mx-auto leading-relaxed">
            Clear guidance on how SudhaBelur tailoring requests, manual review, pricing, and
            status tracking work.
          </p>
        </div>

        <section
          ref={sectionRef}
          aria-labelledby="faq-list-heading"
          className="atelier-faq space-y-4"
        >
          <div className="flex items-center justify-between border-b border-border pb-4">
            <h2 id="faq-list-heading" className="font-serif text-2xl font-light text-foreground">
              Atelier Guidelines
            </h2>
            <Button
              type="button"
              variant="outline"
              size="sm"
              aria-expanded={allExpanded}
              onClick={toggleAll}
            >
              {allExpanded ? 'Collapse all' : 'Expand all'}
            </Button>
          </div>

          <div className="divide-y divide-border border-b border-border">
            {FAQ_ITEMS.map((item) => (
              <details key={item.q} onToggle={handleItemToggle} className="py-5 group">
                <summary className="text-base md:text-lg font-medium text-foreground hover:text-accent transition-colors py-1">
                  <span>{item.q}</span>
                </summary>
                <div className="pt-3 pl-6 text-sm md:text-base text-muted-foreground leading-relaxed">
                  <p>{item.a}</p>
                </div>
              </details>
            ))}
          </div>
        </section>

        <div className="mt-12 p-8 bg-muted/30 border border-border flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div>
            <h3 className="font-serif text-2xl font-light text-foreground mb-1">
              Ready to request a consultation?
            </h3>
            <p className="text-sm text-muted-foreground">
              Submit a tailoring request or track an existing submission.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <Link
              to="/appointments/request"
              className="bg-primary text-primary-foreground hover:bg-primary/90 px-5 py-3 text-xs uppercase tracking-wider transition-colors"
            >
              Request Appointment
            </Link>
            <Link
              to="/appointments/status"
              className="border border-border bg-transparent text-foreground hover:bg-accent hover:text-accent-foreground px-5 py-3 text-xs uppercase tracking-wider transition-colors"
            >
              Check Status
            </Link>
          </div>
        </div>
      </div>
    </PageShell>
  );
}
