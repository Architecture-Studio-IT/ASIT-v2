import type { EditorSnapshot } from '@asit/presenters';
import { messages } from '../i18n/messages.fr';
type View = EditorSnapshot['activeView'];
const views = ['network', 'functional'] as const satisfies readonly View[];
/** Onglets des deux vues du projet (DEC-0038) ; flèches, Début et Fin passent d'un onglet à l'autre. */
export function ViewSwitcher({
  active,
  onChange,
}: {
  active: View;
  onChange: (view: View) => void;
}) {
  return (
    <div className="view-switcher" role="tablist" aria-label={messages.viewSwitcher}>
      {views.map((view, index) => (
        <button
          key={view}
          id={`view-tab-${view}`}
          role="tab"
          aria-selected={view === active}
          tabIndex={view === active ? 0 : -1}
          onClick={() => onChange(view)}
          onKeyDown={(e) => {
            const targets: Partial<Record<string, number>> = {
              ArrowLeft: index - 1,
              ArrowRight: index + 1,
              Home: 0,
              End: views.length - 1,
            };
            const target = targets[e.key];
            if (target === undefined) return;
            e.preventDefault();
            const next = views[(target + views.length) % views.length];
            if (!next) return;
            onChange(next);
            e.currentTarget.parentElement?.querySelector<HTMLElement>(`#view-tab-${next}`)?.focus();
          }}
        >
          {messages.views[view]}
        </button>
      ))}
    </div>
  );
}
