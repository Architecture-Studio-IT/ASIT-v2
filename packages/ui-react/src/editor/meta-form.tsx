import type { EditorSnapshot, MetaPatch } from '@asit/presenters';
import { messages } from '../i18n/messages.fr';

const fields = ['title', 'version', 'author'] as const;

export function MetaForm({
  meta,
  onUpdate,
}: {
  meta: EditorSnapshot['meta'];
  onUpdate: (patch: MetaPatch) => void;
}) {
  return (
    <section className="properties" aria-labelledby="meta-form-title">
      <h3 id="meta-form-title">{messages.meta.title}</h3>
      {fields.map((field) => (
        <label key={field}>
          {messages.meta.fields[field]}
          <input
            value={meta[field]}
            onChange={(event) => onUpdate({ [field]: event.target.value })}
          />
        </label>
      ))}
    </section>
  );
}
