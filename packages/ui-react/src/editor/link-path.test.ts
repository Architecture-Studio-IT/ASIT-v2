import { orthogonalPath } from '@asit/presenters';
import { getSmoothStepPath } from '@xyflow/react';
import { expect, it } from 'vitest';
import { handlePositions } from './anchor-geometry';

const sides = ['top', 'right', 'bottom', 'left'] as const;
const numbers = (path: string) => (path.match(/-?[\d.]+/g) ?? []).map(Number);
// Loin, alignés, proches, superposés et à la limite de la distance de départ (20).
const offsets = [-400, -57, -20, -12, 0, 12, 20, 33, 400];

it('garde le tracé et l’étiquette de React Flow pour tous les côtés et toutes les distances', () => {
  const differences: string[] = [];
  for (const from of sides)
    for (const to of sides)
      for (const x of offsets)
        for (const y of offsets) {
          const [path, labelX, labelY] = getSmoothStepPath({
            sourceX: 0,
            sourceY: 0,
            sourcePosition: handlePositions[from],
            targetX: x,
            targetY: y,
            targetPosition: handlePositions[to],
          });
          const ours = orthogonalPath({ x: 0, y: 0, side: from }, { x, y, side: to });
          const rounded = [...numbers(path), labelX, labelY].map(
            (n) => Math.round(n * 100) / 100 + 0,
          );
          const actual = [...numbers(ours.path), ours.label.x, ours.label.y].map((n) => n + 0);
          if (JSON.stringify(rounded) !== JSON.stringify(actual))
            differences.push(`${from}-${to} ${x},${y}\n  RF ${path}\n  nous ${ours.path}`);
        }
  expect(differences.slice(0, 5)).toEqual([]);
});
