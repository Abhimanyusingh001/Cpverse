import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { Rocket, AlertCircle } from 'lucide-react';
import { api, getApiErrorMessage } from '@/lib/api';
import { useAuth, AuthUser } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input, Textarea } from '@/components/ui/Input';
import { CpverseLogo } from '@/components/CpverseLogo';

const signupSchema = z.object({
  email: z.string().email('Enter a valid email address'),
  username: z
    .string()
    .min(3, 'Username must be at least 3 characters')
    .max(24, 'Max 24 characters')
    .regex(/^[a-zA-Z0-9_]+$/, 'Letters, numbers, and underscores only'),
  displayName: z.string().min(2, 'Display name must be at least 2 characters').max(50),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  bio: z.string().max(300).optional(),
});

export function SignupPage() {
  const { setSession } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [password, setPassword] = useState('');
  const [bio, setBio] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const parsed = signupSchema.safeParse({
      email,
      username,
      displayName: displayName || username,
      password,
      bio: bio || undefined,
    });

    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message || 'Check your form inputs');
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.post<{ token: string; user: AuthUser }>('/auth/register', parsed.data);
      setSession(res.data.token, res.data.user);
      toast({
        title: 'Identity Created! (+50 Welcome XP)',
        description: 'Your CPVERSE command center is ready.',
        tone: 'success',
      });
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(getApiErrorMessage(err, 'Registration failed'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="relative z-10 min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center space-y-2">
          <div className="flex justify-center">
            <CpverseLogo />
          </div>
          <h1 className="font-display text-2xl font-bold text-cosmic-text">Forge Your Competitor Profile</h1>
          <p className="text-sm text-cosmic-muted">Earn +50 XP instantly and unlock your DSA Universe map.</p>
        </div>

        <Card className="p-6 space-y-4">
          {error && (
            <div className="rounded-xl border border-cosmic-coral/40 bg-cosmic-coral/10 px-3.5 py-2.5 text-xs text-cosmic-coral flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div className="space-y-1">
              <label className="text-xs font-medium text-cosmic-muted">Email</label>
              <Input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@domain.com"
                autoComplete="email"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-medium text-cosmic-muted">Handle (Username)</label>
                <Input
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="quantum_coder"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-cosmic-muted">Display Name</label>
                <Input
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Alex Rivera"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-medium text-cosmic-muted">Password (8+ chars)</label>
              <Input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 8 characters"
                autoComplete="new-password"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-medium text-cosmic-muted">Short Bio (Optional)</label>
              <Textarea
                rows={2}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Favorite language, contest goals, or DSA focus..."
              />
            </div>

            <Button type="submit" className="w-full" disabled={submitting}>
              <Rocket className="w-4 h-4" />
              {submitting ? 'Launching Profile...' : 'Enter the Universe'}
            </Button>
          </form>
        </Card>

        <p className="text-center text-sm text-cosmic-muted">
          Already registered?{' '}
          <Link to="/login" className="text-cosmic-cyan font-medium hover:underline">
            Sign in here
          </Link>
        </p>
      </div>
    </div>
  );
}
