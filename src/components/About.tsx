import Markdown from 'react-markdown'
import portrait from '../assets/portrait.webp'
import { getAbout } from '../lib/content'
import { socialIcon } from './Icons'
import Prose from './Prose'

const OUTLINE = `inline-flex min-h-11 items-center gap-2 rounded-md border border-neutral-300 px-4
  text-sm font-medium text-neutral-800 transition hover:bg-neutral-100
  focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500
  dark:border-neutral-700 dark:text-neutral-100 dark:hover:bg-neutral-800`

const FILLED = `inline-flex min-h-11 items-center gap-2 rounded-md bg-sky-700 px-4 text-sm
  font-semibold text-white transition hover:bg-sky-800 focus-visible:outline-2
  focus-visible:outline-offset-2 focus-visible:outline-sky-500 dark:bg-sky-300
  dark:text-neutral-950 dark:hover:bg-sky-200`

/** One L-shaped corner of a detection box. */
function Corner({ at }: { at: 'tl' | 'tr' | 'bl' | 'br' }) {
  const pos = {
    tl: 'top-0 left-0 border-t-2 border-l-2',
    tr: 'top-0 right-0 border-t-2 border-r-2',
    bl: 'bottom-0 left-0 border-b-2 border-l-2',
    br: 'bottom-0 right-0 border-b-2 border-r-2',
  }[at]
  return (
    <span aria-hidden className={`absolute size-7 border-sky-700 dark:border-sky-300 ${pos}`} />
  )
}

/** One line of inline Markdown (bold, italics, links) without a wrapping <p>. */
function Inline({ children }: { children: string }) {
  return (
    <Markdown
      components={{
        p: ({ children }) => <>{children}</>,
        strong: ({ children }) => (
          <strong className="font-semibold text-neutral-900 dark:text-neutral-100">{children}</strong>
        ),
        a: ({ href, children }) => (
          <a href={href} className="text-sky-700 underline underline-offset-2 dark:text-sky-300">
            {children}
          </a>
        ),
      }}
    >
      {children}
    </Markdown>
  )
}

/**
 * Hero for the "perception overlay" design: the portrait sits inside a detection
 * box with a confidence label, as a vision model would draw it.
 */
export default function About() {
  const about = getAbout()

  return (
    <section
      id="about"
      className="py-20 sm:py-28 md:grid md:grid-cols-[minmax(0,1fr)_18rem] md:items-center md:gap-14"
    >
      <div className="relative mb-12 w-48 p-4 sm:w-56 md:order-last md:mb-0 md:w-full">
        <img
          src={portrait}
          alt={`Portrait of ${about.name}`}
          width={640}
          height={800}
          className="w-full rounded object-cover [filter:saturate(0.85)]"
        />
        <Corner at="tl" />
        <Corner at="tr" />
        <Corner at="bl" />
        <Corner at="br" />
        <span
          aria-hidden
          className="absolute -top-7 left-0 bg-sky-700 px-2 py-1 font-mono text-xs text-white
                     dark:bg-sky-300 dark:text-neutral-950"
        >
          engineer · 0.99
        </span>
      </div>

      <div className="min-w-0">
        {about.kicker && (
          <p className="font-mono text-sm tracking-wider text-sky-700 uppercase dark:text-sky-300">
            {about.kicker}
          </p>
        )}

        <h1 className="mt-5 text-5xl leading-[1.02] font-semibold tracking-tight text-neutral-900 sm:text-6xl dark:text-neutral-100">
          {about.name}
        </h1>

        <p className="mt-5 max-w-2xl text-2xl leading-snug text-neutral-800 dark:text-neutral-200">
          {about.tagline}
        </p>

        {/* NOW / TRAINED AS / SEEKING: the scannable version, before the story. */}
        {about.highlights.length > 0 && (
          <dl className="mt-8 max-w-2xl space-y-3 border-l-2 border-sky-700 pl-5 dark:border-sky-300">
            {about.highlights.map((h) => (
              <div key={h.label} className="sm:flex sm:items-baseline sm:gap-4">
                <dt className="shrink-0 text-sm font-semibold text-sky-700 sm:w-24 dark:text-sky-300">
                  {h.label}
                </dt>
                <dd className="mt-0.5 leading-relaxed text-neutral-800 sm:mt-0 dark:text-neutral-200">
                  <Inline>{h.text}</Inline>
                </dd>
              </div>
            ))}
          </dl>
        )}

        <div className="mt-8 max-w-2xl">
          <Prose>{about.body}</Prose>
        </div>

        <div className="mt-8 flex flex-wrap items-center gap-3">
          {about.resume && (
            <a href={about.resume} download className={FILLED}>
              Download resume
            </a>
          )}
          {about.socials.map((s, i) => {
            const Icon = socialIcon(s.url)
            return (
              <a
                key={s.url}
                href={s.url}
                target="_blank"
                rel="noopener noreferrer"
                className={!about.resume && i === 0 ? FILLED : OUTLINE}
              >
                {Icon && <Icon className="size-4 shrink-0" />}
                {s.label}
              </a>
            )
          })}
        </div>
      </div>
    </section>
  )
}
