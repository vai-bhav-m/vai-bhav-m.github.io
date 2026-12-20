/**
 * The seam between "where content comes from" and "how it is displayed".
 *
 * Right now it reads Markdown files from the repo at build time. If content ever
 * moves to a Flask + Postgres backend, the bodies of these functions become fetch
 * calls and nothing else in the app changes. That is the entire reason this file
 * exists instead of components importing Markdown directly.
 *
 * See docs/02-architecture.md
 */

// Named import, not default: js-yaml's ESM build has no default export, and a
// default import type-checks but fails at bundle time.
import { load as parseYaml } from 'js-yaml'

/* ------------------------------------------------------------------ types -- */

export type Social = { label: string; url: string }

export type Highlight = { label: string; text: string }

export type About = {
  name: string
  tagline: string
  /** Short mono line above the name: the areas, e.g. "Perception · Sim2real". */
  kicker?: string
  /**
   * Labelled one-line facts shown under the tagline, before the bio:
   * NOW / TRAINED AS / SEEKING. `text` is inline Markdown (bold is fine).
   */
  highlights: Highlight[]
  location?: string
  /** A few sentences for /llms.txt only: role, focus, current work, what's sought. */
  summary?: string
  /** Grouped skills for /llms.txt only, as { label, text } rows like highlights. */
  skills: Highlight[]
  email: string
  /** Omitted until a publishable resume exists — the button hides when unset. */
  resume?: string
  socials: Social[]
  body: string
}

export type Project = {
  slug: string
  title: string
  summary: string
  /**
   * Single broad bucket, used for the filter chips. Deliberately separate from
   * `tags`: a filter needs a handful of mutually-exclusive options, while tags
   * are free-form search terms. Tags are never displayed; see docs/03-features-and-ui.md.
   */
  domain: string
  tags: string[]
  /** Reports, slides, code, demos: anything with more detail. Shown as buttons. */
  links: ProjectLink[]
  period?: string
  /**
   * Optional badge on the card: a short verdict such as
   * "Solved · +14 to 33 AP" or "2nd of 120+". Display only, not searched. It
   * never wraps, so keep it under ~24 characters to fit a phone-width card.
   */
  stamp?: string
  featured: boolean
  /** Kept out of the default view, but still indexed and searchable. */
  archived: boolean
  order: number
  /** Shown on the card: the body above the search-only marker. */
  body: string
  /** The whole body, marker removed: what search indexes. See SEARCH_ONLY. */
  searchText: string
}

export type ProjectLink = { label: string; url: string }

export type ExperienceEntry = {
  slug: string
  role: string
  org: string
  start: string
  end: string
  location?: string
  summary: string
  tags: string[]
  /** Kept out of the default view, but still indexed and searchable. */
  archived: boolean
  body: string
  searchText: string
}

export type EducationEntry = {
  slug: string
  school: string
  degree: string
  /** Graduation, as display text ("May 2026", "2024"). */
  end: string
  grade?: string
  location?: string
  body: string
}

/**
 * One searchable thing. Both the keyword index (Phase 2) and the Python embedding
 * script (Phase 4) consume exactly this shape — one definition of "what is
 * searchable", used by both.
 */
export type SearchItem = {
  id: string
  kind: 'project' | 'experience'
  title: string
  summary: string
  tags: string[]
  /**
   * Full body text, keyword-indexed but never displayed.
   *
   * Without it, rare literal terms that only appear in a body — "Dockerized",
   * "AWS EC2", "CosyPose", "RRT-connect" — are findable by neither layer:
   * embeddings dilute them across the whole bullet, and keyword search never
   * saw them.
   */
  text: string
  url: string
}

/* ---------------------------------------------------------------- parsing -- */

const FRONTMATTER = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/

/**
 * A line of exactly this text splits a body in two: everything above it is shown
 * on the page, everything below it is searchable but never displayed. It lets a
 * card stay short without its detail dropping out of search. The marker is an
 * HTML comment so a stray one renders as nothing.
 *
 * Must match SEARCH_ONLY in ml/build_index.py.
 */
export const SEARCH_ONLY = '<!-- search-only -->'

type Parsed = { data: Record<string, unknown>; body: string; searchText: string }

