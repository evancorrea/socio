import { useEffect, useState } from 'react';
import { api } from '../api/client';
import TagInput from './TagInput';
import { PROPERTY_KEYS } from '../types';
import type { NodeDetail as NodeDetailType, Edge, NodeListItem, Tag } from '../types';

interface Props {
  nodeId: number;
  edges: Edge[];
  nodes: NodeListItem[];
  tags: Tag[];
  onDelete: (id: number) => void;
  onDeleteEdge: (id: number) => void;
  onUpdateEdge: (id: number, strength: number) => void;
  onAddEdge: (data: { source_id: number; target_id: number; strength: number }) => Promise<void>;
  onUpdate: () => void;
  onClose: () => void;
}

const STRENGTH_LABELS: Record<number, string> = {
  1: 'Acquaintance', 2: 'Familiar', 3: 'Friendly', 4: 'Close', 5: 'Very close',
};

export default function NodeDetail({ nodeId, edges, nodes, tags, onDelete, onDeleteEdge, onUpdateEdge, onAddEdge, onUpdate, onClose }: Props) {
  const [node, setNode] = useState<NodeDetailType | null>(null);
  const [loading, setLoading] = useState(true);

  // Edit state
  const [editing, setEditing] = useState(false);
  const [editName, setEditName] = useState('');
  const [editNotes, setEditNotes] = useState('');
  const [editTags, setEditTags] = useState<string[]>([]);
  const [editProps, setEditProps] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  // Add connection state
  const [addingEdge, setAddingEdge] = useState(false);
  const [newEdgeTargetId, setNewEdgeTargetId] = useState('');
  const [newEdgeStrength, setNewEdgeStrength] = useState(3);
  const [newEdgeBidir, setNewEdgeBidir] = useState(false);
  const [addEdgeError, setAddEdgeError] = useState('');

  const reload = () => {
    api.getNode(nodeId).then(n => { setNode(n); setLoading(false); });
  };

  useEffect(() => {
    setLoading(true);
    setEditing(false);
    reload();
  }, [nodeId]); // eslint-disable-line react-hooks/exhaustive-deps

  const startEdit = () => {
    if (!node) return;
    setEditName(node.name);
    setEditNotes(node.notes ?? '');
    setEditTags([...node.tags]);
    const props: Record<string, string> = {};
    for (const { key } of PROPERTY_KEYS) props[key] = '';
    for (const p of node.properties) props[p.key] = p.value;
    setEditProps(props);
    setEditing(true);
  };

  const cancelEdit = () => setEditing(false);

  const saveEdit = async () => {
    if (!editName.trim()) return;
    setSaving(true);
    await api.updateNode(nodeId, {
      name: editName.trim(),
      notes: editNotes.trim() || undefined,
      tags: editTags,
      properties: PROPERTY_KEYS.filter(p => editProps[p.key]?.trim()).map(p => ({ key: p.key, value: editProps[p.key].trim() })),
    });
    setSaving(false);
    setEditing(false);
    reload();
    onUpdate();
  };

  const outgoing = edges.filter(e => e.source_id === nodeId);
  const incoming = edges.filter(e => e.target_id === nodeId);

  if (loading) return <div className="detail-panel"><p className="muted">Loading…</p></div>;
  if (!node) return null;

  return (
    <div className="detail-panel">
      <div className="detail-header">
        {editing ? (
          <input
            className="detail-name-input"
            value={editName}
            onChange={e => setEditName(e.target.value)}
            autoFocus
          />
        ) : (
          <h2>{node.name}</h2>
        )}
        <div style={{ display: 'flex', gap: 4 }}>
          {!editing && <button className="btn-icon" onClick={startEdit} title="Edit">✎</button>}
          <button className="btn-icon close-btn" onClick={onClose}>×</button>
        </div>
      </div>

      {editing ? (
        <>
          <div className="detail-section">
            <label className="detail-field-label">Notes</label>
            <textarea
              className="detail-textarea"
              value={editNotes}
              onChange={e => setEditNotes(e.target.value)}
              rows={3}
              placeholder="Add notes…"
            />
          </div>

          <div className="detail-section">
            <label className="detail-field-label">Tags</label>
            <TagInput value={editTags} onChange={setEditTags} suggestions={tags} />
          </div>

          <div className="detail-section">
            <label className="detail-field-label">Properties</label>
            {PROPERTY_KEYS.map(p => (
              <label key={p.key} className="prop-field" style={{ marginBottom: 6 }}>
                {p.label}
                <input
                  value={editProps[p.key] ?? ''}
                  onChange={e => setEditProps(prev => ({ ...prev, [p.key]: e.target.value }))}
                  placeholder={`Add ${p.label.toLowerCase()}…`}
                />
              </label>
            ))}
          </div>

          <div className="form-actions">
            <button className="btn-ghost" onClick={cancelEdit}>Cancel</button>
            <button className="btn-primary" onClick={saveEdit} disabled={saving || !editName.trim()}>
              {saving ? 'Saving…' : 'Save'}
            </button>
          </div>
        </>
      ) : (
        <>
          {node.notes && <p className="detail-notes">{node.notes}</p>}

          {node.tags.length > 0 && (
            <div className="detail-tags">
              {node.tags.map(t => <span key={t} className="tag-chip small">{t}</span>)}
            </div>
          )}

          {node.properties.length > 0 && (
            <div className="detail-section">
              <h4>Properties</h4>
              <dl className="prop-list">
                {node.properties.map(p => (
                  <div key={p.key} className="prop-entry">
                    <dt>{p.key}</dt>
                    <dd>{p.value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}
        </>
      )}

      {!editing && (
        <>
          <div className="detail-section">
            <h4 style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              Connections
              {!addingEdge && (
                <button className="btn-ghost btn-sm" onClick={() => { setAddingEdge(true); setNewEdgeTargetId(''); setNewEdgeStrength(3); setNewEdgeBidir(false); setAddEdgeError(''); }}>
                  + Add
                </button>
              )}
            </h4>

            {addingEdge && (() => {
              const alreadyConnected = new Set(outgoing.map(e => e.target_id));
              const available = nodes.filter(n => n.id !== nodeId && !alreadyConnected.has(n.id));
              return (
                <div className="inline-edge-form">
                  <select
                    value={newEdgeTargetId}
                    onChange={e => setNewEdgeTargetId(e.target.value)}
                    className="prop-filter-select"
                  >
                    <option value="">Select person…</option>
                    {available.map(n => <option key={n.id} value={n.id}>{n.name}</option>)}
                  </select>
                  <div className="quick-edge-strength-row">
                    {[1, 2, 3, 4, 5].map(s => (
                      <button
                        key={s}
                        className={`strength-btn${newEdgeStrength === s ? ' active' : ''}`}
                        onClick={() => setNewEdgeStrength(s)}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                  <label className="bidir-toggle">
                    <input
                      type="checkbox"
                      checked={newEdgeBidir}
                      onChange={e => setNewEdgeBidir(e.target.checked)}
                    />
                    Bi-directional
                  </label>
                  {addEdgeError && <p className="form-error">{addEdgeError}</p>}
                  <div className="form-actions">
                    <button className="btn-ghost btn-sm" onClick={() => setAddingEdge(false)}>Cancel</button>
                    <button
                      className="btn-primary"
                      disabled={!newEdgeTargetId}
                      onClick={async () => {
                        setAddEdgeError('');
                        const tgt = Number(newEdgeTargetId);
                        try {
                          await onAddEdge({ source_id: nodeId, target_id: tgt, strength: newEdgeStrength });
                          if (newEdgeBidir) {
                            try {
                              await onAddEdge({ source_id: tgt, target_id: nodeId, strength: newEdgeStrength });
                            } catch {
                              // reverse direction already exists — that's fine
                            }
                          }
                          setAddingEdge(false);
                        } catch {
                          setAddEdgeError('Connection already exists.');
                        }
                      }}
                    >
                      Add
                    </button>
                  </div>
                </div>
              );
            })()}

            {outgoing.length > 0 && (
              <ul className="edge-list">
                {outgoing.map(e => (
                  <li key={e.id}>
                    <div className="edge-row">
                      <span className="edge-target">{e.target_name}</span>
                      <span className="strength-badge">{STRENGTH_LABELS[e.strength]}</span>
                    </div>
                    <div className="edge-controls">
                      <input
                        type="range" min={1} max={5} defaultValue={e.strength}
                        onMouseUp={ev => onUpdateEdge(e.id, Number((ev.target as HTMLInputElement).value))}
                        className="strength-slider mini"
                      />
                      <button className="btn-danger-sm" onClick={() => onDeleteEdge(e.id)}>remove</button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
            {outgoing.length === 0 && !addingEdge && <p className="muted small">No outgoing connections.</p>}
          </div>

          {incoming.length > 0 && (
            <div className="detail-section">
              <h4>Connections to {node.name}</h4>
              <ul className="edge-list incoming">
                {incoming.map(e => (
                  <li key={e.id}>
                    <span className="edge-target">{e.source_name}</span>
                    <span className="strength-badge">{STRENGTH_LABELS[e.strength]}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="detail-footer">
            <button
              className="btn-danger"
              onClick={() => { if (confirm(`Remove ${node.name} from your graph?`)) onDelete(nodeId); }}
            >
              Remove person
            </button>
          </div>
        </>
      )}
    </div>
  );
}
