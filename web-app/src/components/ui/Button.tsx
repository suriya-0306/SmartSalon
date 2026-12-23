import { Loader2 } from 'lucide-react';
import type { ButtonHTMLAttributes, ReactNode } from 'react';

type ButtonVariant = 'primary' | 'plum' | 'secondary' | 'outline' | 'danger' | 'success';
type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
  fullWidth?: boolean;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary: 'bg-[#12101a] text-white hover:bg-[#2a2438] active:scale-[0.99] shadow-sm',
  plum: 'bg-gradient-to-r from-[#6e2961] to-[#ad3375] text-white hover:brightness-105 active:scale-[0.99] shadow-md shadow-[#6e2961]/25',
  secondary: 'bg-[#fff0f7] text-[#6e2961] hover:bg-[#ffe1ef] border border-[#f5c2d9]',
  outline: 'bg-white/85 text-[#12101a] border border-[#12101a]/25 hover:bg-white hover:border-[#12101a]/45',
  danger: 'bg-[#dc2626] text-white hover:bg-[#b91c1c] shadow-sm',
  success: 'bg-[#15803d] text-white hover:bg-[#166534] shadow-sm',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'px-3.5 py-2 text-xs font-semibold gap-1.5 rounded-full',
  md: 'px-5 py-2.5 text-sm font-semibold gap-2 rounded-full',
  lg: 'px-6 py-3.5 text-base font-semibold gap-2 rounded-full',
};

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  leftIcon,
  rightIcon,
  fullWidth = false,
  disabled,
  className = '',
  children,
  type = 'button',
  ...props
}: ButtonProps) {
  const isDisabled = disabled || loading;

  return (
    <button
      type={type}
      disabled={isDisabled}
      className={`inline-flex items-center justify-center transition-all duration-150 cursor-pointer disabled:cursor-not-allowed disabled:opacity-60 ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${fullWidth ? 'w-full' : ''} ${className}`}
      {...props}
    >
      {loading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : leftIcon}
      <span>{children}</span>
      {!loading && rightIcon}
    </button>
  );
}
