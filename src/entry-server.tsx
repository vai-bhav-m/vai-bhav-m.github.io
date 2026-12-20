/**
 * Server entry: the whole page as an HTML string.
 *
 * Never loaded by the browser. scripts/prerender.mjs bundles this file for Node
 * after `vite build` and writes the result into dist/index.html, so readers that
 * do not run JavaScript (AI assistants, most crawlers, link unfurlers) get the
 * content instead of an empty <div id="root">.
 *
 * The tree must stay identical to the one in src/main.tsx, which hydrates it.
 */
import { StrictMode } from 'react'
import { renderToString } from 'react-dom/server'
import App from './App'

export function render(): string {
  return renderToString(
    <StrictMode>
      <App />
    </StrictMode>,
  )
}
