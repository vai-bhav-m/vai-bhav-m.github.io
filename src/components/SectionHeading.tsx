/**
 * Numbered section header for the "perception overlay" design: an amber index,
 * the title, a hairline rule, and an optional mono note at the end of the rule.
 */
export default function SectionHeading({
  children,
  index,
  note,
}: {
  children: React.ReactNode
  index: string
  note?: string
}) {
  return (
    <div className="flex items-center gap-4">
      <span className="font-mono text-sm text-amber-700 dark:text-amber-400">{index}</span>
      <h2 className="text-3xl font-semibold tracking-tight text-neutral-900 dark:text-neutral-100">
        {children}
      </h2>
      <span className="h-px flex-1 bg-neutral-200 dark:bg-neutral-800" aria-hidden />
      {note && (
        <span className="hidden font-mono text-xs text-neutral-500 sm:inline dark:text-neutral-400">
          {note}
        </span>
      )}
    </div>
  )
}
