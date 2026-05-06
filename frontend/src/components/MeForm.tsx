import { useState, useEffect, FormEvent } from 'react';
import TagInput from './TagInput';
import type { MeNode, Tag } from '../types';
import { PROPERTY_KEYS } from '../types';

interface Props {
  me: MeNode | null;
  tags: Tag[];
  propOptions: Record<string, string[]>;
  onSave: (data: { name: string; notes: string; tags: string[]; properties: { key: string; value: string }[] }) => Promise<void>;
}

function propsToRecord(props: { key: string; value: string }[]): Record<string, string> {
  return Object.fromEntries(props.map(p => [p.key, p.value]));
}

export default function MeForm({ me, tags, propOptions, onSave }: Props) {
  const [name, setName] = useState(me?.name ?? '');
  const [notes, setNotes] = useState(me?.notes ?? '');
  const [selectedTags, setSelectedTags] = useState<string[]>(me?.tags ?? []);
  const [propValues, setPropValues] = useState<Record<string, string>>(
    me ? propsToRecord(me.properties) : Object.fromEntries(PROPERTY_KEYS.map(p => [p.key, '']))
  );
  const [submitting, setSubmitting] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (me) {
      setName(me.name);
      setNotes(me.notes ?? '');
      setSelectedTags(me.tags);
      setPropValues({
        ...Object.fromEntries(PROPERTY_KEYS.map(p => [p.key, ''])),
        ...propsToRecord(me.properties),
      });
    }
  }, [me]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) { setError('Name is required.'); return; }
    setSubmitting(true);
    setError('');
    setSaved(false);
    try {
      await onSave({
        name: name.trim(),
        notes,
        tags: selectedTags,
        properties: PROPERTY_KEYS
          .filter(p => propValues[p.key]?.trim())
          .map(p => ({ key: p.key, value: propValues[p.key].trim() })),
      });
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch {
      setError('Failed to save. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form className="panel-form" onSubmit={handleSubmit}>
      <div className="me-header">
        <div className="me-avatar">{name ? name[0].toUpperCase() : '?'}</div>
        <div>
          <h3>Your profile</h3>
          <p className="muted small">Your node in the graph — the perspective everything else is relative to.</p>
        </div>
      </div>

      <label>Name *
        <input
          value={name}
          onChange={e => setName(e.target.value)}
          placeholder="Your name"
          autoFocus={!me}
        />
      </label>

      <label>Notes
        <textarea
          value={notes}
          onChange={e => setNotes(e.target.value)}
          placeholder="Anything about yourself…"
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
              list={`me-prop-opts-${p.key}`}
              value={propValues[p.key] ?? ''}
              onChange={e => setPropValues(prev => ({ ...prev, [p.key]: e.target.value }))}
              placeholder="Optional"
              autoComplete="off"
            />
            {propOptions[p.key]?.length > 0 && (
              <datalist id={`me-prop-opts-${p.key}`}>
                {propOptions[p.key].map(v => <option key={v} value={v} />)}
              </datalist>
            )}
          </label>
        ))}
      </div>

      {error && <p className="form-error">{error}</p>}

      <div className="form-actions">
        <button type="submit" className="btn-primary" disabled={submitting}>
          {submitting ? 'Saving…' : saved ? '✓ Saved' : me ? 'Save changes' : 'Create my node'}
        </button>
      </div>
    </form>
  );
}
