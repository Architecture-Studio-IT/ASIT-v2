import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, it, expect, vi } from 'vitest';
import { PalettePanel } from './palette-panel';
import { NodeFields } from './properties-panel';
import { NodeCard } from './node-card';
afterEach(cleanup);
const server = { id: 'a', type: 'server', label: 'API', position: { x: 0, y: 0 } } as const;
it('limite les boutons à la palette et transmet le type choisi', () => {
  const add = vi.fn();
  render(<PalettePanel palette={['server', 'firewall']} onAdd={add} kinds={[]} onZone={vi.fn()} />);
  expect(screen.getAllByRole('button')).toHaveLength(2);
  fireEvent.click(screen.getByRole('button', { name: 'Serveur' }));
  expect(add).toHaveBeenCalledWith('server');
});
it('affiche le nom et le type avec des icônes distinctes', () => {
  const { container, rerender } = render(<NodeCard node={server} />);
  expect(screen.getByText('API')).toBeTruthy();
  expect(screen.getByText('Serveur')).toBeTruthy();
  const icon = container.querySelector('svg')?.innerHTML;
  rerender(<NodeCard node={{ ...server, type: 'firewall' }} />);
  expect(container.querySelector('svg')?.innerHTML).not.toEqual(icon);
});
it('transmet les modifications de la sélection', () => {
  const update = vi.fn();
  render(<NodeFields node={server} fields={['ip']} onUpdate={update} />);
  fireEvent.change(screen.getByLabelText('Adresse IP'), { target: { value: '10.0.0.1' } });
  expect(update).toHaveBeenCalledWith('a', { ip: '10.0.0.1' });
  expect(screen.queryByLabelText('Technologie')).toBeNull();
});
