import type { ButtonHTMLAttributes } from 'react';

type Variant = 'primary' | 'secondary' | 'danger';

// Nombres completos: Tailwind descarta las clases armadas por partes.
const VARIANTS: Record<Variant, string> = {
  primary: 'btn-medieval btn-primary',
  secondary: 'btn-medieval btn-secondary',
  danger: 'btn-medieval btn-danger',
};

export const buttonClass = (variant: Variant = 'primary', className = '') => `${VARIANTS[variant]} ${className}`.trim();

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
}

export function MedievalButton({ variant, className, type = 'button', ...props }: Props) {
  return <button type={type} className={buttonClass(variant, className)} {...props} />;
}
