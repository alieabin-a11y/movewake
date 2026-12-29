import type { ButtonHTMLAttributes, ReactNode } from 'react';

export type ButtonVariant = 'primary' | 'sky' | 'secondary' | 'danger' | 'ghost';
export type ButtonSize = 'md' | 'lg';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  loadingLabel?: string;
  children: ReactNode;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'bg-[var(--mw-sun)] text-[var(--mw-sun-ink)] border border-transparent hover:bg-[var(--mw-sun-bright)] active:scale-[0.98]',
  sky:
    'bg-[var(--mw-sky)] text-[var(--mw-sky-ink)] border border-transparent hover:bg-[#9BD3FC] active:scale-[0.98]',
  secondary:
    'bg-[var(--mw-surface-elevated)] text-[var(--mw-text-primary)] border border-[var(--mw-border-control)] hover:bg-[#243049] active:scale-[0.98]',
  danger:
    'bg-[#3B1722] text-[var(--mw-coral-soft)] border border-[var(--mw-coral)] hover:bg-[#4F1D2C] active:scale-[0.98]',
  ghost:
    'bg-transparent text-[var(--mw-text-secondary)] border border-transparent hover:bg-[var(--mw-surface-elevated)] hover:text-[var(--mw-text-primary)] active:scale-[0.98]',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  md: 'min-h-11 px-4 py-2.5 text-sm font-bold rounded-xl',
  lg: 'min-h-13 px-6 py-3.5 text-base font-extrabold rounded-2xl',
};

export function Button({
  variant = 'secondary',
  size = 'md',
  loading = false,
  loadingLabel,
  disabled,
  className = '',
  type = 'button',
  children,
  ...rest
}: ButtonProps) {
  const isDisabled = disabled || loading;

  return (
    <button
      type={type}
      disabled={isDisabled}
      aria-busy={loading || undefined}
      className={`inline-flex items-center justify-center gap-2 transition-colors duration-150 disabled:opacity-50 ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${className}`.trim()}
      {...rest}
    >
      {loading && (
        <span
          aria-hidden="true"
          className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent"
        />
      )}
      {loading && loadingLabel ? <span>{loadingLabel}</span> : children}
    </button>
  );
}
