// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { CostList } from './CostList';
import { Modal } from './Modal';

afterEach(cleanup);

describe('CostList', () => {
  it('avisa con texto qué recurso no alcanza', () => {
    render(<CostList cost={{ lumber: 50, money: 100 }} owned={{ lumber: 10, money: 100 }} />);
    expect(screen.getByText('Madera: 50 (no alcanza)')).toBeTruthy();
    expect(screen.getByText('Dinero: 100')).toBeTruthy();
  });

  it('muestra Gratis si no cuesta nada', () => {
    render(<CostList cost={{}} owned={{}} />);
    expect(screen.getByText('Gratis')).toBeTruthy();
  });
});

function Example() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button onClick={() => setOpen(true)}>Abrir</button>
      <Modal open={open} title="Batalla" onClose={() => setOpen(false)}>Contenido</Modal>
    </>
  );
}

describe('Modal', () => {
  it('se cierra con Escape y devuelve el foco', () => {
    render(<Example />);
    const opener = screen.getByText('Abrir');
    opener.focus();
    fireEvent.click(opener);
    const dialog = screen.getByRole('dialog', { name: 'Batalla' });
    expect(dialog.contains(document.activeElement)).toBe(true);
    fireEvent.keyDown(document.activeElement!, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(opener);
  });
});
