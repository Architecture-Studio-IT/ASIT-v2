import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { MetaForm } from './meta-form';

afterEach(cleanup);

const meta = {
  name: 'Agence',
  title: 'SI agence',
  version: '1.0',
  date: '2026-12-17',
  author: 'Léa',
};

it('affiche titre, version et auteur du schéma', () => {
  render(<MetaForm meta={meta} onUpdate={vi.fn()} />);
  expect(screen.getByRole('region', { name: 'Informations du schéma' })).toBeTruthy();
  expect(screen.getByLabelText<HTMLInputElement>('Titre').value).toBe('SI agence');
  expect(screen.getByLabelText<HTMLInputElement>('Version').value).toBe('1.0');
  expect(screen.getByLabelText<HTMLInputElement>('Auteur').value).toBe('Léa');
});

it('transmet chaque modification', () => {
  const update = vi.fn();
  render(<MetaForm meta={meta} onUpdate={update} />);
  fireEvent.change(screen.getByLabelText('Titre'), { target: { value: 'SI siège' } });
  fireEvent.change(screen.getByLabelText('Version'), { target: { value: '1.1' } });
  fireEvent.change(screen.getByLabelText('Auteur'), { target: { value: 'Ada' } });
  expect(update.mock.calls).toEqual([
    [{ title: 'SI siège' }],
    [{ version: '1.1' }],
    [{ author: 'Ada' }],
  ]);
});
