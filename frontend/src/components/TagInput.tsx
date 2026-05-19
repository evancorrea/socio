import { useState, useRef } from 'react';
import type { KeyboardEvent } from 'react';
import type { Tag } from '../types';

interface Props {
  value: string[];
  onChange: (tags: string[]) => void;
  suggestions: Tag[];
}

export default function TagInput({ value, onChange, suggestions }: Props) {
  const [input, setInput] = useState('');
  const [open, setOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const filtered = input.trim()
    ? suggestions.filter(
        t => t.name.toLowerCase().includes(input.toLowerCase()) && !value.includes(t.name)
      )
    : [];

  const add = (tag: string) => {
    const trimmed = tag.trim();
    if (!trimmed || value.includes(trimmed)) return;
    onChange([...value, trimmed]);
    setInput('');
    setOpen(false);
  };

  const remove = (tag: string) => onChange(value.filter(t => t !== tag));

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      add(input);
    } else if (e.key === 'Backspace' && !input && value.length) {
      remove(value[value.length - 1]);
    }
  };

  return (
    <div className="tag-input-root">
      <div className="tag-input-box" onClick={() => inputRef.current?.focus()}>
        {value.map(tag => (
          <span key={tag} className="tag-chip">
            {tag}
            <button type="button" onClick={() => remove(tag)}>×</button>
          </span>
        ))}
        <input
          ref={inputRef}
          value={input}
          onChange={e => { setInput(e.target.value); setOpen(true); }}
          onKeyDown={onKeyDown}
          onBlur={() => setTimeout(() => setOpen(false), 120)}
          placeholder={value.length === 0 ? 'Add tags…' : ''}
        />
      </div>
      {open && filtered.length > 0 && (
        <ul className="tag-suggestions">
          {filtered.slice(0, 6).map(t => (
            <li key={t.id} onMouseDown={() => add(t.name)}>
              {t.name}
              <span className="usage">{t.usage_count}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
