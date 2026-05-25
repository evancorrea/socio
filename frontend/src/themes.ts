export interface Theme {
  id: string;
  label: string;
  swatch: string; // preview color for the picker
  vars: Record<string, string>;
}

export const THEMES: Theme[] = [
  {
    id: 'nebula',
    label: 'Nebula',
    swatch: '#080b16',
    vars: {
      '--bg':           '#080b16',
      '--surface':      '#0f1424',
      '--surface-2':    '#151b2f',
      '--border':       '#263253',
      '--text':         '#f8fbff',
      '--text-muted':   '#c3cce0',
      '--accent':       '#8b5cf6',
      '--accent-2':     '#38bdf8',
      '--accent-light': '#211a42',
      '--canvas-bg':    '#060912',
    },
  },
  {
    id: 'dark',
    label: 'Midnight',
    swatch: '#0a1020',
    vars: {
      '--bg':           '#0a1020',
      '--surface':      '#10192e',
      '--surface-2':    '#17233e',
      '--border':       '#28385f',
      '--text':         '#eef5ff',
      '--text-muted':   '#c5d2e8',
      '--accent':       '#6366f1',
      '--accent-2':     '#22d3ee',
      '--accent-light': '#1d2550',
      '--canvas-bg':    '#070c18',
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
      '--text-muted':   '#d4c4f7',
      '--accent':       '#c084fc',
      '--accent-2':     '#60a5fa',
      '--accent-light': '#2e1b4e',
      '--canvas-bg':    '#181526',
    },
  },
  {
    id: 'pulse',
    label: 'Pulse',
    swatch: '#111827',
    vars: {
      '--bg':           '#111827',
      '--surface':      '#172036',
      '--surface-2':    '#1f2a44',
      '--border':       '#33446d',
      '--text':         '#f9fafb',
      '--text-muted':   '#c9d3e8',
      '--accent':       '#7c3aed',
      '--accent-2':     '#0ea5e9',
      '--accent-light': '#251a45',
      '--canvas-bg':    '#0b1120',
    },
  },
  {
    id: 'electric',
    label: 'Electric',
    swatch: '#08111f',
    vars: {
      '--bg':           '#08111f',
      '--surface':      '#0d1a2d',
      '--surface-2':    '#13243b',
      '--border':       '#21476a',
      '--text':         '#f0f9ff',
      '--text-muted':   '#bfd7ee',
      '--accent':       '#2563eb',
      '--accent-2':     '#c084fc',
      '--accent-light': '#102755',
      '--canvas-bg':    '#050b14',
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
