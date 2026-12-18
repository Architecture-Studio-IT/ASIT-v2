import { SaveProjectUseCase } from '@asit/application';
import { createEmptyProject, validateProject } from '@asit/domain';
import { describe, expect, it } from 'vitest';
import {
  fakeExportDiagram,
  FakeLayoutEngine,
  FixedClock,
  InMemoryProjectRepository,
  ManualScheduler,
  SequentialIds,
} from '../../../test-kit/src';
import { EditorViewModel } from '../index';

const site = { x: 0, y: 0, width: 100, height: 100 };
const subnet = { x: 10, y: 10, width: 30, height: 30 };
function editor() {
  const project = createEmptyProject({ id: 'p', name: 'Test', author: '', date: '2026-12-17' });
  const vm = new EditorViewModel({
    project,
    ids: new SequentialIds('e'),
    saveProject: new SaveProjectUseCase(
      new InMemoryProjectRepository(),
      new FixedClock(new Date(0)),
    ),
    exportDiagram: fakeExportDiagram(),
    layoutEngine: new FakeLayoutEngine(),
    scheduler: new ManualScheduler(),
  });
  vm.addNode('server', { x: 20, y: 20 });
  vm.addNode('router', { x: 150, y: 20 });
  vm.markSaved();
  return vm;
}

