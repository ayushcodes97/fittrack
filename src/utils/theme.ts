/* ------------------------------------------------------------------ */
/*  Theme mode — single source of truth shared by Settings > Appearance */
/*  and the global <ThemeSync /> component in App.tsx                   */
/* ------------------------------------------------------------------ */

export type ThemeMode = 'light' | 'dark' | 'system'

const THEME_KEY = 'fittrack-theme-mode'
const THEME_EVENT = 'fittrack:theme-change'

/** Canvas colors — keep in sync with --color-bg in index.css and index.html. */
export const THEME_BACKDROP: Record<'light' | 'dark', string> = {
  light: '#f3f6f1',
  dark: '#000000',
}

/** Read the saved theme mode (defaults to following the OS). */
export function getThemeMode(): ThemeMode {
  const saved = localStorage.getItem(THEME_KEY)
  return saved === 'light' || saved === 'dark' ? saved : 'system'
}

/** Apply a theme mode to <html> by toggling the `.dark` class. */
export function applyTheme(mode: ThemeMode): boolean {
  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches
  const isDark = mode === 'dark' || (mode === 'system' && prefersDark)
  const root = document.documentElement
  root.classList.toggle('dark', isDark)
  // Theme tokens are the single source of truth. Clear any stale inline
  // accent values left by an older custom-accent build.
  root.style.removeProperty('--color-accent')
  root.style.removeProperty('--color-accent-dim')
  root.style.removeProperty('--color-accent-ink')
  root.style.removeProperty('--color-accent-alt')
  // Let the browser pick dark UA controls (form fields, scrollbars, system bars
  // where supported) and keep the address-bar / status-bar theme color in sync.
  root.style.colorScheme = isDark ? 'dark' : 'light'
  const themeColor = isDark ? THEME_BACKDROP.dark : THEME_BACKDROP.light
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', themeColor)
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
