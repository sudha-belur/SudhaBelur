import { Link } from 'react-router-dom';

const CURRENT_YEAR = new Date().getFullYear();

export function Footer() {
  return (
    <footer className="mt-24 bg-muted/30 border-t border-border py-12 md:py-16 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10">
          <div className="md:col-span-2 space-y-4">
            <Link
              to="/"
              className="inline-block font-serif text-2xl md:text-3xl font-light tracking-wide text-foreground"
            >
              SudhaBelur
            </Link>
            <p className="text-sm text-muted-foreground max-w-md leading-relaxed">
              Bespoke tailoring, hand embroidery, and curated women’s boutique attire in Belur,
              Hassan District, Karnataka.
            </p>
          </div>

          <div className="space-y-3">
            <h2 className="text-sm font-medium uppercase tracking-wider text-foreground">
              Explore
            </h2>
            <ul className="space-y-2.5 text-sm text-muted-foreground">
              <li>
                <Link to="/" className="hover:text-foreground transition-colors">
                  Home
                </Link>
              </li>
              <li>
                <Link to="/shop" className="hover:text-foreground transition-colors">
                  Shop
                </Link>
              </li>
              <li>
                <Link to="/contact" className="hover:text-foreground transition-colors">
                  Contact Us
                </Link>
              </li>
              <li>
                <Link to="/faqs" className="hover:text-foreground transition-colors">
                  FAQs
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-3">
            <h2 className="text-sm font-medium uppercase tracking-wider text-foreground">
              Atelier
            </h2>
            <ul className="space-y-2.5 text-sm text-muted-foreground">
              <li>
                <Link
                  to="/appointments/request"
                  className="hover:text-foreground transition-colors"
                >
                  Request Appointment
                </Link>
              </li>
              <li>
                <Link
                  to="/appointments/status"
                  className="hover:text-foreground transition-colors"
                >
                  Track Request Status
                </Link>
              </li>
              <li className="pt-2">
                <Link
                  to="/admin/login"
                  className="text-xs uppercase tracking-wider text-muted-foreground/80 hover:text-accent transition-colors"
                >
                  Admin
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 pt-8 border-t border-border flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-muted-foreground">
          <p>© {CURRENT_YEAR} SudhaBelur, Belur. All rights reserved.</p>
          <p>Appointments are reviewed manually; online submission is a request.</p>
        </div>
      </div>
    </footer>
  );
}
