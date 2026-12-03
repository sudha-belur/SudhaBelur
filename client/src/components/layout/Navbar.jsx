import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { cn } from '../../lib/utils.js';

const NAV_LINKS = [
  { to: '/', label: 'Home' },
  { to: '/shop', label: 'Shop' },
  { to: '/contact', label: 'Contact Us' },
  { to: '/faqs', label: 'FAQs' },
];

export function Navbar() {
  const { pathname } = useLocation();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const drawerRef = useRef(null);

  const isCurrent = (to) => {
    if (to === '/') return pathname === '/';
    return pathname === to || pathname.startsWith(`${to}/`);
  };

  useEffect(() => {
    const dialog = drawerRef.current;
    if (!dialog) return;
    if (drawerOpen && !dialog.open) {
      dialog.showModal();
    } else if (!drawerOpen && dialog.open) {
      dialog.close();
    }
  }, [drawerOpen]);

  useEffect(() => {
    const dialog = drawerRef.current;
    if (!dialog) return undefined;
    const onClose = () => setDrawerOpen(false);
    dialog.addEventListener('close', onClose);
    return () => dialog.removeEventListener('close', onClose);
  }, []);

  const handleBackdropClick = (e) => {
    const dialog = drawerRef.current;
    if (!dialog) return;
    if (e.target === dialog) {
      dialog.close();
    }
  };

  return (
    <header className="fixed top-0 inset-x-0 z-50 bg-background/80 backdrop-blur-md border-b border-border">
      <a href="#main-content" className="skip-link visually-hidden">
        Skip to main content
      </a>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 md:h-20 flex items-center justify-between gap-6">
        <Link
          to="/"
          className="font-serif text-2xl md:text-3xl font-light tracking-wide text-foreground hover:text-accent transition-colors shrink-0"
        >
          SudhaBelur
        </Link>

        <nav aria-label="Primary" className="flex items-center">
          {/* Wide inline navigation */}
          <ul className="hidden md:flex items-center gap-8">
            {NAV_LINKS.map((item) => {
              const active = isCurrent(item.to);
              return (
                <li key={item.to}>
                  <Link
                    to={item.to}
                    aria-current={active ? 'page' : undefined}
                    className={cn(
                      'text-sm tracking-wider uppercase py-1.5 transition-colors border-b',
                      active
                        ? 'text-foreground border-accent font-medium'
                        : 'text-foreground/70 border-transparent hover:text-foreground'
                    )}
                  >
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>

          {/* Mobile menu trigger */}
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-expanded={drawerOpen}
            aria-controls="mobile-nav-dialog"
            aria-label="Open navigation menu"
            className="md:hidden inline-flex items-center justify-center gap-2 min-w-11 min-h-11 px-2 text-foreground/80 hover:text-foreground hover:bg-muted/60 transition-colors cursor-pointer"
          >
            <Menu className="size-5" aria-hidden="true" />
            <span className="text-xs uppercase tracking-wider">Menu</span>
          </button>
        </nav>
      </div>

      {/* Mobile navigation modal dialog */}
      <dialog
        id="mobile-nav-dialog"
        ref={drawerRef}
        aria-label="Site navigation"
        closedby="any"
        onClick={handleBackdropClick}
        className="md:hidden m-0 ml-auto h-dvh max-h-dvh w-[min(82vw,20rem)] max-w-none bg-background text-foreground border-l border-border p-6"
      >
        <div className="flex items-center justify-between border-b border-border pb-4 mb-6">
          <span className="font-serif text-2xl font-light tracking-wide">SudhaBelur</span>
          <button
            type="button"
            autoFocus
            onClick={() => drawerRef.current?.close()}
            aria-label="Close navigation menu"
            className="inline-flex items-center justify-center min-w-11 min-h-11 text-foreground/80 hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
          >
            <X className="size-5" aria-hidden="true" />
          </button>
        </div>

        <nav aria-label="Mobile Primary">
          <ul className="space-y-1">
            {NAV_LINKS.map((item) => {
              const active = isCurrent(item.to);
              return (
                <li key={item.to}>
                  <Link
                    to={item.to}
                    aria-current={active ? 'page' : undefined}
                    onClick={() => drawerRef.current?.close()}
                    className={cn(
                      'flex items-center justify-between py-3.5 px-2 text-sm uppercase tracking-wider border-b border-border/60 transition-colors',
                      active
                        ? 'text-foreground font-medium border-l-2 border-l-accent pl-3'
                        : 'text-foreground/75 hover:text-foreground'
                    )}
                  >
                    <span>{item.label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="mt-8 pt-6 border-t border-border space-y-3">
          <Link
            to="/appointments/request"
            onClick={() => drawerRef.current?.close()}
            className="block w-full text-center bg-primary text-primary-foreground py-3.5 px-4 text-xs uppercase tracking-wider hover:bg-primary/90 transition-colors"
          >
            Request Appointment
          </Link>
          <Link
            to="/appointments/status"
            onClick={() => drawerRef.current?.close()}
            className="block w-full text-center border border-border py-3.5 px-4 text-xs uppercase tracking-wider text-foreground hover:bg-muted transition-colors"
          >
            Check Request Status
          </Link>
        </div>
      </dialog>
    </header>
  );
}
