import React from 'react';
import { BrowserRouter, Routes, Route, Link } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ThemeProvider } from '@/context/ThemeContext';
import { AuthProvider } from '@/context/AuthContext';
import { ToastProvider } from '@/context/ToastContext';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { LandingPage } from '@/pages/LandingPage';
import { LoginPage } from '@/pages/LoginPage';
import { SignupPage } from '@/pages/SignupPage';
import { DashboardPage } from '@/pages/DashboardPage';
import { ProfilePage } from '@/pages/ProfilePage';
import { DsaUniversePage } from '@/pages/DsaUniversePage';
import { TopicDetailPage } from '@/pages/TopicDetailPage';
import { ProblemsPage } from '@/pages/ProblemsPage';
import { SolutionsPage } from '@/pages/SolutionsPage';
import { SolutionDetailPage } from '@/pages/SolutionDetailPage';
import { CommunityPage } from '@/pages/CommunityPage';
import { IdePage } from '@/pages/IdePage';
import { ProblemDetailPage } from '@/pages/ProblemDetailPage';
import { ContestsPage } from '@/pages/ContestsPage';
import { CreateContestPage } from '@/pages/CreateContestPage';
import { ContestArenaPage } from '@/pages/ContestArenaPage';
import { ArenaPage } from '@/pages/ArenaPage';
import { QuestsPage } from '@/pages/QuestsPage';
import { LeaderboardsPage } from '@/pages/LeaderboardsPage';
import { NotificationsPage } from '@/pages/NotificationsPage';
import { AdminPage } from '@/pages/AdminPage';
import { NotificationBell } from '@/components/NotificationBell';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30 * 1000,
      retry: 1,
    },
  },
});

function ComingPhase({ title, phase }: { title: string; phase: string }) {
  return (
    <div className="relative z-10 mx-auto max-w-3xl px-4 py-16">
      <Card className="p-8 text-center space-y-4">
        <div className="text-xs font-mono text-cosmic-cyan uppercase">{phase}</div>
        <h1 className="font-display text-2xl font-bold text-cosmic-text">{title}</h1>
        <p className="text-sm text-cosmic-muted">
          Module route registered — being implemented in {phase}.
        </p>
        <Link to="/">
          <Button variant="outline">Back to Home</Button>
        </Link>
      </Card>
    </div>
  );
}

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <ToastProvider>
          <AuthProvider>
            <BrowserRouter>
              <div className="min-h-screen flex flex-col bg-cosmic-bg text-cosmic-text relative">
                <Navbar rightSlot={<NotificationBell />} />
                <main className="flex-1">
                  <Routes>
                    <Route path="/" element={<LandingPage />} />
                    <Route path="/login" element={<LoginPage />} />
                    <Route path="/signup" element={<SignupPage />} />

                    <Route
                      path="/dashboard"
                      element={
                        <ProtectedRoute>
                          <DashboardPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route path="/u/:username" element={<ProfilePage />} />
                    <Route path="/dsa-universe" element={<DsaUniversePage />} />
                    <Route path="/dsa-universe/:slug" element={<TopicDetailPage />} />
                    <Route path="/problems" element={<ProblemsPage />} />
                    <Route path="/problems/:slug" element={<ProblemDetailPage />} />
                    <Route path="/solutions" element={<SolutionsPage />} />
                    <Route path="/solutions/:id" element={<SolutionDetailPage />} />
                    <Route path="/community" element={<CommunityPage />} />
                    <Route path="/ide" element={<IdePage />} />
                    <Route path="/contests" element={<ContestsPage />} />
                    <Route
                      path="/contests/create"
                      element={
                        <ProtectedRoute>
                          <CreateContestPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route path="/contests/:id" element={<ContestArenaPage />} />
                    <Route path="/arena" element={<ArenaPage />} />
                    <Route path="/quests" element={<QuestsPage />} />
                    <Route path="/leaderboards" element={<LeaderboardsPage />} />
                    <Route
                      path="/notifications"
                      element={
                        <ProtectedRoute>
                          <NotificationsPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/admin"
                      element={
                        <ProtectedRoute requireAdmin>
                          <AdminPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route path="*" element={<ComingPhase title="404 — Sector Not Found" phase="Navigation" />} />
                  </Routes>
                </main>
                <Footer />
              </div>
            </BrowserRouter>
          </AuthProvider>
        </ToastProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export default App;
