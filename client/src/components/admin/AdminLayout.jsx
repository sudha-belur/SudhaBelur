import { useEffect, useState } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { LogOut, ExternalLink } from 'lucide-react';
import { supabase } from '../../lib/supabase.js';
import { adminApi } from '../../services/api.js';
import { cn } from '../../lib/utils.js';

const ADMIN_NAV = [
  { to: '/admin', label: 'Overview', exact: true },
  { to: '/admin/products', label: 'Products' },
  { to: '/admin/appointments', label: 'Appointments' },
  { to: '/admin/settings', label: 'Settings' },
];

export function AdminLayout() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [admin, setAdmin] = useState(null);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    let cancelled = false;

    async function verify() {
      if (!supabase) {
        navigate('/admin/login', { replace: true });
        return;
      }

      const { data: sessionData } = await supabase.auth.getSession();
      if (!sessionData?.session) {
        navigate('/admin/login', { replace: true });
        return;
      }

      // Enforce MFA level aal2 on client before rendering admin shell (aal1 is redirected to Step 2)
      const { data: aalData } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
      if (aalData?.currentLevel !== 'aal2') {
        navigate('/admin/login', { replace: true });
        return;
      }

      try {
        const res = await adminApi.getMe();
        if (!cancelled) {
          setAdmin(res.admin);
          setChecking(false);
        }
      } catch (err) {
        if (err.code !== 'MFA_REQUIRED') {
          await supabase.auth.signOut().catch(() => {});
        }
        if (!cancelled) navigate('/admin/login', { replace: true });
      }
    }

    verify();

    const { data: sub } = supabase
      ? supabase.auth.onAuthStateChange((event) => {
          if (event === 'SIGNED_OUT') {
            navigate('/admin/login', { replace: true });
          }
        })
      : { data: null };

    return () => {
      cancelled = true;
      sub?.subscription?.unsubscribe();
    };
  }, [navigate]);

  const handleLogout = async () => {
    try {
      await adminApi.logout();
    } catch {
      // ignore audit errors during logout
    } finally {
      if (supabase) await supabase.auth.signOut().catch(() => {});
      navigate('/admin/login', { replace: true });
    }
  };

  if (checking) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background text-sm text-muted-foreground">
        Verifying administrator MFA session…
      </div>
    );
  }

  const isActive = (item) => {
    if (item.exact) return pathname === item.to;
    return pathname === item.to || pathname.startsWith(`${item.to}/`);
  };

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <header className="border-b border-border bg-card">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 md:h-20 flex items-center justify-between gap-4">
          <div className="flex items-center gap-6">
            <Link
              to="/admin"
              className="font-serif text-2xl font-light tracking-wide text-foreground"
            >
              SudhaBelur{' '}
              <span className="text-xs font-sans uppercase tracking-wider text-accent">Admin</span>
            </Link>
            <nav aria-label="Admin Navigation" className="hidden md:flex items-center gap-6">
              {ADMIN_NAV.map((item) => {
                const active = isActive(item);
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    aria-current={active ? 'page' : undefined}
                    className={cn(
                      'text-xs uppercase tracking-wider py-1 border-b transition-colors',
                      active
                        ? 'text-foreground border-accent font-medium'
                        : 'text-foreground/70 border-transparent hover:text-foreground'
                    )}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="flex items-center gap-4">
            <span className="hidden sm:inline text-xs text-muted-foreground">
              Signed in as{' '}
              <strong className="font-medium text-foreground">{admin?.email}</strong>
            </span>
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-xs uppercase tracking-wider text-muted-foreground hover:text-foreground transition-colors"
            >
              <span>Public Site</span>
              <ExternalLink className="size-3.5" aria-hidden="true" />
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3 py-2 border border-border text-xs uppercase tracking-wider hover:bg-accent hover:text-accent-foreground hover:border-accent transition-colors cursor-pointer"
            >
              <LogOut className="size-3.5" aria-hidden="true" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>

        {/* Mobile Admin Nav */}
        <nav
          aria-label="Mobile Admin Navigation"
          className="md:hidden border-t border-border px-4 py-2 flex items-center gap-4 overflow-x-auto"
        >
          {ADMIN_NAV.map((item) => {
            const active = isActive(item);
            return (
              <Link
                key={item.to}
                to={item.to}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'text-xs uppercase tracking-wider whitespace-nowrap py-1 border-b',
                  active
                    ? 'text-foreground border-accent font-medium'
                    : 'text-muted-foreground border-transparent'
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
      </header>

      <main className="flex-1 py-10 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <Outlet context={{ admin }} />
        </div>
      </main>
    </div>
  );
}
