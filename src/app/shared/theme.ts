/** Thème clair / sombre, commun à toutes les pages publiques. */
export interface Palette {
  name: string;
  primary: string;
  secondary: string;
  icon: string;
}

export const PALETTES: readonly Palette[] = [
  { name: 'Cyber',    primary: '#FF3B3B', secondary: '#7C3AED', icon: '🔴' },
  { name: 'Ocean',    primary: '#06B6D4', secondary: '#6366F1', icon: '🔵' },
  { name: 'Emerald',  primary: '#10B981', secondary: '#3B82F6', icon: '🟢' },
  { name: 'Sunset',   primary: '#F97316', secondary: '#EC4899', icon: '🟠' },
  { name: 'Gold',     primary: '#F59E0B', secondary: '#8B5CF6', icon: '🟡' },
];

const DARK_VARS = {
  '--bg': '#070B14',
  '--card-bg': '#0F172A',
  '--card-bg-2': '#1e293b',
  '--card-bg-3': '#090D1A',
  '--nav-bg': 'rgba(7,11,20,0.88)',
  '--text': '#FFFFFF',
  '--text-muted': '#CBD5E1',
  '--text-dim': '#94A3B8',
  '--border': 'rgba(255,255,255,0.06)',
  '--border-md': 'rgba(255,255,255,0.08)',
  '--border-light': 'rgba(255,255,255,0.12)',
  '--mobile-menu-bg': 'rgba(7,11,20,0.97)',
  '--input-bg': '#0F172A',
  '--shadow-color': 'rgba(0,0,0,0.4)',
};

const LIGHT_VARS = {
  '--bg': '#F8FAFC',
  '--card-bg': '#FFFFFF',
  '--card-bg-2': '#E2E8F0',
  '--card-bg-3': '#F1F5F9',
  '--nav-bg': 'rgba(248,250,252,0.92)',
  '--text': '#0F172A',
  '--text-muted': '#334155',
  '--text-dim': '#475569',
  '--border': 'rgba(0,0,0,0.07)',
  '--border-md': 'rgba(0,0,0,0.1)',
  '--border-light': 'rgba(0,0,0,0.15)',
  '--mobile-menu-bg': 'rgba(248,250,252,0.98)',
  '--input-bg': '#F8FAFC',
  '--shadow-color': 'rgba(0,0,0,0.1)',
};

export function applyThemeVars(isDark: boolean, palette: Palette): void {
  const root = document.documentElement;
  Object.entries(isDark ? DARK_VARS : LIGHT_VARS).forEach(([k, v]) => root.style.setProperty(k, v));
  root.style.setProperty('--red', palette.primary);
  root.style.setProperty('--violet', palette.secondary);
  root.setAttribute('data-theme', isDark ? 'dark' : 'light');
}

/** Choix enregistré par le visiteur ; isDark vaut null s'il n'a encore rien choisi. */
export function readSavedTheme(): { isDark: boolean | null; paletteIndex: number } {
  const dark = localStorage.getItem('kt-theme-dark');
  const index = parseInt(localStorage.getItem('kt-theme-palette') || '0', 10);
  return { isDark: dark === null ? null : dark === 'true', paletteIndex: PALETTES[index] ? index : 0 };
}

/** Pour les pages sans sélecteur de thème : choix du visiteur, sinon réglages de l'admin. */
export function applySavedTheme(settings?: any): void {
  const { isDark, paletteIndex } = readSavedTheme();
  const palette = { ...PALETTES[paletteIndex] };
  if (settings?.colors?.primary) palette.primary = settings.colors.primary;
  if (settings?.colors?.secondary) palette.secondary = settings.colors.secondary;
  applyThemeVars(isDark ?? settings?.display?.darkMode ?? true, palette);
}
