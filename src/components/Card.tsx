import type { HTMLAttributes, ReactNode } from 'react';

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
  padding?: 'none' | 'sm' | 'md' | 'lg';
  hover?: boolean;
  border?: boolean;
}

const PADDING_CLASSES = {
  none: '',
  sm: 'p-4',
  md: 'p-5',
  lg: 'p-6',
};

export default function Card({
  children,
  padding = 'md',
  hover = false,
  border = true,
  className = '',
  ...props
}: CardProps) {
  return (
    <div
      className={[
        'bg-white rounded-card shadow-card',
        border ? 'border border-slate-100' : '',
        hover ? 'hover:shadow-card-hover transition-shadow duration-200 cursor-pointer' : '',
        PADDING_CLASSES[padding],
        className,
      ].join(' ')}
      {...props}
    >
      {children}
    </div>
  );
}
