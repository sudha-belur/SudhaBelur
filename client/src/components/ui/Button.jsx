import { cn } from '../../lib/utils.js';

const VARIANT_CLASSES = {
  default: 'bg-primary text-primary-foreground hover:bg-primary/90',
  outline:
    'border border-border bg-transparent text-foreground hover:bg-accent hover:text-accent-foreground hover:border-accent',
  ghost: 'bg-transparent text-foreground hover:bg-accent hover:text-accent-foreground',
  destructive: 'bg-destructive text-destructive-foreground hover:bg-destructive/90',
};

const SIZE_CLASSES = {
  default: 'h-10 px-5 text-sm',
  sm: 'h-9 px-3.5 text-xs',
  lg: 'px-8 py-4 text-sm md:text-base tracking-wider',
  icon: 'size-10',
};

export function Button({
  variant = 'default',
  size = 'default',
  type = 'button',
  className,
  children,
  ...props
}) {
  return (
    <button
      type={type}
      className={cn(
        'inline-flex items-center justify-center gap-2 font-medium uppercase tracking-wider transition-all rounded-md cursor-pointer disabled:opacity-50 disabled:pointer-events-none',
        VARIANT_CLASSES[variant] || VARIANT_CLASSES.default,
        SIZE_CLASSES[size] || SIZE_CLASSES.default,
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
}
