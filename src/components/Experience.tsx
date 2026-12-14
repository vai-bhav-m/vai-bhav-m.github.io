import { useMemo, useState } from 'react'
import { getExperience } from '../lib/content'
import type { ExperienceEntry } from '../lib/content'
import { useRevealOnNavigate } from '../lib/useRevealOnNavigate'
import Prose from './Prose'
import SectionHeading from './SectionHeading'
import ShowMore from './ShowMore'

const MONTHS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
]

/** '2024-06' -> 'Jun 2024'. Anything else is passed through unchanged. */
function formatDate(value: string): string {
  const match = value.match(/^(\d{4})-(\d{2})$/)
  if (!match) return value
  const month = MONTHS[Number(match[2]) - 1]
  return month ? `${month} ${match[1]}` : value
}

export default function Experience() {
  const entries = useMemo(() => getExperience(), [])
  // Episodes count up from the first role, so the newest is the highest number.
  // Derived from the full list, so numbers survive the archive toggle.
  const episode = useMemo(
    () => new Map(entries.map((e, i) => [e.slug, entries.length - i])),
    [entries],
  )
  const [showArchived, setShowArchived] = useState(false)

  const current = useMemo(() => entries.filter((e) => !e.archived), [entries])
  const archived = useMemo(() => entries.filter((e) => e.archived), [entries])

  const visible = showArchived ? entries : current

  const hiddenIds = useMemo(
    () => (showArchived ? [] : archived.map((e) => e.slug)),
    [showArchived, archived],
  )
  useRevealOnNavigate(hiddenIds, () => setShowArchived(true))

  return (
    <section
      id="experience"
      className="border-t border-neutral-200 py-20 dark:border-neutral-800"
    >
      <SectionHeading index="01" note="trajectory, newest first">Experience</SectionHeading>

      {/* Capped below the page width: the grid of project cards wants 5xl, but
          running prose past ~75 characters a line gets tiring to read. */}
      <ol className="mt-10 ml-1.5 max-w-3xl border-l border-dashed border-neutral-300 dark:border-neutral-700">
        {visible.map((entry, i) => (
          <Entry
            key={entry.slug}
            entry={entry}
            episode={episode.get(entry.slug) ?? 0}
            latest={i === 0 && entry.end === 'Present'}
          />
        ))}
      </ol>

      {archived.length > 0 && (
        <ShowMore
          count={archived.length}
          expanded={showArchived}
          noun="earlier role"
          onToggle={() => setShowArchived((v) => !v)}
        />
      )}
    </section>
  )
}

function Entry({
  entry,
  latest,
}: {
  entry: ExperienceEntry
  episode: number
  latest: boolean
}) {
  return (
    <li id={entry.slug} className="relative pb-10 pl-8 last:pb-2">
      {/* Waypoint on the trajectory: filled and glowing for the current role. */}
      <span
        aria-hidden
        className={`absolute top-1.5 -left-[7px] size-3 rounded-full ${
          latest
            ? 'bg-sky-700 shadow-[0_0_0_4px_rgba(3,105,161,0.18)] dark:bg-sky-300 dark:shadow-[0_0_0_4px_rgba(125,211,252,0.18)]'
            : 'border-2 border-neutral-400 bg-neutral-50 dark:border-neutral-600 dark:bg-neutral-950'
        }`}
      />

      <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
        <h3 className="text-lg font-semibold text-neutral-900 dark:text-neutral-100">{entry.role}</h3>
        <span className="text-neutral-600 dark:text-neutral-400">{entry.org}</span>
        <span className="font-mono text-xs text-neutral-500 dark:text-neutral-400">
          {formatDate(entry.start)} → {formatDate(entry.end)}
        </span>
      </div>

      {entry.location && (
        <p className="mt-0.5 text-sm text-neutral-600 dark:text-neutral-400">{entry.location}</p>
      )}

      {/* `summary` is deliberately not shown: it restated the bullets below it.
          It still feeds search (keyword + embeddings), where it does real work. */}

      {entry.body && (
        <div className="mt-3 text-sm">
          <Prose>{entry.body}</Prose>
        </div>
      )}
    </li>
  )
}
