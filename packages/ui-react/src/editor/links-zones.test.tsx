import { AppViewModel, orthogonalPath } from '@asit/presenters';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { ReactFlowProvider } from '@xyflow/react';
import { afterEach, expect, it } from 'vitest';
import { fakeEditorPorts, InMemoryProjectRepository, ManualScheduler } from '../../../test-kit/src';
import { LinkEdge } from './link-edge';
import { ZoneNode } from './zone-node';
import { PropertiesPanel } from './properties-panel';
afterEach(cleanup);
const link = {
  id: 'l',
  from: 'a',
  to: 'b',
  direction: 'forward',
  style: 'solid',
  protocol: 'HTTPS',
  port: 443,
} as const;
const path = orthogonalPath({ x: 0, y: 0, side: 'bottom' }, { x: 0, y: 160, side: 'top' });
it('annote le flux et adapte les flèches et le trait', () => {
  const { container, rerender } = render(
    <svg>
      <LinkEdge
        data={{ link, path, missingProtocol: false, missingDirection: false }}
        markerStart="start"
        markerEnd="end"
      />
    </svg>,
  );
  expect(screen.getByText('HTTPS:443')).toBeTruthy();
  const line = container.querySelector('path');
  expect(line?.getAttribute('marker-end')).toBe('end');
  expect(line?.hasAttribute('marker-start')).toBe(false);
  const width = line?.style.strokeWidth;
  rerender(
    <svg>
      <LinkEdge
        data={{
          link: { ...link, direction: 'both', style: 'thick' },
          path,
          missingProtocol: false,
          missingDirection: false,
        }}
        markerStart="start"
        markerEnd="end"
      />
    </svg>,
  );
  expect(line?.getAttribute('marker-start')).toBe('start');
  expect(line?.style.strokeWidth).not.toBe(width);
  rerender(
    <svg>
      <LinkEdge
        data={{
          link: { ...link, direction: 'none', style: 'dashed', protocol: '' },
          path,
          missingProtocol: true,
          missingDirection: false,
        }}
        markerEnd="end"
      />
    </svg>,
  );
  expect(line?.hasAttribute('marker-end')).toBe(false);
  expect(line?.style.strokeDasharray).toBeTruthy();
  expect(screen.getByText(/protocole manquant/i).querySelector('svg')).toBeTruthy();
  expect(screen.queryByText(/sens manquant/i)).toBeNull();
});
it('signale un flux fonctionnel sans sens par une icône et un texte', () => {
  render(
    <svg>
      <LinkEdge
        data={{
          link: {
            id: 'l',
            from: 'a',
            to: 'b',
            direction: 'none',
            style: 'solid',
            protocol: 'AMQP',
          },
          path,
          missingProtocol: false,
          missingDirection: true,
        }}
      />
    </svg>,
  );
  expect(screen.getByText('AMQP')).toBeTruthy();
  expect(screen.getByText(/sens manquant/i).querySelector('svg')).toBeTruthy();
});
const rect = { x: 0, y: 0, width: 352, height: 224 };
it('identifie le sous-réseau par son cadre et ses coordonnées réseau', () => {
  render(
    <ReactFlowProvider>
      <ZoneNode
        selected={false}
        data={{
          zone: { id: 'z', kind: 'subnet', label: 'LAN', rect, vlanId: 10, cidr: '10.10.10.0/24' },
        }}
      />
    </ReactFlowProvider>,
  );
  expect(screen.getByText('LAN').closest('.zone-subnet')).toBeTruthy();
  expect(screen.getByText(/VLAN 10/)).toBeTruthy();
  expect(screen.getByText(/10\.10\.10\.0\/24/)).toBeTruthy();
});
it('modifie les propriétés du lien et de la zone sélectionnés', async () => {
  let id = 0;
  const app = new AppViewModel({
    platform: 'web',
    ids: { next: () => String(++id) },
    clock: { now: () => new Date(0) },
    repository: new InMemoryProjectRepository(),
    scheduler: new ManualScheduler(),
    ...fakeEditorPorts(),
  });
  // Le projet reçoit l'identifiant « 1 » ; les éléments du schéma suivent.
  await app.projects.create({ name: 'Test', author: '' });
  const editor = app.getSnapshot().editor;
  if (!editor) throw Error('Éditeur absent');
  editor.addNode('server', rect);
  editor.addNode('router', rect);
  editor.connect('2', '3');
  editor.select(['4']);
  const { rerender } = render(<PropertiesPanel state={editor.getSnapshot()} editor={editor} />);
  const change = (name: string, value: string) =>
    fireEvent.change(screen.getByLabelText(name), { target: { value } });
  change('Protocole', 'HTTPS');
  change('Port', '443');
  change('Débit', '1 Gbit/s');
  change('Sens', 'forward');
  change('Style', 'dashed');
  expect(editor.getSnapshot().links[0]).toMatchObject({
    protocol: 'HTTPS',
    port: 443,
    bandwidth: '1 Gbit/s',
    direction: 'forward',
    style: 'dashed',
  });
  editor.addZone('subnet', rect);
  editor.select(['5']);
  rerender(<PropertiesPanel state={editor.getSnapshot()} editor={editor} />);
  change('Libellé', 'LAN');
  change('VLAN', '10');
  change('CIDR', '10.10.10.0/24');
  expect(editor.getSnapshot().zones[0]).toMatchObject({
    label: 'LAN',
    vlanId: 10,
    cidr: '10.10.10.0/24',
  });
});
