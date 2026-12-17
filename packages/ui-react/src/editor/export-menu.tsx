import type { EditorSnapshot, ExportFormat } from '@asit/presenters';
import { messages } from '../i18n/messages.fr';

const formats = ['svg', 'png'] as const satisfies readonly ExportFormat[];

type ExportState = Pick<EditorSnapshot, 'exportStatus' | 'exportError' | 'exportedFileName'>;

function statusMessage({ exportStatus, exportError, exportedFileName }: ExportState): string {
  if (exportStatus === 'exporting') return messages.exports.exporting;
  if (exportStatus === 'done' && exportedFileName) return messages.exports.done(exportedFileName);
  if (exportStatus === 'error' && exportError) return messages.exports.errors[exportError];
  return '';
}

/** Boutons d'export de la vue active et message de résultat, dans la barre d'outils de l'éditeur. */
export function ExportMenu({
  state,
  onExport,
}: {
  state: ExportState;
  onExport: (format: ExportFormat) => void;
}) {
  const message = statusMessage(state);
  return (
    <div className="export-menu" role="group" aria-label={messages.exports.label}>
      {formats.map((format) => (
        <button
          key={format}
          disabled={state.exportStatus === 'exporting'}
          onClick={() => onExport(format)}
        >
          <svg aria-hidden="true" viewBox="0 0 24 24">
            <path d="M12 4V15M7 10L12 15L17 10M5 20H19" />
          </svg>
          {messages.exports.formats[format]}
        </button>
      ))}
      {state.exportStatus === 'error' ? (
        <p className="export-status" role="alert" data-status="error">
          {message}
        </p>
      ) : (
        <p className="export-status" aria-live="polite" data-status={state.exportStatus}>
          {message}
        </p>
      )}
    </div>
  );
}
