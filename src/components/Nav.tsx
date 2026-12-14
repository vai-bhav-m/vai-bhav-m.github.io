import { useState } from 'react'
import ThemeToggle from './ThemeToggle'
import { useScrollSpy } from '../lib/useScrollSpy'

// Order matters twice: it sets the nav order, and useScrollSpy relies on it being
// document order to break ties when two sections are visible at once. Keep this in
// sync with the section order in App.tsx.
export const SECTIONS = [
  { id: 'about', label: 'About' },
  { id: 'experience', label: 'Experience' },
  { id: 'projects', label: 'Projects' },
  { id: 'education', label: 'Education' },
  { id: 'contact', label: 'Contact' },
] as const

// Module-level so the reference is stable across renders — useScrollSpy depends on it.
const SECTION_IDS = SECTIONS.map((s) => s.id)

export default function Nav({ onSearchClick }: { onSearchClick: () => void }) {
  const [menuOpen, setMenuOpen] = useState(false)
  const active = useScrollSpy(SECTION_IDS)

  return (
    <header
      className="sticky top-0 z-40 border-b border-neutral-200/70 bg-neutral-50/85
                 backdrop-blur-md dark:border-neutral-800/70 dark:bg-neutral-950/80"
    >
      <nav className="mx-auto flex h-16 max-w-5xl items-center gap-2 px-5">
        <a
          href="#about"
          aria-label="Back to top"
          className="mr-2 shrink-0 rounded-md px-1 font-mono text-sm text-neutral-900
                     transition hover:text-sky-700 focus-visible:outline-2
                     focus-visible:outline-offset-2 focus-visible:outline-sky-500
                     dark:text-neutral-100 dark:hover:text-sky-400"
        >
          [ vaibhav.m ]
        </a>

        {/* Section links — hidden on narrow screens, where the hamburger takes over */}
        <ul className="hidden items-center gap-1 md:flex">
          {SECTIONS.map((s) => (
            <li key={s.id}>
              <a
                href={`#${s.id}`}
                aria-current={active === s.id ? 'true' : undefined}
                className={`rounded-md px-3 py-2 text-sm transition ${
                  active === s.id
                    ? 'font-medium text-neutral-900 dark:text-neutral-100'
                    : 'text-neutral-500 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-neutral-100'
                }`}
              >
                {s.label}
              </a>
            </li>
          ))}
        </ul>

        <div className="ml-auto flex items-center gap-2">
          <SearchTrigger onClick={onSearchClick} />
          <ThemeToggle />
          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            aria-label="Menu"
            aria-expanded={menuOpen}
            aria-controls="mobile-nav"
            className="grid size-9 place-items-center rounded-lg border border-neutral-200
                       text-neutral-600 md:hidden dark:border-neutral-800
                       dark:text-neutral-400"
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
              aria-hidden
            >
              {menuOpen ? (
                <path d="M18 6 6 18M6 6l12 12" />
              ) : (
                <path d="M3 6h18M3 12h18M3 18h18" />
              )}
            </svg>
          </button>
        </div>
        {menuOpen && (
        <ul id="mobile-nav" className="border-t border-neutral-200 px-5 py-2 md:hidden dark:border-neutral-800">
          {SECTIONS.map((s) => (
            <li key={s.id}>
              <a
                href={`#${s.id}`}
                onClick={() => setMenuOpen(false)}
                className={`block rounded-md px-3 py-2.5 text-sm ${
                  active === s.id
                    ? 'font-medium text-neutral-900 dark:text-neutral-100'
                    : 'text-neutral-500 dark:text-neutral-400'
                }`}
              >
                {s.label}
              </a>
            </li>
          ))}
        </ul>
        )}
      </nav>
    </header>
  )
}

/**
 * Looks like an input, behaves like a button — it opens the overlay rather than
 * accepting typing. A live input in the nav has nowhere good to put results,
 * especially on mobile. See docs/03-features-and-ui.md#search-box-placement
 */
function SearchTrigger({ onClick }: { onClick: () => void }) {
  return (
    <>
      {/* Desktop: a fake input with a keyboard hint */}
      <button
        type="button"
        onClick={onClick}
        className="hidden h-9 w-64 items-center gap-2 rounded-lg border border-neutral-200
                   px-3 text-left text-sm text-neutral-600 transition
                   hover:border-neutral-400 focus-visible:outline-2
                   focus-visible:outline-offset-2 focus-visible:outline-sky-500 sm:flex
                   dark:border-neutral-800 dark:text-neutral-400
                   dark:hover:border-neutral-600"
      >
        <SearchIcon />
        <span className="font-mono whitespace-nowrap">query the site…</span>
        <kbd
          className="ml-auto rounded border border-neutral-200 px-1.5 py-0.5 font-sans whitespace-nowrap
                     text-[10px] text-neutral-600 dark:border-neutral-700
                     dark:text-neutral-400"
        >
          Ctrl K
        </kbd>
      </button>

      {/* Mobile: icon only */}
      <button
        type="button"
        onClick={onClick}
        aria-label="Search"
        className="grid size-9 place-items-center rounded-lg border border-neutral-200
                   text-neutral-600 transition hover:border-neutral-400 sm:hidden
                   dark:border-neutral-800 dark:text-neutral-400"
      >
        <SearchIcon />
      </button>
    </>
  )
}

function SearchIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      aria-hidden
    >
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
    </svg>
  )
}
