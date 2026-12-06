import React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 rounded-xl font-medium text-sm transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-cosmic-cyan/50 disabled:opacity-50 disabled:pointer-events-none active:scale-[0.98]',
  {
    variants: {
      variant: {
        primary:
          'bg-cosmic-purple text-white border border-cosmic-purple hover:bg-[#4A55C4]',
        cyan: 'bg-cosmic-cyan text-[#090B18] font-semibold hover:brightness-110 shadow-glow-cyan',
        secondary:
          'bg-cosmic-surface-2 text-cosmic-text border border-cosmic-border hover:border-cosmic-cyan/50',
        outline:
          'border border-cosmic-border bg-transparent text-cosmic-text hover:bg-cosmic-surface-2 hover:border-cosmic-cyan/40',
        ghost: 'bg-transparent text-cosmic-muted hover:text-cosmic-text hover:bg-cosmic-surface-2',
        danger: 'bg-cosmic-coral text-white hover:brightness-110',
        gold: 'bg-cosmic-gold text-[#090B18] font-semibold hover:brightness-110 shadow-glow-gold',
      },
      size: {
        sm: 'h-8 px-3 text-xs rounded-lg',
        md: 'h-10 px-4',
        lg: 'h-12 px-6 text-base',
        icon: 'h-9 w-9 p-0',
      },
    },
    defaultVariants: {
      variant: 'primary',
      size: 'md',
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, ...props }, ref) => (
    <button ref={ref} className={cn(buttonVariants({ variant, size }), className)} {...props} />
  )
);
Button.displayName = 'Button';
