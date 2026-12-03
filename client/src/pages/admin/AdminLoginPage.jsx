import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, ShieldCheck } from 'lucide-react';
import { PageShell } from '../../components/layout/PageShell.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { adminApi, getAdminToken, setAdminToken } from '../../services/api.js';

export function AdminLoginPage() {
  const navigate = useNavigate();

  const [step, setStep] = useState('credentials'); // 'credentials' | 'otp'
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [challenge, setChallenge] = useState(null);
  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const otpFormRef = useRef(null);
  const otpInputRef = useRef(null);
  const otpAbortRef = useRef(null);

  useEffect(() => {
    if (getAdminToken()) {
      adminApi
        .getMe()
        .then(() => navigate('/admin', { replace: true }))
        .catch(() => setAdminToken(''));
    }
  }, [navigate]);

  const stopSmsOtpListener = () => {
    if (otpAbortRef.current) {
      otpAbortRef.current.abort();
      otpAbortRef.current = null;
    }
  };

  const startSmsOtpListener = () => {
    if (!('OTPCredential' in window)) return;
    if (otpAbortRef.current) {
      otpAbortRef.current.abort();
      otpAbortRef.current = null;
    }
    const ac = new AbortController();
    otpAbortRef.current = ac;
    navigator.credentials
      .get({
        otp: { transport: ['sms'] },
        signal: ac.signal,
      })
      .then((credential) => {
        if (credential?.code) {
          setOtp(credential.code);
          otpFormRef.current?.requestSubmit();
        }
      })
      .catch(() => {});
  };

  useEffect(() => {
    if (step !== 'otp') {
      stopSmsOtpListener();
      return undefined;
    }
    otpInputRef.current?.focus();
    startSmsOtpListener();
    return () => stopSmsOtpListener();
  }, [step]);

  const handleStep1Submit = async (e) => {
    e.preventDefault();
    if (loading) return;
    setError('');
    setNotice('');

    try {
      setLoading(true);
      const res = await adminApi.loginStep1({ username: username.trim(), password });
      setChallenge(res);
      setOtp('');
      setStep('otp');
    } catch (err) {
      setError(err.message || 'Invalid credentials.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    stopSmsOtpListener();
    if (loading || !challenge) return;
    setError('');
    setNotice('');

    if (!/^\d{6}$/.test(otp.trim())) {
      setError('Enter the 6-digit verification code sent to your registered phone.');
      return;
    }

    try {
      setLoading(true);
      const res = await adminApi.verifyOtp({
        challenge_id: challenge.challenge_id,
        otp: otp.trim(),
      });
      setAdminToken(res.token);
      navigate('/admin', { replace: true });
    } catch (err) {
      setError(err.message || 'Verification failed. Check your code and try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (!challenge || resending) return;
    setError('');
    setNotice('');
    try {
      setResending(true);
      const res = await adminApi.resendOtp(challenge.challenge_id);
      setChallenge(res);
      setNotice(`A new verification code has been sent to ${res.masked_phone}.`);
      startSmsOtpListener();
    } catch (err) {
      setError(err.message || 'Could not resend verification code.');
    } finally {
      setResending(false);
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
            Restricted access for SudhaBelur management. SMS two-factor verification is required.
          </p>
        </div>

        {step === 'credentials' ? (
          <form
            onSubmit={handleStep1Submit}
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
              <label htmlFor="admin-username" className="block text-sm font-medium text-foreground">
                Username
              </label>
              <input
                id="admin-username"
                name="username"
                type="text"
                required
                autoComplete="username"
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                enterKeyHint="next"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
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
              {loading ? 'Verifying…' : 'Continue to SMS Verification'}
            </Button>
          </form>
        ) : (
          <form
            ref={otpFormRef}
            onSubmit={handleVerifyOtp}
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

            {notice && (
              <div
                role="status"
                className="p-3.5 border border-border bg-muted/40 text-sm text-foreground"
              >
                {notice}
              </div>
            )}

            <div className="p-4 bg-muted/30 border border-border text-sm text-muted-foreground leading-relaxed">
              Enter the 6-digit SMS verification code sent to{' '}
              <strong className="font-medium text-foreground">{challenge?.masked_phone}</strong>.
            </div>

            {challenge?.dev_otp_preview && (
              <div className="p-3.5 border border-accent/60 bg-accent/10 text-xs text-foreground space-y-1">
                <p className="font-medium uppercase tracking-wider text-accent">
                  Local Development SMS Preview
                </p>
                <p>
                  No external SMS provider is configured in this environment. Verification code:{' '}
                  <strong className="font-mono text-sm">{challenge.dev_otp_preview}</strong>
                </p>
              </div>
            )}

            <div className="space-y-1.5">
              <label htmlFor="otp-input" className="block text-sm font-medium text-foreground">
                Verification Code
              </label>
              <p id="otp-format-hint" className="text-xs text-muted-foreground">
                Enter the 6-digit numeric code.
              </p>
              <input
                ref={otpInputRef}
                id="otp-input"
                name="otp"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="\d{6}"
                maxLength={6}
                required
                aria-describedby="otp-format-hint"
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                className="w-full min-h-12 px-3.5 bg-background border border-input font-mono text-xl tracking-[0.35em] text-foreground"
              />
            </div>

            <Button type="submit" size="lg" disabled={loading} className="w-full py-4">
              {loading ? 'Signing In…' : 'Verify & Sign In'}
            </Button>

            <div className="flex items-center justify-between pt-2 text-xs">
              <button
                type="button"
                onClick={handleResend}
                disabled={resending}
                className="uppercase tracking-wider text-accent hover:underline cursor-pointer disabled:opacity-50"
              >
                {resending ? 'Sending…' : 'Resend SMS Code'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setStep('credentials');
                  setChallenge(null);
                  setOtp('');
                  setError('');
                }}
                className="uppercase tracking-wider text-muted-foreground hover:text-foreground cursor-pointer"
              >
                Use Different Account
              </button>
            </div>
          </form>
        )}

        <p className="mt-6 text-center text-xs text-muted-foreground">
          Public administration registration is disabled.{' '}
          <Link to="/" className="underline underline-offset-4 hover:text-foreground">
            Return to website
          </Link>
        </p>
      </div>
    </PageShell>
  );
}
