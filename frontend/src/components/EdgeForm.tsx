import { useState } from 'react';
import type { FormEvent } from 'react';
import type { NodeListItem } from '../types';

interface Props {
  nodes: NodeListItem[];
  onSubmit: (data: { source_id: number; target_id: number; strength: number }) => Promise<void>;
  onCancel: () => void;
}

const STRENGTH_LABELS: Record<number, string> = {
  1: 'Acquaintance',
  2: 'Familiar',
  3: 'Friendly',
  4: 'Close',
  5: 'Very close',
};

export default function EdgeForm({ nodes, onSubmit, onCancel }: Props) {
  const [sourceId, setSourceId] = useState('');
  const [targetId, setTargetId] = useState('');
  const [strength, setStrength] = useState(3);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const swap = () => { setSourceId(targetId); setTargetId(sourceId); };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!sourceId || !targetId) { setError('Select both people.'); return; }
    if (sourceId === targetId) { setError('Source and target must differ.'); return; }
    setSubmitting(true);
    setError('');
    try {
      await onSubmit({ source_id: Number(sourceId), target_id: Number(targetId), strength });
    } catch (err: unknown) {
      const response = typeof err === 'object' && err !== null && 'response' in err
        ? (err as { response?: { data?: { error?: unknown } } }).response
        : undefined;
      setError(typeof response?.data?.error === 'string' ? response.data.error : 'Failed to save.');
      setSubmitting(false);
    }
  };

  return (
    <form className="panel-form" onSubmit={handleSubmit}>
      <h3>Add Connection</h3>

      <label>From
        <select value={sourceId} onChange={e => setSourceId(e.target.value)}>
          <option value="">— select person —</option>
          {nodes.map(n => (
            <option key={n.id} value={n.id}>{n.name}</option>
          ))}
        </select>
      </label>

      <div className="swap-row">
        <button type="button" className="btn-ghost btn-sm" onClick={swap}>⇅ swap</button>
      </div>

      <label>To
        <select value={targetId} onChange={e => setTargetId(e.target.value)}>
          <option value="">— select person —</option>
          {nodes.map(n => (
            <option key={n.id} value={n.id}>{n.name}</option>
          ))}
        </select>
      </label>

      <label>
        Strength — <strong>{STRENGTH_LABELS[strength]}</strong>
        <input
          type="range"
          min={1}
          max={5}
          value={strength}
          onChange={e => setStrength(Number(e.target.value))}
          className="strength-slider"
        />
        <div className="slider-ticks">
          {[1, 2, 3, 4, 5].map(v => (
            <span key={v} className={strength === v ? 'active' : ''}>{v}</span>
          ))}
        </div>
      </label>

      {error && <p className="form-error">{error}</p>}

      <div className="form-actions">
        <button type="button" className="btn-ghost" onClick={onCancel}>Cancel</button>
        <button type="submit" className="btn-primary" disabled={submitting}>
          {submitting ? 'Saving…' : 'Add Connection'}
        </button>
      </div>
    </form>
  );
}
