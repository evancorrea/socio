export interface Theme {
  id: string;
  label: string;
  swatch: string; // preview color for the picker
  vars: Record<string, string>;
}

export const THEMES: Theme[] = [
  {
    id: 'light',
    label: 'Light',
    swatch: '#f8f9fb',
    vars: {
      '--bg':           '#f8f9fb',
      '--surface':      '#ffffff',
      '--surface-2':    '#f1f3f5',
      '--border':       '#e5e7eb',
      '--text':         '#111827',
      '--text-muted':   '#6b7280',
      '--accent':       '#4361ee',
      '--accent-light': '#eef0fd',
      '--canvas-bg':    '#f0f2f5',
    },
  },
  {
    id: 'dark',
    label: 'Dark',
    swatch: '#0f1117',
    vars: {
      '--bg':           '#0f1117',
      '--surface':      '#1a1d27',
      '--surface-2':    '#23273a',
      '--border':       '#2e3347',
      '--text':         '#e2e8f0',
      '--text-muted':   '#94a3b8',
      '--accent':       '#818cf8',
      '--accent-light': '#1e1b4b',
      '--canvas-bg':    '#13161f',
    },
  },
  {
    id: 'dusk',
    label: 'Dusk',
    swatch: '#1e1b2e',
    vars: {
      '--bg':           '#1e1b2e',
      '--surface':      '#26223a',
      '--surface-2':    '#302b48',
      '--border':       '#3d3660',
      '--text':         '#e9d5ff',
      '--text-muted':   '#a78bfa',
      '--accent':       '#c084fc',
      '--accent-light': '#2e1b4e',
      '--canvas-bg':    '#181526',
    },
  },
  {
    id: 'sepia',
    label: 'Sepia',
    swatch: '#fdf6e3',
    vars: {
      '--bg':           '#fdf6e3',
      '--surface':      '#fffbf0',
      '--surface-2':    '#f5edd8',
      '--border':       '#e8d8b4',
      '--text':         '#3b2f1e',
      '--text-muted':   '#8b6f47',
      '--accent':       '#b45309',
      '--accent-light': '#fef3c7',
      '--canvas-bg':    '#f7eed6',
    },
  },
  {
    id: 'forest',
    label: 'Forest',
    swatch: '#0d1f16',
    vars: {
      '--bg':           '#0d1f16',
      '--surface':      '#132a1c',
      '--surface-2':    '#1a3826',
      '--border':       '#234d33',
      '--text':         '#d1fae5',
      '--text-muted':   '#6ee7b7',
      '--accent':       '#34d399',
      '--accent-light': '#064e3b',
      '--canvas-bg':    '#0a1a10',
    },
  },
];

const STORAGE_KEY = 'socio-theme';

export function loadTheme(): Theme {
  const saved = localStorage.getItem(STORAGE_KEY);
  return THEMES.find(t => t.id === saved) ?? THEMES[0];
}

export function applyTheme(theme: Theme) {
  const root = document.documentElement;
  for (const [key, val] of Object.entries(theme.vars)) {
    root.style.setProperty(key, val);
  }
  root.setAttribute('data-theme', theme.id);
  localStorage.setItem(STORAGE_KEY, theme.id);
}
