import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { registerSW } from 'virtual:pwa-register'
import './index.css'
import App from './App'
import ErrorBoundary from './components/ErrorBoundary'
import { AppProvider } from './store/AppContext'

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
