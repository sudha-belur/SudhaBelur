import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, ShieldCheck, Copy, Check } from 'lucide-react';
import { PageShell } from '../../components/layout/PageShell.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { hasSupabaseConfig, supabase } from '../../lib/supabase.js';
import { adminApi } from '../../services/api.js';

function normalizeQrSrc(qrCode) {
  if (!qrCode) return '';
  if (qrCode.startsWith('data:')) return qrCode;
  return `data:image/svg+xml;utf8,${encodeURIComponent(qrCode)}`;
}

export function AdminLoginPage() {
  const navigate = useNavigate();

  const [step, setStep] = useState('checking'); // 'checking' | 'credentials' | 'totp_verify' | 'totp_enroll'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [factorId, setFactorId] = useState('');
  const [enrollData, setEnrollData] = useState(null);
  const [totpCode, setTotpCode] = useState('');
  const [copiedSecret, setCopiedSecret] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const codeInputRef = useRef(null);

  const startTotpEnrollment = async () => {
    if (!supabase) return;
    // Clean up any unfinished unverified TOTP factors before enrolling a fresh one
    const { data: listData } = await supabase.auth.mfa.listFactors();
    const unverified = (listData?.all || []).filter(
      (f) => f.factor_type === 'totp' && f.status !== 'verified'
    );
    for (const factor of unverified) {
      await supabase.auth.mfa.unenroll({ factorId: factor.id }).catch(() => {});
    }

    const { data: enrolled, error: enrollError } = await supabase.auth.mfa.enroll({
      factorType: 'totp',
      friendlyName: 'SudhaBelur Admin Authenticator',
      issuer: 'SudhaBelur',
    });
    if (enrollError || !enrolled) {
      throw new Error(enrollError?.message || 'Could not start authenticator setup.');
    }
    setEnrollData(enrolled);
    setFactorId(enrolled.id);
    setTotpCode('');
    setStep('totp_enroll');
  };

  const evaluateMfaSession = async () => {
    if (!supabase) {
      setStep('credentials');
      return;
    }

    const { data: sessionData } = await supabase.auth.getSession();
    if (!sessionData?.session) {
      setStep('credentials');
      return;
    }

    const { data: aalData } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
    if (aalData?.currentLevel === 'aal2') {
      try {
        await adminApi.getMe();
        navigate('/admin', { replace: true });
        return;
      } catch (err) {
        await supabase.auth.signOut().catch(() => {});
        setError(err.message || 'This account is not authorized to administer SudhaBelur.');
        setStep('credentials');
        return;
      }
    }

    // Session is at aal1: require TOTP verification or initial TOTP enrollment
    const { data: factorsData, error: factorsErr } = await supabase.auth.mfa.listFactors();
    if (factorsErr) {
      await supabase.auth.signOut().catch(() => {});
      setStep('credentials');
      return;
    }

    const verifiedTotp = (factorsData?.totp || []).filter((f) => f.status === 'verified');
    if (verifiedTotp.length > 0) {
      setFactorId(verifiedTotp[0].id);
      setTotpCode('');
      setStep('totp_verify');
    } else {
      await startTotpEnrollment();
    }
  };

  useEffect(() => {
    if (!supabase) return undefined;
    let cancelled = false;
    supabase.auth
      .getSession()
      .then(() => {
        if (!cancelled) return evaluateMfaSession();
        return undefined;
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err.message || 'Unable to check session.');
          setStep('credentials');
        }
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (step === 'totp_verify' || step === 'totp_enroll') {
      codeInputRef.current?.focus();
    }
  }, [step]);

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    if (loading || !supabase) return;
    setError('');

    try {
      setLoading(true);
      const { error: signInErr } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (signInErr) {
        throw new Error(signInErr.message || 'Invalid email or password.');
      }
      await evaluateMfaSession();
    } catch (err) {
      setError(err.message || 'Sign in failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleTotpSubmit = async (e) => {
    e.preventDefault();
    if (loading || !supabase || !factorId) return;
    setError('');

    const code = totpCode.trim();
    if (!/^\d{6}$/.test(code)) {
      setError('Enter the 6-digit code from your authenticator app.');
      return;
    }

    try {
      setLoading(true);
      const { error: verifyErr } = await supabase.auth.mfa.challengeAndVerify({
        factorId,
        code,
      });
      if (verifyErr) {
        throw new Error(verifyErr.message || 'Invalid authenticator code. Please try again.');
      }

      const { data: aalAfter } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
      if (aalAfter?.currentLevel !== 'aal2') {
        throw new Error('MFA verification did not elevate the session to aal2.');
      }

      // Confirm backend allowlist + aal2 check and record audit log
      await adminApi.getMe();
      await adminApi.auditLogin().catch(() => {});
      navigate('/admin', { replace: true });
    } catch (err) {
      if (err.status === 403 && err.code !== 'MFA_REQUIRED') {
        await supabase.auth.signOut().catch(() => {});
        setStep('credentials');
      }
      setError(err.message || 'Two-factor verification failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleSignOutReset = async () => {
    if (supabase) await supabase.auth.signOut().catch(() => {});
    setEnrollData(null);
    setFactorId('');
    setTotpCode('');
    setError('');
    setStep('credentials');
  };

  const handleCopySecret = async () => {
    const secret = enrollData?.totp?.secret;
    if (!secret) return;
    try {
      await navigator.clipboard.writeText(secret);
      setCopiedSecret(true);
      setTimeout(() => setCopiedSecret(false), 3000);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <PageShell title="Admin Sign In">
      <div className="max-w-md mx-auto">
        <div className="mb-8 text-center space-y-2">
          <div className="inline-flex items-center justify-center size-12 rounded-full bg-accent/10 text-accent mb-2">
            <ShieldCheck className="size-5" aria-hidden="true" />
          </div>
          <h1 className="font-serif text-4xl font-light text-foreground">
            Administrator Sign In
          </h1>
          <p className="text-sm text-muted-foreground leading-relaxed">
            Restricted access for SudhaBelur management. Authenticator app verification (MFA) is
            required.
          </p>
        </div>

        {!hasSupabaseConfig ? (
          <div
            role="alert"
            className="p-6 bg-card border border-destructive text-sm text-destructive space-y-2"
          >
            <p className="font-medium">Supabase configuration missing</p>
            <p>
              Set <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_PUBLISHABLE_KEY</code> in{' '}
              <code>client/.env</code> to enable administrator authentication.
            </p>
          </div>
        ) : step === 'checking' ? (
          <div className="p-8 bg-card border border-border text-center text-sm text-muted-foreground">
            Checking session status…
          </div>
        ) : step === 'credentials' ? (
          <form
            onSubmit={handlePasswordSubmit}
            method="POST"
            className="p-6 md:p-8 bg-card border border-border space-y-5"
          >
            {error && (
              <div
                role="alert"
                className="p-3.5 border border-destructive bg-destructive/5 text-sm text-destructive"
              >
                {error}
              </div>
            )}

            <div className="space-y-1.5">
              <label htmlFor="admin-email" className="block text-sm font-medium text-foreground">
                Administrator Email
              </label>
              <input
                id="admin-email"
                name="email"
                type="email"
                required
                autoComplete="email"
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                enterKeyHint="next"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full min-h-12 px-3.5 bg-background border border-input text-base text-foreground"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="admin-password" className="block text-sm font-medium text-foreground">
                Password
              </label>
              <div className="relative flex items-center">
                <input
                  id="admin-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  enterKeyHint="done"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full min-h-12 pl-3.5 pr-12 bg-background border border-input text-base text-foreground"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-pressed={showPassword}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-1.5 inline-flex items-center justify-center size-10 text-muted-foreground hover:text-foreground cursor-pointer"
                >
                  {showPassword ? (
                    <EyeOff className="size-4" aria-hidden="true" />
                  ) : (
                    <Eye className="size-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            <Button type="submit" size="lg" disabled={loading} className="w-full py-4">
              {loading ? 'Signing In…' : 'Continue to Authenticator Verification'}
            </Button>
          </form>
        ) : (
          <form
            onSubmit={handleTotpSubmit}
            method="POST"
            className="p-6 md:p-8 bg-card border border-border space-y-5"
          >
            {error && (
              <div
                role="alert"
                className="p-3.5 border border-destructive bg-destructive/5 text-sm text-destructive"
              >
                {error}
              </div>
            )}

            {step === 'totp_enroll' && enrollData?.totp ? (
              <div className="space-y-4">
                <div className="p-4 bg-muted/30 border border-border text-sm text-muted-foreground leading-relaxed">
                  Set up your authenticator app (Google Authenticator, Microsoft Authenticator, or
                  Authy) by scanning this QR code, then enter the 6-digit code below.
                </div>
                <div className="p-4 bg-background border border-border flex flex-col items-center gap-3">
                  <img
                    src={normalizeQrSrc(enrollData.totp.qr_code)}
                    alt="Scan QR code with your authenticator app"
                    className="size-48 bg-white p-2 border border-border"
                  />
                  <div className="w-full space-y-1 text-center">
                    <p className="text-xs uppercase tracking-wider text-muted-foreground">
                      Manual Setup Key
                    </p>
                    <div className="flex items-center justify-center gap-2">
                      <code className="text-xs font-mono bg-muted px-2.5 py-1.5 break-all">
                        {enrollData.totp.secret}
                      </code>
                      <button
                        type="button"
                        onClick={handleCopySecret}
                        aria-label="Copy setup key"
                        className="p-1.5 border border-border hover:bg-muted cursor-pointer"
                      >
                        {copiedSecret ? (
                          <Check className="size-3.5 text-accent" aria-hidden="true" />
                        ) : (
                          <Copy className="size-3.5" aria-hidden="true" />
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="p-4 bg-muted/30 border border-border text-sm text-muted-foreground leading-relaxed">
                Open your authenticator app and enter the 6-digit verification code for{' '}
                <strong className="font-medium text-foreground">SudhaBelur</strong>.
              </div>
            )}

            <div className="space-y-1.5">
              <label htmlFor="totp-input" className="block text-sm font-medium text-foreground">
                Authenticator Code
              </label>
              <p id="totp-format-hint" className="text-xs text-muted-foreground">
                Enter the 6-digit numeric code.
              </p>
              <input
                ref={codeInputRef}
                id="totp-input"
                name="totp_code"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="\d{6}"
                maxLength={6}
                required
                aria-describedby="totp-format-hint"
                value={totpCode}
                onChange={(e) => setTotpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                className="w-full min-h-12 px-3.5 bg-background border border-input font-mono text-xl tracking-[0.35em] text-foreground"
              />
            </div>

            <Button type="submit" size="lg" disabled={loading} className="w-full py-4">
              {loading
                ? 'Verifying…'
                : step === 'totp_enroll'
                  ? 'Activate Authenticator & Sign In'
                  : 'Verify & Sign In'}
            </Button>

            <div className="pt-2 text-center">
              <button
                type="button"
                onClick={handleSignOutReset}
                className="text-xs uppercase tracking-wider text-muted-foreground hover:text-foreground cursor-pointer"
              >
                Sign out / Use different account
              </button>
            </div>
          </form>
        )}

        <p className="mt-6 text-center text-xs text-muted-foreground">
          Public administrator registration is disabled.{' '}
          <Link to="/" className="underline underline-offset-4 hover:text-foreground">
            Return to website
          </Link>
        </p>
      </div>
    </PageShell>
  );
}
