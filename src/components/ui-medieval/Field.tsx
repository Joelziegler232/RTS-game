import type { InputHTMLAttributes } from 'react';

interface Props extends InputHTMLAttributes<HTMLInputElement> {
  id: string;
  label: string;
}

export function Field({ id, label, className = '', ...props }: Props) {
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1 block text-sm font-bold">{label}</label>
      <input id={id} {...props} />
    </div>
  );
}
