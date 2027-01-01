import type { EditorSnapshot, EditorViewModel } from '@asit/presenters';
import { useViewport, ViewportPortal, type XYPosition } from '@xyflow/react';
import { useEffect, useRef, type KeyboardEvent, type PointerEvent } from 'react';
import { messages } from '../i18n/messages.fr';

const directions: Readonly<Record<string, XYPosition>> = {
  ArrowUp: { x: 0, y: -1 },
  ArrowDown: { x: 0, y: 1 },
  ArrowLeft: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 },
};

/** Poignées des points de passage du lien sélectionné, au-dessus des cartes et de taille constante à l'écran. */
export function WaypointHandles({
  link,
  editor,
  grid,
  focused,
  onGrab,
}: {
  link: EditorSnapshot['links'][number];
  editor: EditorViewModel;
  grid: number;
  /** Poignée à mettre au premier plan du clavier, après la création d'un point à la souris. */
  focused: number | undefined;
  onGrab: (index: number, event: PointerEvent) => void;
}) {
  const { zoom } = useViewport();
  const handles = useRef<HTMLDivElement>(null);
  const focus = (index: number) =>
    handles.current?.querySelectorAll('button')[index]?.focus({ preventScroll: true });
  useEffect(() => {
    if (focused !== undefined) focus(focused);
  }, [focused]);
  const waypoints = link.waypoints ?? [];

  function onKeyDown(event: KeyboardEvent, index: number, { x, y }: XYPosition) {
    const direction = directions[event.key];
    if (direction) {
      const step = (value: number, by: number) =>
        by === 0 ? value : Math.round(value / grid + by) * grid;
      editor.moveWaypoint(link.id, index, { x: step(x, direction.x), y: step(y, direction.y) });
    } else if (event.key === 'Delete') {
      // Le focus passe au point précédent : un second « Suppr » ne doit pas supprimer le lien.
      if (index > 0 && index === waypoints.length - 1) focus(index - 1);
      editor.removeWaypoint(link.id, index);
    } else return;
    // Empêche aussi le raccourci « Suppr » de l'éditeur, qui supprimerait le lien.
    event.preventDefault();
  }

  return (
    <ViewportPortal>
      <div className="waypoints" ref={handles}>
        {waypoints.map((point, index) => (
          <button
            key={index}
            className="nopan nodrag"
            style={{ transform: `translate(${point.x}px, ${point.y}px) scale(${1 / zoom})` }}
            aria-label={messages.waypoints.handle(index + 1, waypoints.length)}
            title={messages.waypoints.hint}
            onPointerDown={(event) => onGrab(index, event)}
            onDoubleClick={() => editor.removeWaypoint(link.id, index)}
            onKeyDown={(event) => onKeyDown(event, index, point)}
          />
        ))}
      </div>
    </ViewportPortal>
  );
}
