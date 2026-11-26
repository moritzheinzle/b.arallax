import { createRoot } from 'react-dom/client'
import App from './app/App'
import { initTheme } from './ds'
import { reloadOnceForStaleChunk } from './app/SectionErrorBoundary'

initTheme()
// A chunk preload failed (stale index.html after a rebuild): reload once instead of leaving a broken screen.
window.addEventListener('vite:preloadError', (e) => {
  if (reloadOnceForStaleChunk()) e.preventDefault()
})
createRoot(document.getElementById('root')!).render(<App />)
