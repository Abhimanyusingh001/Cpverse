import React from 'react';
import { cn } from '@/lib/utils';

export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, ...props }, ref) => (
    <input
      ref={ref}
      className={cn(
        'w-full rounded-xl border border-cosmic-border bg-cosmic-surface-2 px-3.5 py-2.5 text-sm text-cosmic-text placeholder:text-cosmic-muted focus:border-cosmic-cyan focus:outline-none focus:ring-2 focus:ring-cosmic-cyan/25 transition-all',
        className
      )}
      {...props}
    />
  )
);
Input.displayName = 'Input';

export const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(({ className, ...props }, ref) => (
  <textarea
    ref={ref}
    className={cn(
      'w-full rounded-xl border border-cosmic-border bg-cosmic-surface-2 px-3.5 py-2.5 text-sm text-cosmic-text placeholder:text-cosmic-muted focus:border-cosmic-cyan focus:outline-none focus:ring-2 focus:ring-cosmic-cyan/25 transition-all',
      className
    )}
    {...props}
  />
));
Textarea.displayName = 'Textarea';