describe('Liens et zones de l’éditeur', () => {
  it('refuse un port invalide sans appliquer le reste de la modification', () => {
    const vm = editor();
    vm.connect('e-1', 'e-2');
    const before = vm.getSnapshot();
    vm.updateLink('e-3', { protocol: 'HTTPS', port: '443x' });
    vm.updateLink('e-3', { protocol: 'HTTPS', port: 65536 });
    expect(vm.getSnapshot()).toBe(before);
    vm.undo();
    expect(vm.getSnapshot().links).toEqual([]);
  });

  it('efface uniquement le port et permet de le restaurer', () => {
    const vm = editor();
    vm.connect('e-1', 'e-2');
    vm.updateLink('e-3', { protocol: 'HTTPS', port: 443 });
    vm.updateLink('e-3', { port: ' ' });
    expect(vm.getSnapshot().links[0]).toMatchObject({ protocol: 'HTTPS' });
    expect(vm.getSnapshot().links[0]).not.toHaveProperty('port');
    vm.undo();
    expect(vm.getSnapshot().links[0]?.port).toBe(443);
  });

  it('ignore les cibles absentes et les valeurs inchangées sans encombrer l’historique', () => {
    const vm = editor();
    vm.connect('e-1', 'e-2');
    vm.addZone('subnet', subnet);
    vm.updateZone('e-4', { vlanId: 42 });
    const before = vm.getSnapshot();
    vm.moveNode('?', { x: 0, y: 0 });
    vm.updateLink('?', { style: 'thick' });
    vm.updateZone('?', { label: 'LAN' });
    vm.moveZone('?', site);
    vm.updateLink('e-3', { style: 'solid' });
    vm.updateZone('e-4', { vlanId: 42 });
    vm.moveZone('e-4', { ...subnet });
    expect(vm.getSnapshot()).toBe(before);
    vm.undo();
    expect(vm.getSnapshot().zones[0]).not.toHaveProperty('vlanId');
  });

  it('refuse les extrémités invalides et les zones hors vue sans modifier le projet', () => {
    const vm = editor();
    const before = vm.getSnapshot();
    expect(vm.connect('e-1', 'e-1')).toEqual({ ok: false, error: 'LINK_SELF' });
    expect(vm.connect('e-1', '?')).toEqual({ ok: false, error: 'LINK_UNKNOWN_NODE' });
    expect(vm.addZone('domain', site)).toEqual({ ok: false, error: 'ZONE_KIND_NOT_IN_VIEW' });
    expect(vm.getSnapshot()).toBe(before);
    vm.setActiveView('functional');
    expect(vm.connect('e-1', 'e-2')).toEqual({ ok: false, error: 'LINK_UNKNOWN_NODE' });
    expect(vm.addZone('domain', site)).toEqual({ ok: true, value: 'e-3' });
  });

  it('qualifie un lien et recalcule la complétude après modification, suppression et annulation', () => {
    const vm = editor();
    expect(vm.connect('e-1', 'e-2')).toEqual({ ok: true, value: 'e-3' });
    expect(vm.getSnapshot().links).toEqual([
      { id: 'e-3', from: 'e-1', to: 'e-2', direction: 'none', style: 'solid' },
    ]);
    expect(vm.getSnapshot().completeness.linksWithoutProtocol).toEqual(['e-3']);
    vm.updateLink('e-3', {
      protocol: 'HTTPS',
      port: '443',
      bandwidth: '1 Gbps',
      direction: 'forward',
      style: 'dashed',
    });
    expect(vm.getSnapshot().links[0]).toMatchObject({
      protocol: 'HTTPS',
      port: 443,
      bandwidth: '1 Gbps',
      direction: 'forward',
      style: 'dashed',
    });
    expect(vm.getSnapshot().completeness.linksWithoutProtocol).toEqual([]);
    vm.updateLink('e-3', { protocol: ' ' });
    expect(vm.getSnapshot().completeness.linksWithoutProtocol).toEqual(['e-3']);
    vm.select(['e-3']);
    vm.deleteSelection();
    expect(vm.getSnapshot().links).toEqual([]);
    vm.undo();
    expect(vm.getSnapshot().completeness.linksWithoutProtocol).toEqual(['e-3']);
  });

  it('déduit les appartenances des coordonnées absolues sans les persister', () => {
    const vm = editor();
    vm.addZone('subnet', subnet);
    vm.addZone('site', site);
    expect(vm.getSnapshot().zones[0]?.parentId).toBe('e-4');
    expect(vm.getSnapshot().nodeZones).toEqual({ 'e-1': ['e-3', 'e-4'], 'e-2': [] });
    vm.moveNode('e-2', { x: 15, y: 15 });
    expect(vm.getSnapshot().nodeZones['e-2']).toEqual(['e-3', 'e-4']);
    vm.moveNode('e-2', { x: -1, y: 15 });
    expect(vm.getSnapshot().nodeZones['e-2']).toEqual([]);
    expect(vm.getProject().network.nodes[1]).toEqual({
      id: 'e-2',
      type: 'router',
      label: 'router',
      position: { x: -1, y: 15 },
    });
  });

  it('annule chaque commande et conserve les nœuds à la suppression du site', () => {
    const vm = editor();
    const initial = vm.getProject();
    const metadata = { label: 'LAN', cidr: '10.0.0.0/24', vlanId: 42 };
    const commands = [
      () => vm.connect('e-1', 'e-2'),
      () => vm.updateLink('e-3', { protocol: 'HTTPS' }),
      () => vm.addZone('site', site),
      () => vm.addZone('subnet', { ...subnet, x: 120 }),
      () => vm.updateZone('e-5', metadata),
      () => vm.moveZone('e-5', subnet),
      () => {
        vm.select(['e-4']);
        vm.deleteSelection();
      },
    ];
    const states = commands.map((command) => {
      const before = vm.getProject();
      command();
      expect(validateProject(vm.getProject()).ok).toBe(true);
      return before;
    });
    expect(vm.getSnapshot().nodes).toEqual(initial.network.nodes);
    expect(vm.getSnapshot().zones).toEqual([
      { id: 'e-5', kind: 'subnet', rect: subnet, ...metadata },
    ]);
    expect(vm.getSnapshot().nodeZones['e-1']).toEqual(['e-5']);
    for (const before of states.reverse()) {
      vm.undo();
      expect(validateProject(vm.getProject()).ok).toBe(true);
      expect(vm.getProject()).toEqual(before);
    }
    expect(vm.getProject()).toBe(initial);
    expect(vm.getSnapshot().dirty).toBe(false);
    for (let step = 0; step < commands.length; step++) {
      vm.redo();
      expect(validateProject(vm.getProject()).ok).toBe(true);
    }
    expect(vm.getSnapshot().nodeZones['e-1']).toEqual(['e-5']);
  });
});
