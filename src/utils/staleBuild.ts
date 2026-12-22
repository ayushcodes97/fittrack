const RELOAD_GUARD_KEY = 'fittrack-stale-build-reload'
const RELOAD_GUARD_WINDOW_MS = 15000

/**
 * Shared in-flight recovery so the global `vite:preloadError` handler and the
 * lazy route loader never race each other into a double reload / error screen.
 * While a recovery is running (or has been triggered), every caller observes
 * `true` and can keep its Suspense fallback up until the reload happens.
 */
let recoveryPromise: Promise<boolean> | null = null

/**
 * A new deployment replaces old hashed chunks. If a tab/PWA was opened before
 * the deploy, tapping a lazy-loaded route can try to import a chunk that no
 * longer exists. When that happens we drop the stale service worker + caches
 * (never localStorage, so user data is untouched) and reload once to pick up
 * the fresh build.
 */
export function recoverFromStaleBuild(): Promise<boolean> {
  if (typeof window === 'undefined') return Promise.resolve(false)
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return Promise.resolve(false)
  if (recoveryPromise) return recoveryPromise

  recoveryPromise = runRecovery()
  return recoveryPromise
}

async function runRecovery(): Promise<boolean> {
  let shouldReload = false
  try {
    const lastAttempt = Number(sessionStorage.getItem(RELOAD_GUARD_KEY) || '0')
    const guardActive = Number.isFinite(lastAttempt) && Date.now() - lastAttempt < RELOAD_GUARD_WINDOW_MS
    if (!guardActive) {
      sessionStorage.setItem(RELOAD_GUARD_KEY, String(Date.now()))
      shouldReload = true
    }
  } catch {
    // sessionStorage unavailable — continue with a single recovery attempt
    shouldReload = true
  }

  if (!shouldReload) {
    // A reload was already attempted very recently; let the caller surface the
    // error instead of looping. Allow a fresh attempt after the guard window.
    recoveryPromise = null
    return false
  }

  try {
    if ('serviceWorker' in navigator) {
      const registrations = await navigator.serviceWorker.getRegistrations()
      await Promise.all(registrations.map((registration) => registration.unregister().catch(() => false)))
    }
  } catch {
    // best effort
  }

  try {
    if ('caches' in window) {
      const keys = await caches.keys()
      await Promise.all(keys.map((key) => caches.delete(key).catch(() => false)))
    }
  } catch {
    // best effort
  }

  window.location.reload()
  return true
}
