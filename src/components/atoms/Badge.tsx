import { cn } from '@/lib/utils';

interface BadgeProps {
  children: React.ReactNode;
  variant?: 'default' | 'video' | 'audio' | 'muted';
  size?: 'sm' | 'md';
  className?: string;
}

const variantClasses = {
  default: 'bg-secondary text-secondary-foreground',
  video: 'bg-primary/20 text-primary',
  audio: 'bg-emerald-500/20 text-emerald-400',
  muted: 'bg-muted text-muted-foreground',
};

const sizeClasses = {
  sm: 'text-[10px] px-1.5 py-0.5',
  md: 'text-xs px-2 py-0.5',
};

export function Badge({ children, variant = 'default', size = 'sm', className }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded font-medium',
        variantClasses[variant],
        sizeClasses[size],
        className
      )}
    >
      {children}
    </span>
  );
}
