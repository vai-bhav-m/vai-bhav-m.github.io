import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
// Self-hosted fonts, bundled like everything else: no third-party font CDN.
// Latin subsets; π in "π0" falls back to the system sans.
import '@fontsource/space-grotesk/latin-400.css'
import '@fontsource/space-grotesk/latin-500.css'
import '@fontsource/space-grotesk/latin-600.css'
import '@fontsource/space-grotesk/latin-700.css'
import '@fontsource/jetbrains-mono/latin-400.css'
import '@fontsource/jetbrains-mono/latin-500.css'
import './styles.css'

const root = document.getElementById('root')
if (!root) throw new Error('No #root element — check index.html')

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
