import Markdown from 'react-markdown'

/**
 * Renders a Markdown body with explicit component styles.
 *
 * Mapping components by hand rather than pulling in a typography plugin — there
 * are six elements here and this way the styles sit where you can see them.
 */
const STYLES = {
  page: {
    root: 'text-neutral-600 dark:text-neutral-400',
    heading: 'text-neutral-900 dark:text-neutral-100',
    marker: 'marker:text-neutral-600 dark:marker:text-neutral-400',
    link: 'text-sky-700 hover:text-sky-800 dark:text-sky-400 dark:hover:text-sky-300',
    code: 'bg-neutral-100 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300',
    strong: 'text-neutral-900 dark:text-neutral-200',
  },
}

export default function Prose({ children }: { children: string }) {
  const s = STYLES.page

  return (
    <div className={`space-y-4 ${s.root}`}>
      <Markdown
        components={{
          h2: ({ children }) => (
            <h3 className={`pt-2 text-base font-semibold ${s.heading}`}>{children}</h3>
          ),
          h3: ({ children }) => (
            <h4 className={`pt-2 text-sm font-semibold ${s.heading}`}>{children}</h4>
          ),
          p: ({ children }) => <p className="leading-relaxed">{children}</p>,
          ul: ({ children }) => (
            <ul className={`list-disc space-y-1.5 pl-5 ${s.marker}`}>{children}</ul>
          ),
          ol: ({ children }) => (
            <ol className={`list-decimal space-y-1.5 pl-5 ${s.marker}`}>{children}</ol>
          ),
          a: ({ href, children }) => (
            <a href={href} className={`underline underline-offset-2 ${s.link}`}>
              {children}
            </a>
          ),
          code: ({ children }) => (
            <code className={`rounded px-1.5 py-0.5 text-[0.9em] ${s.code}`}>{children}</code>
          ),
          strong: ({ children }) => (
            <strong className={`font-semibold ${s.strong}`}>{children}</strong>
          ),
        }}
      >
        {children}
      </Markdown>
    </div>
  )
}
