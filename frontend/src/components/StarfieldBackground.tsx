import React, { useMemo } from 'react';

export function StarfieldBackground() {
  const stars = useMemo(
    () =>
      Array.from({ length: 42 }, (_, i) => ({
        id: i,
        left: `${(i * 37 + 11) % 100}%`,
        top: `${(i * 53 + 7) % 100}%`,
        size: i % 5 === 0 ? 2.5 : 1.5,
        delay: `${(i % 7) * 0.6}s`,
        opacity: i % 3 === 0 ? 0.55 : 0.25,
      })),
    []
  );

  return (
    <div className="pointer-events-none fixed inset-0 overflow-hidden z-0">
      <div className="absolute -top-40 -left-40 w-[540px] h-[540px] rounded-full bg-cosmic-purple/10 blur-[140px]" />
      <div className="absolute top-1/3 -right-40 w-[480px] h-[480px] rounded-full bg-cosmic-cyan/10 blur-[140px]" />
      <div className="hidden dark:block absolute inset-0 cosmic-grid opacity-55" />
      {stars.map((s) => (
        <span
          key={s.id}
          className="hidden dark:block absolute rounded-full bg-white animate-pulse-soft"
          style={{
            left: s.left,
            top: s.top,
            width: `${s.size}px`,
            height: `${s.size}px`,
            opacity: s.opacity,
            animationDelay: s.delay,
          }}
        />
      ))}
    </div>
  );
}
