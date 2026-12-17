/* ------------------------------------------------------------------ */
/*  Theme mode — single source of truth shared by Settings > Appearance */
/*  and the global <ThemeSync /> component in App.tsx                   */
/* ------------------------------------------------------------------ */

export type ThemeMode = 'light' | 'dark' | 'system'

const THEME_KEY = 'fittrack-theme-mode'
const THEME_EVENT = 'fittrack:theme-change'

/** Read the saved theme mode (defaults to following the OS). */
export function getThemeMode(): ThemeMode {
  const saved = localStorage.getItem(THEME_KEY)
  return saved === 'light' || saved === 'dark' ? saved : 'system'
}

/** Apply a theme mode to <html> by toggling the `.dark` class. */
export function applyTheme(mode: ThemeMode): boolean {
  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches
  const isDark = mode === 'dark' || (mode === 'system' && prefersDark)
  document.documentElement.classList.toggle('dark', isDark)
  return isDark
}

/**
 * Persist a theme mode, apply it immediately and notify any listeners
 * (the global <ThemeSync /> component) so every page stays in sync.
 */
export function setThemeMode(mode: ThemeMode): void {
  localStorage.setItem(THEME_KEY, mode)
  applyTheme(mode)
  window.dispatchEvent(new Event(THEME_EVENT))
}

/** Subscribe to theme changes. Returns an unsubscribe function. */
export function onThemeChange(handler: () => void): () => void {
  window.addEventListener(THEME_EVENT, handler)
  return () => window.removeEventListener(THEME_EVENT, handler)
}
