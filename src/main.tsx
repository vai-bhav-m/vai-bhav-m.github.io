import { StrictMode } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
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

const app = (
  <StrictMode>
    <App />
  </StrictMode>
)

// The production build ships #root already filled in by scripts/prerender.mjs,
// so the content is readable without JavaScript; hydrate that markup rather than
// throwing it away. `npm run dev` serves an empty #root, so it renders from scratch.
// Keep this tree identical to src/entry-server.tsx or hydration mismatches.
if (root.firstElementChild) hydrateRoot(root, app)
else createRoot(root).render(app)
