import type { EditorViewModel } from '@asit/presenters';
import { useViewModel } from '../bindings/use-view-model';
import { messages } from '../i18n/messages.fr';
import { DiagramCanvas } from './diagram-canvas';
import { ExportMenu } from './export-menu';
import { MetaForm } from './meta-form';
import { PropertiesPanel } from './properties-panel';
import { ViewSwitcher } from './view-switcher';
export function EditorScreen({
  editor,
  onClose,
}: {
  editor: EditorViewModel;
  onClose: () => void;
}) {
  const state = useViewModel(editor);
  return (
    <div
      className="editor"
      onKeyDown={(e) => {
        if (
          e.key === 'Delete' &&
          !(
            e.target instanceof HTMLInputElement ||
            e.target instanceof HTMLTextAreaElement ||
            e.target instanceof HTMLSelectElement
          )
        )
          editor.deleteSelection();
      }}
    >
      <div className="toolbar">
        <button onClick={onClose}>
          <svg aria-hidden="true" viewBox="0 0 24 24">
            <path d="M15 5L8 12L15 19" />
          </svg>
          {messages.back}
        </button>
        <h2>{messages.screens.editor}</h2>
        <ViewSwitcher active={state.activeView} onChange={(view) => editor.setActiveView(view)} />
        <p className="save-status" role="status" data-status={state.saveStatus}>
          {messages.saveStatus[state.saveStatus]}
        </p>
        <button disabled={!state.canUndo} onClick={() => editor.undo()}>
          <svg aria-hidden="true" viewBox="0 0 24 24">
            <path d="M9 4L3 10L9 16M3 10H15Q21 10 21 20" />
          </svg>
          {messages.undo}
        </button>
        <button disabled={!state.canRedo} onClick={() => editor.redo()}>
          <svg aria-hidden="true" viewBox="0 0 24 24">
            <path d="M15 4L21 10L15 16M21 10H9Q3 10 3 20" />
          </svg>
          {messages.redo}
        </button>
        <ExportMenu state={state} onExport={(format) => void editor.exportActiveView(format)} />
      </div>
      {/* Un canevas par vue : chaque schéma garde son propre cadrage à l'ouverture. */}
      <DiagramCanvas key={state.activeView} editor={editor} state={state} />
      <div className="side">
        <PropertiesPanel state={state} editor={editor} />
        <MetaForm meta={state.meta} onUpdate={(patch) => editor.updateMeta(patch)} />
      </div>
    </div>
  );
}
