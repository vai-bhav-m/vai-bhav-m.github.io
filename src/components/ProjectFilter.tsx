export default function ProjectFilter({
  domains,
  active,
  total,
  onChange,
}: {
  domains: { name: string; count: number }[]
  /** Selected domains. Empty means "all". */
  active: ReadonlySet<string>
  total: number
  onChange: (next: Set<string>) => void
}) {
  // Domains toggle independently; "all" clears the selection. Deselecting the
  // last domain falls back to "all" on its own, since an empty set means all.
  const toggle = (name: string) => {
    const next = new Set(active)
    if (next.has(name)) next.delete(name)
    else next.add(name)
    onChange(next)
  }

  return (
    <div
      className="mt-6 flex flex-wrap gap-2"
      role="group"
      aria-label="Filter projects by area"
    >
      <Chip
        label="all"
        count={total}
        selected={active.size === 0}
        onClick={() => onChange(new Set())}
      />
      {domains.map((d) => (
        <Chip
          key={d.name}
          label={d.name}
          count={d.count}
          selected={active.has(d.name)}
          onClick={() => toggle(d.name)}
        />
      ))}
    </div>
  )
}

function Chip({
  label,
  count,
  selected,
  onClick,
}: {
  label: string
  count: number
  selected: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={`min-h-11 rounded-full border px-4 font-mono text-sm lowercase transition
                  focus-visible:outline-2 focus-visible:outline-offset-2
                  focus-visible:outline-sky-600 ${
                    selected
                      ? 'border-sky-700 bg-sky-700/10 font-medium text-neutral-900 dark:border-sky-300 dark:bg-sky-300/10 dark:text-neutral-100'
                      : 'border-neutral-200 text-neutral-600 hover:border-neutral-400 dark:border-neutral-800 dark:text-neutral-400 dark:hover:border-neutral-600'
                  }`}
    >
      {label}
      <span className={selected ? 'ml-1.5 text-neutral-700 dark:text-neutral-300' : 'ml-1.5 text-neutral-600 dark:text-neutral-400'}>
        {count}
      </span>
    </button>
  )
}
