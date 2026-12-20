/**
 * Writes dist/llms.txt: the whole site as one plain Markdown document.
 *
 * Why this exists: an AI assistant asked about this site reads Markdown far more
 * reliably than a page of Tailwind classes. /llms.txt is the loose convention
 * for that (a "# Name", a ">" one-line summary, then "##" sections).
 *
 * Built from the same loaders the page uses (src/lib/content.ts), so it cannot
 * drift from what is on screen. The one exception is `summary` and `skills` in
 * content/about.md, written for this file alone so a recruiting tool can match
 * the profile quickly; they must stay backed by the experience and project
 * files. Otherwise only what a visitor can see goes in: `body`, not
 * `searchText`, so nothing below a search-only marker leaks, and no resume link,
 * because the PDF carries a phone number and is gitignored.
 *
 * It also checks the hand-written JSON-LD block in index.html against the same
 * content, since that block is the one place facts are typed out twice.
 *
 * Run after `vite build`, which empties dist/.
 */
import { existsSync } from 'node:fs'
import { readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import { createServer } from 'vite'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const dist = path.join(root, 'dist')

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

/** '2024-06' -> 'Jun 2024', as Experience.tsx shows it. */
function formatDate(value) {
  const match = value.match(/^(\d{4})-(\d{2})$/)
  const month = match && MONTHS[Number(match[2]) - 1]
  return month ? `${month} ${match[1]}` : value
}

/** Drops the empty parts, so an unset optional field leaves no stray separator. */
const join = (parts, separator) => parts.filter(Boolean).join(separator)

function document(content, site) {
  const about = content.getAbout()
  const abs = (url) => new URL(url, site).href

  const out = [`# ${about.name}`, `> ${about.tagline}`]
  if (about.summary) out.push(about.summary)

  out.push(
    join(
      [
        ...about.highlights.map((h) => `- ${h.label}: ${h.text}`),
        about.kicker && `- Areas: ${about.kicker}`,
        about.location && `- Location: ${about.location}`,
        `- Email: ${about.email}`,
        ...about.socials.map((s) => `- ${s.label}: ${s.url}`),
        `- Website: ${site}`,
      ],
      '\n',
    ),
  )

  out.push('## About', about.body)

  if (about.skills.length > 0) {
    out.push('## Skills', about.skills.map((s) => `- ${s.label}: ${s.text}`).join('\n'))
  }

  out.push('## Experience')
  for (const e of content.getExperience()) {
    out.push(
      `### ${e.role}, ${e.org}`,
      join([`${formatDate(e.start)} to ${formatDate(e.end)}`, e.location], ' · '),
      e.body,
    )
  }

  out.push('## Projects')
  for (const p of content.getProjects()) {
    out.push(
      `### ${p.title}`,
      join([p.domain, p.period, p.stamp], ' · '),
      p.body,
      join(p.links.map((l) => `- [${l.label}](${abs(l.url)})`), '\n'),
    )
  }

  out.push('## Education')
  for (const e of content.getEducation()) {
    out.push(`### ${e.degree}, ${e.school}`, join([e.end, e.grade, e.location], ' · '), e.body)
  }

  // Content checked out on Windows has CRLF line endings; the file should not.
  return `${out.filter(Boolean).join('\n\n')}\n`.replace(/\r\n/g, '\n')
}

/** Names what in the JSON-LD block no longer matches content/, or returns []. */
function structuredDataProblems(html, content) {
  const match = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)
  if (!match) return ['index.html has no <script type="application/ld+json"> block.']

  let data
  try {
    data = JSON.parse(match[1])
  } catch (error) {
    return [`JSON-LD in index.html is not valid JSON (${error.message}).`]
  }

  const about = content.getAbout()
  const current = content.getExperience().find((e) => e.end === 'Present')
  const schools = content.getEducation().map((e) => e.school)
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b)

  const checks = [
    ['name', data.name, about.name],
    ['email', data.email, `mailto:${about.email}`],
    ['sameAs', data.sameAs, about.socials.map((s) => s.url)],
    ['alumniOf', (data.alumniOf ?? []).map((o) => o.name), schools],
  ]
  if (current) {
    checks.push(['jobTitle', data.jobTitle, current.role])
    checks.push(['worksFor', data.worksFor?.name, current.org])
  }

  return checks
    .filter(([, found, expected]) => !same(found, expected))
    .map(
      ([field, found, expected]) =>
        `JSON-LD "${field}" in index.html is ${JSON.stringify(found)}, ` +
        `but content/ says ${JSON.stringify(expected)}.`,
    )
}

const vite = await createServer({
  configFile: false,
  logLevel: 'silent',
  appType: 'custom',
  server: { middlewareMode: true, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true, include: [] },
})

let failed = false
try {
  const htmlPath = path.join(dist, 'index.html')
  if (!existsSync(htmlPath)) throw new Error('dist/index.html not found. Run `vite build` first.')
  const html = await readFile(htmlPath, 'utf8')

  // One definition of where the site lives: the canonical link in index.html.
  const site = html.match(/<link rel="canonical" href="([^"]+)"/)?.[1]
  if (!site) throw new Error('index.html has no <link rel="canonical">; it sets the site URL.')

  const content = await vite.ssrLoadModule('/src/lib/content.ts')

  const problems = structuredDataProblems(html, content)
  if (problems.length > 0) throw new Error(problems.join('\n  '))

  const text = document(content, site)
  await writeFile(path.join(dist, 'llms.txt'), text)
  console.log(`llms.txt OK: ${(Buffer.byteLength(text) / 1024).toFixed(1)} kB, JSON-LD matches content`)
} catch (error) {
  failed = true
  console.error(`\nllms.txt build failed:\n  ${error instanceof Error ? error.message : error}\n`)
} finally {
  await vite.close()
}
process.exit(failed ? 1 : 0)
