import type { Project } from '../lib/content'
import { linkIcon } from './Icons'
import Prose from './Prose'

/**
 * A project card framed like a detection: two opposite corner brackets instead of
 * a full rounded border. Featured projects (`featured: true`) get sky brackets,
 * the rest amber.
 *
 * `hidden` keeps the card in the DOM but out of sight (archived, or filtered
 * out), so the prerendered HTML carries every project. See Projects.tsx.
 */
export default function ProjectCard({ project, hidden }: { project: Project; hidden?: boolean }) {
  const bracket = project.featured
    ? 'border-sky-700 dark:border-sky-300'
    : 'border-amber-700 dark:border-amber-400'

  return (
    <article
      id={project.slug}
      hidden={hidden}
      className="relative border border-neutral-200 bg-white p-6 dark:border-neutral-800 dark:bg-neutral-900"
    >
      <span aria-hidden className={`absolute -top-px -left-px size-5 border-t-2 border-l-2 ${bracket}`} />
      <span aria-hidden className={`absolute -right-px -bottom-px size-5 border-r-2 border-b-2 ${bracket}`} />

      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
        <p
          className={`font-mono text-xs lowercase ${
            project.featured ? 'text-sky-700 dark:text-sky-300' : 'text-amber-700 dark:text-amber-400'
          }`}
        >
          {project.domain}
          {project.period && <> · {project.period}</>}
          {project.featured && <> · featured</>}
        </p>
        {project.stamp && (
          <p className="rounded border border-neutral-300 px-2 py-0.5 font-mono text-xs whitespace-nowrap text-neutral-700 dark:border-neutral-700 dark:text-neutral-200">
            {project.stamp}
          </p>
        )}
      </div>

      <h3 className="mt-3 text-xl leading-snug font-semibold text-neutral-900 dark:text-neutral-100">
        {project.title}
      </h3>

      {project.body && (
        <div className="mt-4 text-sm">
          <Prose>{project.body}</Prose>
        </div>
      )}

      {project.links.length > 0 && (
        <ul className="mt-5 flex flex-wrap gap-2">
          {project.links.map((link) => {
            const Icon = linkIcon(link.label, link.url)
            return (
              <li key={link.url}>
                <a
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-md border border-neutral-200
                             px-3 text-sm font-medium text-neutral-800 transition hover:bg-neutral-100
                             focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600
                             dark:border-neutral-700 dark:text-neutral-100 dark:hover:bg-neutral-800"
                >
                  <Icon className="size-3.5 shrink-0" />
                  {link.label} <span aria-hidden>↗</span>
                </a>
              </li>
            )
          })}
        </ul>
      )}
    </article>
  )
}
