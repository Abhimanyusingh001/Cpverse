import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const RANK_META: Record<
  string,
  { label: string; color: string; bg: string; border: string }
> = {
  BRONZE: {
    label: 'Bronze',
    color: '#CD7F32',
    bg: 'bg-[#CD7F32]/15',
    border: 'border-[#CD7F32]/40',
  },
  SILVER: {
    label: 'Silver',
    color: '#C0C8E0',
    bg: 'bg-[#C0C8E0]/15',
    border: 'border-[#C0C8E0]/40',
  },
  GOLD: {
    label: 'Gold',
    color: '#FFC857',
    bg: 'bg-[#FFC857]/15',
    border: 'border-[#FFC857]/40',
  },
  PLATINUM: {
    label: 'Platinum',
    color: '#39D5FF',
    bg: 'bg-[#39D5FF]/15',
    border: 'border-[#39D5FF]/40',
  },
  DIAMOND: {
    label: 'Diamond',
    color: '#78E2FF',
    bg: 'bg-[#78E2FF]/15',
    border: 'border-[#78E2FF]/40',
  },
  MASTER: {
    label: 'Master',
    color: '#9B5CFF',
    bg: 'bg-[#9B5CFF]/15',
    border: 'border-[#9B5CFF]/40',
  },
  GRANDMASTER: {
    label: 'Grandmaster',
    color: '#FF6B81',
    bg: 'bg-[#FF6B81]/15',
    border: 'border-[#FF6B81]/40',
  },
};

export const DIFFICULTY_META: Record<
  string,
  { label: string; className: string }
> = {
  BEGINNER: {
    label: 'Beginner',
    className: 'bg-[#2EE59D]/15 text-[#2EE59D] border-[#2EE59D]/35',
  },
  EASY: {
    label: 'Easy',
    className: 'bg-[#39D5FF]/15 text-[#39D5FF] border-[#39D5FF]/35',
  },
  MEDIUM: {
    label: 'Medium',
    className: 'bg-[#FFC857]/15 text-[#FFC857] border-[#FFC857]/35',
  },
  HARD: {
    label: 'Hard',
    className: 'bg-[#FF6B81]/15 text-[#FF6B81] border-[#FF6B81]/35',
  },
  EXPERT: {
    label: 'Expert',
    className: 'bg-[#9B5CFF]/15 text-[#9B5CFF] border-[#9B5CFF]/35',
  },
};

export function formatNumber(n: number): string {
  return new Intl.NumberFormat('en-US').format(n);
}