function parse(raw: string, path: string): Parsed {
  const match = raw.match(FRONTMATTER)
  if (!match) {
    throw new Error(
      `${path}: missing frontmatter. Every content file needs a --- block at the top.`,
    )
  }

  let data: unknown
  try {
    data = parseYaml(match[1])
  } catch (error) {
    // js-yaml appends a multi-line code excerpt; the first line is the useful part.
    const reason = error instanceof Error ? error.message.split('\n')[0] : String(error)
    throw new Error(
      `${path}: frontmatter is not valid YAML (${reason}). A value containing ": " must be quoted.`,
    )
  }
  if (typeof data !== 'object' || data === null) {
    throw new Error(`${path}: frontmatter did not parse to an object.`)
  }

  const full = raw.slice(match[0].length).trim()
  // \r? because files checked out on Windows can have CRLF line endings.
  const parts = full.split(/^[ \t]*<!-- search-only -->[ \t]*\r?$/m)
  if (parts.length > 2) {
    throw new Error(`${path}: "${SEARCH_ONLY}" appears more than once; use it once.`)
  }
  return {
    data: data as Record<string, unknown>,
    body: parts[0].trim(),
    searchText: parts.map((p) => p.trim()).join('\n\n'),
  }
}

/** Filename without extension, used as the anchor id. */
function slugOf(path: string): string {
  return path.split('/').pop()!.replace(/\.md$/, '')
}

function str(data: Record<string, unknown>, key: string, path: string): string {
  const v = data[key]
  if (typeof v !== 'string' || v.trim() === '') {
    throw new Error(`${path}: frontmatter field "${key}" is required and must be text.`)
  }
  return v.trim()
}

function optStr(data: Record<string, unknown>, key: string): string | undefined {
  const v = data[key]
  return typeof v === 'string' && v.trim() !== '' ? v.trim() : undefined
}

/**
 * `links:` is optional, but a malformed entry throws, naming the file, rather than
 * rendering a dead button. URLs must be absolute (https://) or a site path
 * (/files/report.pdf, served from public/). Caught at build time by
 * scripts/check-content.mjs, which runs these loaders before `vite build`.
 */
function linksOf(data: Record<string, unknown>, path: string): ProjectLink[] {
  const v = data.links
  if (v === undefined) return []
  if (!Array.isArray(v)) throw new Error(`${path}: "links" must be a list of { label, url }.`)
  return v.map((item, i) => {
    const { label, url } = (item ?? {}) as Record<string, unknown>
    if (typeof label !== 'string' || typeof url !== 'string' || !/^(https?:\/\/|\/)/.test(url)) {
      throw new Error(
        `${path}: links[${i}] needs a "label" and a "url" starting with https:// or /.`,
      )
    }
    return { label: label.trim(), url: url.trim() }
  })
}

/**
 * `highlights:` is optional, but a malformed entry throws, naming the file, so a
 * typo fails the build instead of silently dropping a line from the hero.
 */
function highlightsOf(data: Record<string, unknown>, path: string, key = 'highlights'): Highlight[] {
  const v = data[key]
  if (v === undefined) return []
  if (!Array.isArray(v)) throw new Error(`${path}: "${key}" must be a list of { label, text }.`)
  return v.map((item, i) => {
    const { label, text } = (item ?? {}) as Record<string, unknown>
    if (typeof label !== 'string' || typeof text !== 'string' || !label.trim() || !text.trim()) {
      throw new Error(`${path}: ${key}[${i}] needs a non-empty "label" and "text".`)
    }
    return { label: label.trim(), text: text.trim() }
  })
}

function strList(data: Record<string, unknown>, key: string): string[] {
  const v = data[key]
  if (!Array.isArray(v)) return []
  return v.filter((x): x is string => typeof x === 'string')
}

/* ------------------------------------------------------------------ about -- */

