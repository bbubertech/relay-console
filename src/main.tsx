import '@fontsource-variable/bricolage-grotesque'
import '@fontsource-variable/instrument-sans'
import '@fontsource-variable/jetbrains-mono'
import './styles.css'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import { demoConnection, loadConnection, saveConnection } from './api/connection'

// "?demo" opens straight into the demo, which is what the README links to.
const url = new URL(window.location.href)
if (url.searchParams.has('demo')) {
  saveConnection(demoConnection())
  url.searchParams.delete('demo')
  window.history.replaceState(null, '', url)
}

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
