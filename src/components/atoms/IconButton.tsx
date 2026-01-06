import { cn } from '@/lib/utils';
import { LucideIcon } from 'lucide-react';

interface IconButtonProps {
  icon: LucideIcon;
  onClick?: () => void;
  disabled?: boolean;
  active?: boolean;
  size?: 'sm' | 'md' | 'lg';
  variant?: 'ghost' | 'default' | 'primary';
  className?: string;
  title?: string;
}

const sizeClasses = {
  sm: 'w-7 h-7',
  md: 'w-8 h-8',
  lg: 'w-10 h-10',
};

const iconSizeClasses = {
  sm: 'w-3.5 h-3.5',
  md: 'w-4 h-4',
  lg: 'w-5 h-5',
};

const variantClasses = {
  ghost: 'hover:bg-secondary/80 text-foreground',
  default: 'bg-secondary hover:bg-secondary/80 text-foreground',
  primary: 'bg-primary hover:bg-primary/90 text-primary-foreground',
};

export function IconButton({
  icon: Icon,
  onClick,
  disabled = false,
  active = false,
  size = 'md',
  variant = 'ghost',
  className,
  title,
}: IconButtonProps) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      title={title}
      className={cn(
        'inline-flex items-center justify-center rounded-md transition-colors',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
        'disabled:opacity-50 disabled:pointer-events-none',
        sizeClasses[size],
        variantClasses[variant],
        active && 'bg-primary/20 text-primary',
        className
      )}
    >
      <Icon className={iconSizeClasses[size]} />
    </button>
  );
}
