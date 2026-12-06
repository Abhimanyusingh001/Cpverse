import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { LogIn, Sparkles, AlertCircle } from 'lucide-react';
import { api, getApiErrorMessage } from '@/lib/api';
import { useAuth, AuthUser } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { CpverseLogo } from '@/components/CpverseLogo';

const loginSchema = z.object({
  identifier: z.string().min(1, 'Enter your email or username'),
  password: z.string().min(1, 'Enter your password'),
});

export function LoginPage() {
  const { setSession } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from || '/dashboard';

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [googleEnabled, setGoogleEnabled] = useState(false);

  useEffect(() => {
    api
      .get<{ googleOAuthEnabled: boolean }>('/auth/config')
      .then((res) => setGoogleEnabled(res.data.googleOAuthEnabled))
      .catch(() => {});
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const parsed = loginSchema.safeParse({ identifier, password });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message || 'Invalid form input');
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.post<{ token: string; user: AuthUser }>('/auth/login', parsed.data);
      setSession(res.data.token, res.data.user);
      toast({ title: `Welcome back, ${res.data.user.username}!`, tone: 'success' });
      navigate(from, { replace: true });
    } catch (err) {
      setError(getApiErrorMessage(err, 'Login failed'));
    } finally {
      setSubmitting(false);
    }
  }

  function fillDemo(email: string, pass: string) {
    setIdentifier(email);
    setPassword(pass);
    setError(null);
  }

  return (
    <div className="relative z-10 min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center space-y-2">
          <div className="flex justify-center">
            <CpverseLogo />
          </div>
          <h1 className="font-display text-2xl font-bold text-cosmic-text">Resume Your Ascent</h1>
          <p className="text-sm text-cosmic-muted">Sign in to access your Command Center, contests, and IDE.</p>
        </div>

        <Card className="p-6 space-y-5">
          {error && (
            <div className="rounded-xl border border-cosmic-coral/40 bg-cosmic-coral/10 px-3.5 py-2.5 text-xs text-cosmic-coral flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-cosmic-muted">Email or Username</label>
              <Input
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="nova@cpverse.dev or nova_pulse"
                autoComplete="username"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-cosmic-muted">Password</label>
              <Input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                autoComplete="current-password"
              />
            </div>

            <Button type="submit" className="w-full" disabled={submitting}>
              <LogIn className="w-4 h-4" />
              {submitting ? 'Authenticating...' : 'Enter CPVERSE'}
            </Button>
          </form>

          <div className="pt-2 border-t border-cosmic-border space-y-2.5">
            <p className="text-xs text-cosmic-muted flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-cosmic-gold" />
              Quick Demo Credentials (seeded local accounts):
            </p>
            <div className="grid grid-cols-2 gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => fillDemo('nova@cpverse.dev', 'Demo@123')}
              >
                Demo Player
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => fillDemo('admin@cpverse.dev', 'Admin@123')}
              >
                Admin Account
              </Button>
            </div>
          </div>

          {!googleEnabled && (
            <p className="text-[11px] text-cosmic-muted text-center">
              Google OAuth is ready in backend config — set <code className="text-cosmic-cyan">GOOGLE_CLIENT_ID</code> to activate Google Sign-In.
            </p>
          )}
        </Card>

        <p className="text-center text-sm text-cosmic-muted">
          New to CPVERSE?{' '}
          <Link to="/signup" className="text-cosmic-cyan font-medium hover:underline">
            Create your identity
          </Link>
        </p>
      </div>
    </div>
  );
}
