import React from 'react';
import { cn } from '@/lib/utils';

export function CpverseLogo({ className, showText = true }: { className?: string; showText?: boolean }) {
  return (
    <div className={cn('inline-flex items-center gap-2.5 select-none', className)}>
      <svg
        width="34"
        height="34"
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="shrink-0"
      >
        <defs>
          <linearGradient id="cpvGrad" x1="4" y1="4" x2="36" y2="36" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#9B5CFF" />
            <stop offset="55%" stopColor="#39D5FF" />
            <stop offset="100%" stopColor="#FFC857" />
          </linearGradient>
        </defs>
        <path
          d="M20 3L35 11.5V28.5L20 37L5 28.5V11.5L20 3Z"
          fill="#11162A"
          stroke="url(#cpvGrad)"
          strokeWidth="2.2"
        />
        <ellipse
          cx="20"
          cy="20"
          rx="14"
          ry="5.5"
          transform="rotate(-24 20 20)"
          stroke="#39D5FF"
          strokeOpacity="0.45"
          strokeWidth="1.2"
        />
        <path
          d="M15.5 16L11.5 20L15.5 24M24.5 16L28.5 20L24.5 24M21.5 14.5L18.5 25.5"
          stroke="#F4F5FF"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="32" cy="11" r="2.2" fill="#FFC857" />
      </svg>
      {showText && (
        <span className="font-display font-bold tracking-tight text-lg text-cosmic-text">
          CP<span className="text-cosmic-cyan">VERSE</span>
        </span>
      )}
    </div>
  );
}
