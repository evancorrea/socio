import { useState, FormEvent } from 'react';
import TagInput from './TagInput';
import type { Tag } from '../types';
import { PROPERTY_KEYS } from '../types';

interface Props {
  tags: Tag[];
  propOptions: Record<string, string[]>;
  onSubmit: (data: {
    name: string;
    notes: string;
    tags: string[];
    properties: { key: string; value: string }[];
  }) => Promise<void>;
  onCancel: () => void;
}

export default function NodeForm({ tags, propOptions, onSubmit, onCancel }: Props) {
  const [name, setName] = useState('');
  const [notes, setNotes] = useState('');
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [propValues, setPropValues] = useState<Record<string, string>>(
    Object.fromEntries(PROPERTY_KEYS.map(p => [p.key, '']))
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) { setError('Name is required.'); return; }
    setSubmitting(true);
    setError('');
    try {
      await onSubmit({
        name: name.trim(),
        notes,
        tags: selectedTags,
        properties: PROPERTY_KEYS
          .filter(p => propValues[p.key].trim())
          .map(p => ({ key: p.key, value: propValues[p.key].trim() })),
      });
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
