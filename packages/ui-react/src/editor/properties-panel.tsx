import type { EditorSnapshot, NodePatch } from '@asit/presenters';
import { messages } from '../i18n/messages.fr';
export function PropertiesPanel({
  node,
  fields,
  onUpdate,
}: {
  node: EditorSnapshot['selectedNode'];
  fields: EditorSnapshot['fields'];
  onUpdate: (id: string, patch: NodePatch) => void;
}) {
  return (
    <section className="properties">
      <h3>{messages.properties}</h3>
      {node ? (
        <>
          {(['label', ...fields] as const).map((field) => (
            <label key={field}>
              {messages.fields[field]}
              <input
                value={node[field] ?? ''}
                onChange={(e) => onUpdate(node.id, { [field]: e.target.value })}
              />
            </label>
          ))}
          <label>
            {messages.fields.notes}
            <textarea
              rows={5}
              value={node.notes ?? ''}
              onChange={(e) => onUpdate(node.id, { notes: e.target.value })}
            />
          </label>
        </>
      ) : (
        <p>{messages.empty}</p>
      )}
    </section>
  );
}
