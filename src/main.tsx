import '@fontsource-variable/bricolage-grotesque'
import '@fontsource-variable/instrument-sans'
import '@fontsource-variable/jetbrains-mono'
import './styles.css'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import { loadConnection } from './api/connection'

// A reload in demo mode needs the mock API running before the first request.
if (loadConnection()?.demo) {
  const { startDemo } = await import('./demo/browser')
  await startDemo()
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
