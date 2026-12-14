import { Eye, EyeOff } from 'lucide-react';
import { useState, type InputHTMLAttributes } from 'react';

interface Props extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  id: string;
  label: string;
}

export function PasswordField({ id, label, ...props }: Props) {
  const [visible, setVisible] = useState(false);
  const Icon = visible ? EyeOff : Eye;
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-sm font-bold">{label}</label>
      <div className="relative">
        <input id={id} {...props} type={visible ? 'text' : 'password'} className="!pr-11" />
        <button
          type="button"
          aria-label={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
          onClick={() => setVisible(!visible)}
          className="absolute inset-y-0 right-1 flex items-center rounded px-2 hover:text-heraldic"
        >
          <Icon aria-hidden className="h-5 w-5" />
        </button>
      </div>
    </div>
  );
}
