import { useState } from 'react';
import type { FormEvent } from 'react';
import TagInput from './TagInput';
import type { Tag, NodeListItem } from '../types';
import { PROPERTY_KEYS } from '../types';

const STRENGTH_LABELS: Record<number, string> = {
  1: 'Acquaintance', 2: 'Familiar', 3: 'Friendly', 4: 'Close', 5: 'Very close',
};

interface PendingConnection {
  targetId: number;
  targetName: string;
  strength: number;
  bidir: boolean;
}

interface Props {
  tags: Tag[];
  nodes: NodeListItem[];
  propOptions: Record<string, string[]>;
  onSubmit: (
    data: { name: string; notes: string; tags: string[]; properties: { key: string; value: string }[] },
    connections: { targetId: number; strength: number; bidir: boolean }[],
  ) => Promise<void>;
  onCancel: () => void;
}

export default function NodeForm({ tags, nodes, propOptions, onSubmit, onCancel }: Props) {
  const [name, setName] = useState('');
  const [notes, setNotes] = useState('');
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [propValues, setPropValues] = useState<Record<string, string>>(
    Object.fromEntries(PROPERTY_KEYS.map(p => [p.key, '']))
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const [connections, setConnections] = useState<PendingConnection[]>([]);
  const [pickingTarget, setPickingTarget] = useState(false);
  const [newTargetId, setNewTargetId] = useState('');
  const [newStrength, setNewStrength] = useState(3);
  const [newBidir, setNewBidir] = useState(false);

  const addConnection = () => {
    if (!newTargetId) return;
    const id = Number(newTargetId);
    const node = nodes.find(n => n.id === id);
    if (!node) return;
    setConnections(prev => [...prev, { targetId: id, targetName: node.name, strength: newStrength, bidir: newBidir }]);
    setPickingTarget(false);
    setNewTargetId('');
    setNewStrength(3);
    setNewBidir(false);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) { setError('Name is required.'); return; }
    setSubmitting(true);
    setError('');
    try {
      await onSubmit(
        {
          name: name.trim(),
          notes,
          tags: selectedTags,
          properties: PROPERTY_KEYS
            .filter(p => propValues[p.key].trim())
            .map(p => ({ key: p.key, value: propValues[p.key].trim() })),
        },
        connections.map(c => ({ targetId: c.targetId, strength: c.strength, bidir: c.bidir })),
      );
    } catch {
      setError('Failed to save. Please try again.');
      setSubmitting(false);
    }
  };

  return (
    <form className="panel-form" onSubmit={handleSubmit}>
      <h3>Add Person</h3>

      <label>Name *
        <input
          value={name}
          onChange={e => setName(e.target.value)}
          placeholder="Full name"
          autoFocus
        />
      </label>

      <label>Notes
        <textarea
          value={notes}
          onChange={e => setNotes(e.target.value)}
          placeholder="How you know them, context…"
          rows={3}
        />
      </label>

      <label>Tags
        <TagInput value={selectedTags} onChange={setSelectedTags} suggestions={tags} />
      </label>

      <div className="props-section">
        <span className="props-label">Properties</span>
        {PROPERTY_KEYS.map(p => (
          <label key={p.key} className="prop-field">
            {p.label}
            <input
              list={`prop-opts-${p.key}`}
              value={propValues[p.key]}
              onChange={e => setPropValues(prev => ({ ...prev, [p.key]: e.target.value }))}
              placeholder="Optional"
              autoComplete="off"
            />
            {propOptions[p.key]?.length > 0 && (
              <datalist id={`prop-opts-${p.key}`}>
                {propOptions[p.key].map(v => <option key={v} value={v} />)}
              </datalist>
            )}
          </label>
        ))}
      </div>

      <div className="props-section">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
          <span className="props-label">Connections</span>
          {!pickingTarget && nodes.length > 0 && (
            <button
              type="button"
              className="btn-ghost btn-sm"
              onClick={() => setPickingTarget(true)}
            >
              + Add
            </button>
          )}
        </div>

        {connections.map((c, i) => (
          <div key={c.targetId} className="edge-row" style={{ marginBottom: 4 }}>
            <span className="edge-target">{c.targetName}</span>
            <span className="strength-badge">{STRENGTH_LABELS[c.strength]}</span>
            {c.bidir && <span className="strength-badge">↔</span>}
            <button
              type="button"
              className="btn-danger-sm"
              onClick={() => setConnections(prev => prev.filter((_, j) => j !== i))}
            >
              ×
            </button>
          </div>
        ))}

        {pickingTarget && (() => {
          const taken = new Set(connections.map(c => c.targetId));
          const available = nodes.filter(n => !taken.has(n.id));
          return (
            <div className="inline-edge-form">
              <select
                value={newTargetId}
                onChange={e => setNewTargetId(e.target.value)}
                className="prop-filter-select"
                autoFocus
              >
                <option value="">Select person…</option>
                {available.map(n => <option key={n.id} value={n.id}>{n.name}</option>)}
              </select>
              <div className="quick-edge-strength-row">
                {[1, 2, 3, 4, 5].map(s => (
                  <button
                    key={s}
                    type="button"
                    className={`strength-btn${newStrength === s ? ' active' : ''}`}
                    onClick={() => setNewStrength(s)}
                  >
                    {s}
                  </button>
                ))}
              </div>
              <label className="bidir-toggle">
                <input
                  type="checkbox"
                  checked={newBidir}
                  onChange={e => setNewBidir(e.target.checked)}
                />
                Bi-directional
              </label>
              <div className="form-actions">
                <button type="button" className="btn-ghost btn-sm" onClick={() => setPickingTarget(false)}>Cancel</button>
                <button type="button" className="btn-primary" disabled={!newTargetId} onClick={addConnection}>Add</button>
              </div>
            </div>
          );
        })()}
      </div>

      {error && <p className="form-error">{error}</p>}

      <div className="form-actions">
        <button type="button" className="btn-ghost" onClick={onCancel}>Cancel</button>
        <button type="submit" className="btn-primary" disabled={submitting}>
          {submitting ? 'Saving…' : 'Add Person'}
        </button>
      </div>
    </form>
  );
}
