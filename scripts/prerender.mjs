/**
 * Renders the React app to static HTML and writes it into dist/index.html.
 *
 * Why this exists: the site was a client-only app, so dist/index.html shipped an
 * empty <div id="root">. Anything that reads the page without running JavaScript
 * (AI assistants, most crawlers, link unfurlers) saw a title and nothing else,
 * on a site whose robots.txt invites exactly those readers. Run after
 * `vite build`; src/main.tsx then hydrates the markup instead of replacing it.
 *
 * Why a second Vite build rather than ssrLoadModule, as check-content.mjs does:
 * a dev-mode module load resolves `import portrait from '...webp'` to
 * /src/assets/portrait.webp, which does not exist on the deployed site. An SSR
 * *build* resolves it to the same hashed /assets/ URL as the client bundle, so
 * the server markup and the first client render agree. That is checked below,
 * not assumed.
 */
import { existsSync } from 'node:fs'
import { readFile, rm, writeFile } from 'node:fs/promises'
import { fileURLToPath, pathToFileURL } from 'node:url'
import path from 'node:path'
import { build } from 'vite'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const dist = path.join(root, 'dist')
const ssrOut = path.join(root, 'dist-ssr') // scratch, gitignored, removed below
const htmlPath = path.join(dist, 'index.html')

const PLACEHOLDER = '<div id="root"></div>'
// The real page renders to roughly 60 kB. Far less means a section went missing.
const MIN_LENGTH = 10_000

function fail(message) {
  console.error(`\nPrerender failed:\n  ${message}\n`)
  process.exitCode = 1
}

try {
  if (!existsSync(htmlPath)) throw new Error('dist/index.html not found. Run `vite build` first.')

  // Uses vite.config.ts, so TSX and asset imports resolve exactly as in the
  // client build. Dependencies stay external and load from node_modules.
  await build({
    root,
    logLevel: 'warn',
    build: {
      ssr: 'src/entry-server.tsx',
      outDir: ssrOut,
      emptyOutDir: true,
      minify: false,
    },
  })

  const { render } = await import(pathToFileURL(path.join(ssrOut, 'entry-server.js')).href)
  const app = render()

  if (app.length < MIN_LENGTH || !app.includes('id="about"')) {
    throw new Error(
      `rendered HTML is suspiciously short (${app.length} characters). ` +
        'Something threw or rendered nothing on the server.',
    )
  }

  // Every asset the markup points at must exist in the client build, or the
  // prerendered page shows a broken image until (and after) hydration.
  for (const [, url] of app.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)) {
    if (!existsSync(path.join(dist, url))) {
      throw new Error(`rendered HTML references ${url}, which is not in dist/.`)
    }
  }

  const html = await readFile(htmlPath, 'utf8')
  if (html.split(PLACEHOLDER).length !== 2) {
    throw new Error(
      `expected exactly one ${PLACEHOLDER} in dist/index.html. ` +
        'If index.html changed, update PLACEHOLDER in scripts/prerender.mjs.',
    )
  }

  // A function, not a string: "$" in the markup would otherwise be read as a
  // replacement pattern.
  await writeFile(htmlPath, html.replace(PLACEHOLDER, () => `<div id="root">${app}</div>`))

  const kb = (Buffer.byteLength(app) / 1024).toFixed(1)
  console.log(`prerender OK: ${kb} kB of HTML written into dist/index.html`)
} catch (error) {
  fail(error instanceof Error ? error.message : String(error))
} finally {
  await rm(ssrOut, { recursive: true, force: true })
}
