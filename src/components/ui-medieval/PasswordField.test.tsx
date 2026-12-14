// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { PasswordField } from './PasswordField';

afterEach(cleanup);

it('muestra y oculta la contraseña', () => {
  render(<PasswordField id="password" label="Contraseña" defaultValue="secreta" />);
  const input = screen.getByLabelText<HTMLInputElement>('Contraseña');
  expect(input.type).toBe('password');
  fireEvent.click(screen.getByRole('button', { name: 'Mostrar contraseña' }));
  expect(input.type).toBe('text');
  fireEvent.click(screen.getByRole('button', { name: 'Ocultar contraseña' }));
  expect(input.type).toBe('password');
});