const aboutFiles = import.meta.glob('../../content/about.md', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>

export function getAbout(): About {
  const [path, raw] = Object.entries(aboutFiles)[0]
  const { data, body } = parse(raw, path)

  const socials = Array.isArray(data.socials)
    ? (data.socials as unknown[]).flatMap((s) => {
        if (typeof s !== 'object' || s === null) return []
        const { label, url } = s as Record<string, unknown>
        if (typeof label !== 'string' || typeof url !== 'string') return []
        return [{ label, url }]
      })
    : []

  return {
    name: str(data, 'name', path),
    tagline: str(data, 'tagline', path),
    kicker: optStr(data, 'kicker'),
    highlights: highlightsOf(data, path),
    location: optStr(data, 'location'),
    summary: optStr(data, 'summary'),
    skills: highlightsOf(data, path, 'skills'),
    email: str(data, 'email', path),
    resume: optStr(data, 'resume'),
    socials,
    body,
  }
}

/* --------------------------------------------------------------- projects -- */

const projectFiles = import.meta.glob('../../content/projects/*.md', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>

export function getProjects(): Project[] {
  return Object.entries(projectFiles)
    .map(([path, raw]) => {
      const { data, body, searchText } = parse(raw, path)
      return {
        slug: optStr(data, 'slug') ?? slugOf(path),
        title: str(data, 'title', path),
        summary: str(data, 'summary', path),
        domain: str(data, 'domain', path),
        tags: strList(data, 'tags'),
        links: linksOf(data, path),
        period: optStr(data, 'period'),
        stamp: optStr(data, 'stamp'),
        featured: data.featured === true,
        archived: data.archived === true,
        order: typeof data.order === 'number' ? data.order : Number.MAX_SAFE_INTEGER,
        body,
        searchText,
      }
    })
    .sort((a, b) => a.order - b.order || a.title.localeCompare(b.title))
}

/**
 * Domains in use, with how many projects each holds — busiest first, then
 * alphabetical. Derived from the files, never a hand-kept list, so a new domain
 * appears the moment a project declares one.
 */
export function getDomains(): { name: string; count: number }[] {
  const counts = new Map<string, number>()
  for (const p of getProjects()) {
    counts.set(p.domain, (counts.get(p.domain) ?? 0) + 1)
  }
  return [...counts]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
}

/** Every tag in use, deduped. Search metadata only: never displayed, not the filter. */
export function getTags(): string[] {
  const seen = new Set<string>()
  for (const p of getProjects()) for (const t of p.tags) seen.add(t)
  return [...seen].sort()
}

/* ------------------------------------------------------------- experience -- */

const experienceFiles = import.meta.glob('../../content/experience/*.md', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>

export function getExperience(): ExperienceEntry[] {
  return Object.entries(experienceFiles)
    .map(([path, raw]) => {
      const { data, body, searchText } = parse(raw, path)
      return {
        slug: optStr(data, 'slug') ?? slugOf(path),
        role: str(data, 'role', path),
        org: str(data, 'org', path),
        // YAML turns an unquoted 2024-06 into a Date, so normalise to text.
        start: String(data.start ?? ''),
        end: String(data.end ?? 'Present'),
        location: optStr(data, 'location'),
        summary: str(data, 'summary', path),
        tags: strList(data, 'tags'),
        archived: data.archived === true,
        body,
        searchText,
      }
    })
    .sort((a, b) => b.start.localeCompare(a.start)) // most recent first
}

/* -------------------------------------------------------------- education -- */

const educationFiles = import.meta.glob('../../content/education/*.md', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>

/**
 * Ordered by filename (01-, 02-, ...), most recent first. Not searchable, like
 * About: grades and ranks are credentials to read, not things anyone searches for,
 * and the indexer in ml/build_index.py does not read this folder either.
 */
export function getEducation(): EducationEntry[] {
  return Object.entries(educationFiles)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([path, raw]) => {
      const { data, body } = parse(raw, path)
      return {
        slug: optStr(data, 'slug') ?? slugOf(path),
        school: str(data, 'school', path),
        degree: str(data, 'degree', path),
        end: String(data.end ?? ''),
        grade: optStr(data, 'grade'),
        location: optStr(data, 'location'),
        body,
      }
    })
}

/* ----------------------------------------------------------------- search -- */

/**
 * One entry per project and experience item — roughly 10–25 in total, which is
 * why a for-loop beats a vector database. See docs/05-search-design.md
 */
export function getSearchItems(): SearchItem[] {
  // About is deliberately excluded. Its bio is general-purpose prose, so it
  // scored mid-table on almost every unrelated query (0.336 on "fluid
  // dynamics", 0.317 on "kalman filter") — pure noise. And nobody searches to
  // find the About section; the nav links straight to it.
  return [
    ...getProjects().map((p) => ({
      id: `projects/${p.slug}`,
      kind: 'project' as const,
      title: p.title,
      summary: p.summary,
      tags: p.tags,
      text: p.searchText,
      url: `#${p.slug}`,
    })),
    ...getExperience().map((e) => ({
      id: `experience/${e.slug}`,
      kind: 'experience' as const,
      title: `${e.role} · ${e.org}`,
      summary: e.summary,
      tags: e.tags,
      text: e.searchText,
      url: `#${e.slug}`,
    })),
  ]
}
