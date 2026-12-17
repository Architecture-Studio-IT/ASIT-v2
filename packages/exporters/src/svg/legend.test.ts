import { createEmptyDiagram, type Diagram, type DiagramLink, type DiagramNode } from '@asit/domain';
import { describe, expect, it } from 'vitest';
import { collectLegendEntries, renderLegend } from './legend';

const node = (id: string, type: DiagramNode['type']): DiagramNode => ({
  id,
  type,
  label: id,
  position: { x: 0, y: 0 },
});

const link = (id: string, style: DiagramLink['style'], direction: DiagramLink['direction']) => ({
  id,
  from: 'a',
  to: 'b',
  protocol: 'HTTPS',
  style,
  direction,
});

const serverAndFirewall: Diagram = {
  ...createEmptyDiagram('network'),
  nodes: [node('a', 'server'), node('b', 'firewall'), node('c', 'server')],
  links: [link('l1', 'dashed', 'forward'), link('l2', 'dashed', 'forward')],
};

const textOf = (markup: string): string => markup.replace(/<[^>]+>/g, '\n');

describe('collectLegendEntries', () => {
  it('ne retient que les types, traits et sens présents, sans doublon, dans l’ordre du vocabulaire', () => {
    expect(collectLegendEntries(serverAndFirewall)).toEqual({
      nodeTypes: ['server', 'firewall'],
      zoneKinds: [],
      linkStyles: ['dashed'],
      linkDirections: ['forward'],
    });
  });

  it('renvoie des listes vides pour un schéma vide', () => {
    expect(collectLegendEntries(createEmptyDiagram('functional'))).toEqual({
      nodeTypes: [],
      zoneKinds: [],
      linkStyles: [],
      linkDirections: [],
    });
  });

  it('liste les zones présentes', () => {
    const rect = { x: 0, y: 0, width: 10, height: 10 };
    const diagram: Diagram = {
      ...createEmptyDiagram('network'),
      zones: [
        { id: 'z2', kind: 'dmz', label: 'DMZ', rect },
        { id: 'z1', kind: 'site', label: 'Paris', rect },
      ],
    };
    expect(collectLegendEntries(diagram).zoneKinds).toEqual(['site', 'dmz']);
  });
});

describe('renderLegend', () => {
  const legend = renderLegend(collectLegendEntries(serverAndFirewall));
  const legendText = textOf(legend.markup);

  it('ne liste que les deux types utilisés', () => {
    expect(legendText).toContain('Serveur');
    expect(legendText).toContain('Pare-feu');
    for (const absent of ['Switch', 'Routeur', 'Stockage', 'Internet', 'Application']) {
      expect(legendText).not.toContain(absent);
    }
  });

  it('ne définit que les traits et sens réellement utilisés', () => {
    expect(legendText).toContain('Tireté : secours ou asynchrone');
    expect(legendText).not.toContain('Trait plein');
    expect(legendText).not.toContain('Trait épais');
    expect(legendText).toContain('Une flèche');
    expect(legendText).not.toContain('Deux flèches');
  });

  it('porte la mention de notation inspirée, sans revendiquer de conformité', () => {
    expect(legendText).toContain(
      'Notation inspirée de l&apos;ANSSI (infrastructure logique / applicative), d&apos;ArchiMate et de C4',
    );
    expect(legend.markup).not.toMatch(/conform/i);
  });

  it('garde la mention de notation pour un schéma vide, sans section', () => {
    const empty = renderLegend(collectLegendEntries(createEmptyDiagram('network')));
    expect(textOf(empty.markup)).toContain('Notation inspirée');
    expect(textOf(empty.markup)).not.toContain('Éléments');
    expect(empty.height).toBeLessThan(legend.height);
  });

  it('s’élargit pour contenir la mention de notation', () => {
    expect(legend.width).toBeGreaterThan(400);
  });
});
