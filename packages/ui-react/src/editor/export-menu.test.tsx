import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { ExportMenu } from './export-menu';

afterEach(cleanup);

it('propose l’export en SVG et en PNG et transmet le format choisi', () => {
  const onExport = vi.fn();
  render(<ExportMenu state={{ exportStatus: 'idle' }} onExport={onExport} />);
  const group = screen.getByRole('group', { name: 'Exporter le schéma' });
  expect(group).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Exporter en SVG' }));
  fireEvent.click(screen.getByRole('button', { name: 'Exporter en PNG' }));
  expect(onExport.mock.calls).toEqual([['svg'], ['png']]);
  expect(screen.queryByRole('alert')).toBeNull();
});

it('désactive les boutons pendant l’export', () => {
  render(<ExportMenu state={{ exportStatus: 'exporting' }} onExport={vi.fn()} />);
  expect(screen.getByRole('button', { name: 'Exporter en SVG' })).toHaveProperty('disabled', true);
  expect(screen.getByRole('button', { name: 'Exporter en PNG' })).toHaveProperty('disabled', true);
  expect(screen.getByText('Export en cours…')).toBeTruthy();
});

it('annonce le fichier exporté', () => {
  render(
    <ExportMenu
      state={{ exportStatus: 'done', exportedFileName: 'reseau-norvane-reseau-v1.2.svg' }}
      onExport={vi.fn()}
    />,
  );
  expect(screen.getByText('Schéma exporté : reseau-norvane-reseau-v1.2.svg')).toBeTruthy();
});

it.each([
  ['RASTER_FAILED', 'L’image PNG n’a pas pu être générée. Réessayez ou exportez en SVG.'],
  ['SAVE_FAILED', 'Le fichier exporté n’a pas pu être enregistré.'],
] as const)('affiche l’erreur %s et laisse les boutons utilisables', (exportError, text) => {
  render(<ExportMenu state={{ exportStatus: 'error', exportError }} onExport={vi.fn()} />);
  expect(screen.getByRole('alert').textContent).toBe(text);
  expect(screen.getByRole('button', { name: 'Exporter en PNG' })).toHaveProperty('disabled', false);
});
