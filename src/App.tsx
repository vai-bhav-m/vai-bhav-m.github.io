import { useCallback, useEffect, useRef, useState } from 'react'
import Nav from './components/Nav'
import About from './components/About'
import Projects from './components/Projects'
import Experience from './components/Experience'
import Contact from './components/Contact'
import Education from './components/Education'
import SearchOverlay from './components/SearchOverlay'
import { getAbout } from './lib/content'

export default function App() {
  const about = getAbout()

  const [searchOpen, setSearchOpen] = useState(false)
  // Whatever had focus when search opened, so it can be handed back on close.
  const triggerRef = useRef<HTMLElement | null>(null)

  const openSearch = useCallback(() => {
    triggerRef.current = document.activeElement as HTMLElement | null
    setSearchOpen(true)
  }, [])

  const closeSearch = useCallback(() => {
    setSearchOpen(false)
    triggerRef.current?.focus()
  }, [])

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault() // Ctrl+K is "focus address bar" in some browsers
        openSearch()
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [openSearch])

  return (
    <div className="min-h-dvh bg-neutral-50 text-neutral-800 dark:bg-neutral-950 dark:text-neutral-300">
      {/* Keyboard users would otherwise tab through the whole nav on every load. */}
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:m-3
                   focus:rounded-lg focus:bg-neutral-50 focus:px-4 focus:py-2
                   focus:outline-2 focus:outline-sky-600 dark:focus:bg-neutral-900"
      >
        Skip to content
      </a>

      <Nav onSearchClick={openSearch} />

      <main id="main" className="mx-auto max-w-5xl px-5">
        <About />
        <Experience />
        <Projects />
        <Education />
        <Contact />
      </main>

      <footer
        className="mx-auto flex max-w-5xl flex-wrap justify-between gap-4 border-t border-neutral-200
                   px-5 py-8 font-mono text-xs text-neutral-500 dark:border-neutral-800 dark:text-neutral-400"
      >
        {/* The year is baked into the prerendered HTML at build time. A page built
            in December and opened in January would otherwise fail hydration over
            one digit, so the built year stands until the next deploy. */}
        <span suppressHydrationWarning>© {new Date().getFullYear()} {about.name}</span>
        <span>status: open to perception and autonomy roles</span>
      </footer>

      <SearchOverlay open={searchOpen} onClose={closeSearch} />
    </div>
  )
}
