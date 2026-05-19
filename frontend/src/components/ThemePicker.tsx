import { useEffect, useRef, useState } from 'react';
import { THEMES, type Theme } from '../themes';

interface Props {
  current: Theme;
  onChange: (theme: Theme) => void;
}

export default function ThemePicker({ current, onChange }: Props) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [open]);

  return (
    <div className="theme-picker" ref={ref}>
      <button
        className="theme-trigger"
        onClick={() => setOpen(o => !o)}
        title="Change theme"
        aria-label="Change theme"
      >
        <span className="theme-swatch-sm" style={{ background: current.swatch }} />
      </button>

      {open && (
        <div className="theme-popover">
          <p className="theme-popover-label">Theme</p>
          {THEMES.map(t => (
            <button
              key={t.id}
              className={`theme-option${current.id === t.id ? ' active' : ''}`}
              onClick={() => { onChange(t); setOpen(false); }}
            >
              <span className="theme-swatch" style={{ background: t.swatch }} />
              <span className="theme-name">{t.label}</span>
              {current.id === t.id && <span className="theme-check">✓</span>}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
