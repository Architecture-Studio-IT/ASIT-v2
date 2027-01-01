import type { EditorSnapshot, NodePatch, EditorViewModel } from '@asit/presenters';
import { messages } from '../i18n/messages.fr';
import { ArrangePanel } from './arrange-panel';
import { Missing } from './link-edge';
export function PropertiesPanel({
  state,
  editor,
}: {
  state: EditorSnapshot;
  editor: EditorViewModel;
}) {
  const id = state.selection.length === 1 ? state.selection[0] : undefined;
  const link = state.links.find((l) => l.id === id);
  const zone = state.zones.find((z) => z.id === id);
  const node = state.selectedNode;
  const memberships = node
    ? state.zones.filter((z) => state.nodeZones[node.id]?.includes(z.id))
    : [];
  const styles = state.activeView === 'functional' ? messages.flowStyles : messages.styles;
  return (
    <section className="properties" aria-label={messages.properties}>
      <h3>{messages.properties}</h3>
      {link ? (
        <>
          {(['protocol', 'port', 'bandwidth'] as const).map((field) => (
            <label key={field}>
              {messages.fields[field]}
              <input
                inputMode={field === 'port' ? 'numeric' : 'text'}
                value={link[field] ?? ''}
                onChange={(e) => editor.updateLink(link.id, { [field]: e.target.value })}
              />
            </label>
          ))}
          {(['direction', 'style'] as const).map((field) => (
            <label key={field}>
              {messages.fields[field]}
              <select
                value={link[field]}
                onChange={(e) => editor.updateLink(link.id, { [field]: e.target.value })}
              >
                {Object.entries(field === 'direction' ? messages.directions : styles).map(
                  ([key, text]) => (
                    <option key={key} value={key}>
                      {text}
                    </option>
                  ),
                )}
              </select>
            </label>
          ))}
          <h4 id="link-route">{messages.waypoints.title}</h4>
          <div className="route" role="group" aria-labelledby="link-route">
            <button onClick={() => editor.insertWaypoint(link.id)}>{messages.waypoints.add}</button>
            <button disabled={!link.waypoints} onClick={() => editor.resetWaypoints(link.id)}>
              {messages.waypoints.reset}
            </button>
          </div>
          {state.completeness.linksWithoutDirection.includes(link.id) && (
            <p>
              <Missing text={messages.missingDirection} />
            </p>
          )}
        </>
      ) : zone ? (
        <>
          <label>
            {messages.fields.label}
            <input
              value={zone.label}
              onChange={(e) => editor.updateZone(zone.id, { label: e.target.value })}
            />
          </label>
          <label>
            {messages.fields.vlanId}
            <input
              inputMode="numeric"
              value={zone.vlanId ?? ''}
              onChange={(e) => {
                const value = e.target.value;
                if (/^\d{0,4}$/.test(value)) editor.updateZone(zone.id, { vlanId: Number(value) });
              }}
            />
          </label>
          <label>
            {messages.fields.cidr}
            <input
              value={zone.cidr ?? ''}
              onChange={(e) => editor.updateZone(zone.id, { cidr: e.target.value })}
            />
          </label>
        </>
      ) : node ? (
        <>
          <NodeFields
            node={node}
            fields={state.fields}
            onUpdate={(key, patch) => editor.updateNode(key, patch)}
          />
          {node.type === 'application' && (
            <label>
              {messages.hosting.hostedOn}
              <select
                value={state.hostedBy[node.id] ?? ''}
                onChange={(e) => editor.setHosting(node.id, e.target.value || null)}
              >
                <option value="">{messages.hosting.noServer}</option>
                {state.servers.map((server) => (
                  <option key={server.id} value={server.id}>
                    {server.label}
                  </option>
                ))}
              </select>
            </label>
          )}
          {node.type === 'server' && (
            <HostedApplications
              names={(state.hosts[node.id] ?? []).map(
                (id) => state.applications.find((app) => app.id === id)?.label ?? id,
              )}
            />
          )}
          {memberships.length > 0 && (
            <>
              <h4>{messages.zones}</h4>
              {memberships.map((z) => (
                <p key={z.id}>{z.label}</p>
              ))}
            </>
          )}
        </>
      ) : (
        <>
          <p>
            {state.selection.length > 1
              ? messages.multiSelection(state.selection.length)
              : messages.empty}
          </p>
          {state.canAlign && <ArrangePanel state={state} editor={editor} />}
        </>
      )}
    </section>
  );
}
function HostedApplications({ names }: { names: readonly string[] }) {
  return (
    <>
      <h4 id="hosted-applications">{messages.hosting.hosts}</h4>
      {names.length ? (
        <ul className="hosted" aria-labelledby="hosted-applications">
          {names.map((name, index) => (
            <li key={index}>{name}</li>
          ))}
        </ul>
      ) : (
        <p>{messages.hosting.noApplication}</p>
      )}
    </>
  );
}
export function NodeFields({
  node,
  fields,
  onUpdate,
}: {
  node: EditorSnapshot['nodes'][number];
  fields: EditorSnapshot['fields'];
  onUpdate: (id: string, patch: NodePatch) => void;
}) {
  return (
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
  );
}
