import type { EditorViewModel } from '@asit/presenters';
import { useViewModel } from '../bindings/use-view-model';
import { messages } from '../i18n/messages.fr';
import { DiagramCanvas } from './diagram-canvas';
import { PropertiesPanel } from './properties-panel';
export function EditorScreen({ editor }: { editor: EditorViewModel }) {
  const state = useViewModel(editor);
  return (
    <div
      className="editor"
      onKeyDown={(e) => {
        if (
          e.key === 'Delete' &&
          !(e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement)
        )
          editor.deleteSelection();
      }}
    >
      <div className="toolbar">
        <h2>{messages.screens.editor}</h2>
        <span>{messages.views[state.activeView]}</span>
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
      </div>
      <DiagramCanvas editor={editor} state={state} />
      <PropertiesPanel
        node={state.selectedNode}
        fields={state.fields}
        onUpdate={(id, patch) => editor.updateNode(id, patch)}
      />
    </div>
  );
}
