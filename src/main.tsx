import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { registerSW } from 'virtual:pwa-register'
import './index.css'
import App from './App'
import ErrorBoundary from './components/ErrorBoundary'
import { AppProvider } from './store/AppContext'
import { recoverFromStaleBuild } from './utils/staleBuild'

// Catch chunk preload failures from a stale build before React renders them.
// Do NOT preventDefault(): Vite turns a prevented preload error into a
// resolved `undefined` module, which makes React.lazy throw a confusing
// "reading 'default'" error. Letting the import reject lets `lazyPage` catch
// it and hold the Suspense fallback while the app reloads.
window.addEventListener('vite:preloadError', () => {
  void recoverFromStaleBuild()
})

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <BrowserRouter>
        <AppProvider>
          <App />
        </AppProvider>
      </BrowserRouter>
    </ErrorBoundary>
  </StrictMode>,
)

// Register the generated service worker in production. `autoUpdate` reloads
// the page once a new deployment's worker takes over, and periodic update
// checks keep long-lived installed PWAs from staying on an old build.
if (import.meta.env.PROD) {
  registerSW({
    immediate: true,
    onRegisteredSW(_swUrl, registration) {
      if (!registration) return
      const checkForUpdate = () => {
        if (document.visibilityState === 'visible') void registration.update()
      }
      window.setInterval(checkForUpdate, 60 * 60 * 1000)
      document.addEventListener('visibilitychange', checkForUpdate)
    },
    onRegisterError(error) {
      console.warn('FITTRACK service worker registration failed', error)
    },
  })
}
