const THEME_KEY = 'pba_theme';
const RECENT_KEY = 'pba_recent_species';
const VIEW_MODE_KEY = 'pba_explore_view';

export type AtlasTheme = 'light' | 'dark';
export type ExploreViewMode = 'grid' | 'list';

export function getStoredTheme(): AtlasTheme {
  try {
    const saved = window.localStorage.getItem(THEME_KEY);
    if (saved === 'dark' || saved === 'light') return saved;
  } catch {
    // ignore storage access issues
  }
  return 'light';
}

export function setStoredTheme(theme: AtlasTheme): void {
  try {
    window.localStorage.setItem(THEME_KEY, theme);
  } catch {
    // ignore
  }
}

export function getStoredViewMode(): ExploreViewMode {
  try {
    const saved = window.localStorage.getItem(VIEW_MODE_KEY);
    if (saved === 'grid' || saved === 'list') return saved;
  } catch {
    // ignore
  }
  return 'grid';
}

export function setStoredViewMode(mode: ExploreViewMode): void {
  try {
    window.localStorage.setItem(VIEW_MODE_KEY, mode);
  } catch {
    // ignore
  }
}

export function getRecentSpeciesSlugs(): string[] {
  try {
    const raw = window.localStorage.getItem(RECENT_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function pushRecentSpeciesSlug(slug: string): void {
  try {
    const existing = getRecentSpeciesSlugs().filter((s) => s !== slug);
    const next = [slug, ...existing].slice(0, 6);
    window.localStorage.setItem(RECENT_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
}
