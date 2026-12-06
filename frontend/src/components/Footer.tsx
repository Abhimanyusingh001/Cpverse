import React from 'react';
import { Link } from 'react-router-dom';
import { CpverseLogo } from '@/components/CpverseLogo';

export function Footer() {
  return (
    <footer className="relative z-10 border-t border-cosmic-border bg-cosmic-surface mt-12">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 py-12 grid grid-cols-1 md:grid-cols-4 gap-8">
        <div className="space-y-3">
          <CpverseLogo />
          <p className="text-sm text-cosmic-muted leading-relaxed">
            A gamified competitive programming universe uniting interactive DSA skill trees, Judge0 code judging, virtual contests, and community editorials.
          </p>
        </div>

        <div>
          <h4 className="font-display font-semibold text-sm text-cosmic-text mb-3">Explore</h4>
          <ul className="space-y-2 text-sm text-cosmic-muted">
            <li><Link to="/dsa-universe" className="hover:text-cosmic-cyan transition-colors">DSA Universe</Link></li>
            <li><Link to="/problems" className="hover:text-cosmic-cyan transition-colors">Problem Explorer</Link></li>
            <li><Link to="/contests" className="hover:text-cosmic-cyan transition-colors">Virtual Contests</Link></li>
            <li><Link to="/arena" className="hover:text-cosmic-cyan transition-colors">Algorithm Arena</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="font-display font-semibold text-sm text-cosmic-text mb-3">Community</h4>
          <ul className="space-y-2 text-sm text-cosmic-muted">
            <li><Link to="/solutions" className="hover:text-cosmic-cyan transition-colors">Solution Hub</Link></li>
            <li><Link to="/community" className="hover:text-cosmic-cyan transition-colors">Contest Community</Link></li>
            <li><Link to="/leaderboards" className="hover:text-cosmic-cyan transition-colors">Global Leaderboards</Link></li>
            <li><Link to="/quests" className="hover:text-cosmic-cyan transition-colors">Quests & Badges</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="font-display font-semibold text-sm text-cosmic-text mb-3">Workspace</h4>
          <ul className="space-y-2 text-sm text-cosmic-muted">
            <li><Link to="/ide" className="hover:text-cosmic-cyan transition-colors">Online Monaco IDE</Link></li>
            <li><Link to="/dashboard" className="hover:text-cosmic-cyan transition-colors">Command Dashboard</Link></li>
            <li><Link to="/signup" className="hover:text-cosmic-cyan transition-colors">Create Profile</Link></li>
          </ul>
        </div>
      </div>

      <div className="border-t border-cosmic-border py-5 px-4 sm:px-6 text-center text-xs text-cosmic-muted">
        CPVERSE © {new Date().getFullYear()} • External problems remain attributed to Codeforces, CSES, AtCoder, LeetCode, and CodeChef.
      </div>
    </footer>
  );
}
