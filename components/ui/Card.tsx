import { HTMLAttributes } from 'react';

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  glow?: boolean;
}

export function Card({ className = '', glow = false, children, ...props }: CardProps) {
  return (
    <div
      className={[
        'bg-navy-secondary rounded-2xl border border-white/8 p-6',
        glow ? 'shadow-[0_0_30px_rgba(217,164,65,0.08)]' : '',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      {...props}
    >
      {children}
    </div>
  );
}
