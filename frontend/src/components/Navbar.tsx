import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Compass,
  Code2,
  Trophy,
  Gamepad2,
  BookOpen,
  BarChart3,
  Flame,
  Sun,
  Moon,
  LogOut,
  ShieldCheck,
  Menu,
  X,
  LayoutDashboard,
  Sparkles,
  Users,
} from 'lucide-react';
import { CpverseLogo } from '@/components/CpverseLogo';
import { Button } from '@/components/ui/Button';
import { useTheme } from '@/context/ThemeContext';
import { useAuth } from '@/context/AuthContext';
import { cn, RANK_META } from '@/lib/utils';

const navLinks = [
  { to: '/dsa-universe', label: 'DSA Universe', icon: Compass },
  { to: '/problems', label: 'Problems', icon: Code2 },
  { to: '/contests', label: 'Contests', icon: Trophy },
  { to: '/arena', label: 'Arena', icon: Gamepad2 },
  { to: '/solutions', label: 'Solutions', icon: BookOpen },
  { to: '/leaderboards', label: 'Leaderboards', icon: BarChart3 },
  { to: '/community', label: 'Community', icon: Users },
];

export function Navbar({ rightSlot }: { rightSlot?: React.ReactNode }) {
  const { theme, toggleTheme } = useTheme();
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const rankColor = user?.profile?.rank ? RANK_META[user.profile.rank]?.color : '#39D5FF';

  return (
    <header className="sticky top-0 z-40 border-b border-cosmic-border bg-cosmic-bg">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
        <div className="flex items-center gap-6">
          <Link to={user ? '/dashboard' : '/'} className="shrink-0">
            <CpverseLogo />
          </Link>
          <nav className="hidden lg:flex items-center gap-1">
            {user && (
              <NavLink
                to="/dashboard"
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors',
                    isActive
                      ? 'bg-cosmic-purple/15 text-cosmic-text border border-cosmic-purple/30'
                      : 'text-cosmic-muted hover:text-cosmic-text hover:bg-cosmic-surface-2'
                  )
                }
              >
                <LayoutDashboard className="w-4 h-4 text-cosmic-purple" />
                Command
              </NavLink>
            )}
            {navLinks.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) =>
                    cn(
                      'flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-sm font-medium transition-colors',
                      isActive
                        ? 'bg-cosmic-cyan/15 text-cosmic-text border border-cosmic-cyan/30'
                        : 'text-cosmic-muted hover:text-cosmic-text hover:bg-cosmic-surface-2'
                    )
                  }
                >
                  <Icon className="w-4 h-4 text-cosmic-cyan" />
                  {item.label}
                </NavLink>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={toggleTheme}
            className="h-9 w-9 rounded-xl border border-cosmic-border bg-cosmic-surface flex items-center justify-center text-cosmic-muted hover:text-cosmic-text hover:border-cosmic-cyan/40 transition-colors"
            aria-label="Toggle theme"
            title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            {theme === 'dark' ? <Sun className="w-4 h-4 text-cosmic-gold" /> : <Moon className="w-4 h-4" />}
          </button>

          {user ? (
            <>
              <Link
                to="/quests"
                className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-cosmic-border bg-cosmic-surface text-xs font-mono text-cosmic-gold hover:border-cosmic-gold/50 transition-colors"
                title="Quests & Streaks"
              >
                <Flame className="w-3.5 h-3.5 text-cosmic-coral" />
                {user.profile?.currentStreak ?? 0}d
                <span className="text-cosmic-muted">•</span>
                <Sparkles className="w-3.5 h-3.5 text-cosmic-purple" />
                {user.profile?.xp ?? 0} XP
              </Link>

              {rightSlot}

              {user.role === 'ADMIN' && (
                <Link
                  to="/admin"
                  className="hidden md:inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-cosmic-coral/40 bg-cosmic-coral/10 text-xs font-semibold text-cosmic-coral hover:bg-cosmic-coral/20 transition-colors"
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Admin
                </Link>
              )}

              <Link
                to={`/u/${user.username}`}
                className="hidden sm:inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border border-cosmic-border bg-cosmic-surface hover:border-cosmic-cyan/50 transition-colors"
              >
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: rankColor }}
                />
                <span className="text-sm font-medium text-cosmic-text">{user.username}</span>
                <span className="text-xs font-mono text-cosmic-purple">L{user.profile?.level ?? 1}</span>
              </Link>

              <Button
                variant="ghost"
                size="icon"
                onClick={() => {
                  logout();
                  navigate('/');
                }}
                title="Sign out"
                aria-label="Sign out"
              >
                <LogOut className="w-4 h-4" />
              </Button>
            </>
          ) : (
            <div className="hidden sm:flex items-center gap-2">
              <Link to="/login">
                <Button variant="ghost" size="sm">
                  Sign In
                </Button>
              </Link>
              <Link to="/signup">
                <Button variant="primary" size="sm">
                  Enter Universe
                </Button>
              </Link>
            </div>
          )}

          <button
            className="lg:hidden h-9 w-9 rounded-xl border border-cosmic-border bg-cosmic-surface flex items-center justify-center text-cosmic-text"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Toggle navigation menu"
          >
            {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="lg:hidden border-t border-cosmic-border bg-cosmic-surface px-4 py-3 space-y-1.5">
          {user && (
            <NavLink
              to="/dashboard"
              onClick={() => setMobileOpen(false)}
              className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-cosmic-text hover:bg-cosmic-surface-2"
            >
              <LayoutDashboard className="w-4 h-4 text-cosmic-purple" />
              Dashboard
            </NavLink>
          )}
          {navLinks.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-cosmic-text hover:bg-cosmic-surface-2"
              >
                <Icon className="w-4 h-4 text-cosmic-cyan" />
                {item.label}
              </NavLink>
            );
          })}
          <NavLink
            to="/ide"
            onClick={() => setMobileOpen(false)}
            className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-cosmic-text hover:bg-cosmic-surface-2"
          >
            <Code2 className="w-4 h-4 text-cosmic-gold" />
            Coding IDE
          </NavLink>
          {!user && (
            <div className="pt-2 flex gap-2">
              <Link to="/login" className="flex-1" onClick={() => setMobileOpen(false)}>
                <Button variant="outline" className="w-full" size="sm">
                  Sign In
                </Button>
              </Link>
              <Link to="/signup" className="flex-1" onClick={() => setMobileOpen(false)}>
                <Button variant="primary" className="w-full" size="sm">
                  Sign Up
                </Button>
              </Link>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
