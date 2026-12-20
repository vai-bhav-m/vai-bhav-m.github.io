# Features and UI

The agreed feature set for v1, with the implementation notes that aren't obvious.

## Page structure

A single page. Sections stack vertically; the nav scrolls you to them. No router,
no page loads.

```
┌──────────────────────────────────────────────────────────────┐
│  VAIBHAV      About  Projects  Experience  Contact           │  sticky nav
│                                      [ Search… ⌘K ]  [ ☾ ]   │
├──────────────────────────────────────────────────────────────┤
│                                                              │
│   #about        Name, one-line what-you-do, short bio,       │
│                 [Download Resume]  [GitHub] [LinkedIn]       │
│                                                              │
├──────────────────────────────────────────────────────────────┤
│   #experience   ●── Role, Company              2026–now      │
│                 │   what you did                             │
│                 ●── Role, Company              2025          │
│                 [ Show 2 earlier roles ▾ ]                   │
├──────────────────────────────────────────────────────────────┤
│   #projects     [ All 9 ][ Robotics 3 ][ Computer Vision 2 ] │
│                 ┌──────────────┐ ┌──────────────┐            │
│                 │ card         │ │ card         │   2 cols   │
│                 └──────────────┘ └──────────────┘   1 on 📱  │
│                 [ Show 2 earlier projects ▾ ]                │
├──────────────────────────────────────────────────────────────┤
│   #contact      Socials + email  │  Contact form             │
└──────────────────────────────────────────────────────────────┘
```

Each section is `<section id="about">` and the nav links are plain `<a href="#about">`.
Smooth scrolling is one line of CSS: `html { scroll-behavior: smooth }`.

**One gotcha:** a sticky nav covers the top of whatever you scroll to. Fix it on the
sections, not with JavaScript:

```css
section { scroll-margin-top: 5rem; }  /* roughly nav height + breathing room */
```

## Navigation bar

- Sticky to the top. Semi-transparent with `backdrop-blur` so content sliding under it
  stays legible.
- Left: your name, links to `#about`.
- Centre/left: section links.
- Right: search box, then the theme toggle.
- **Mobile (below ~768px):** section links collapse into a hamburger menu. The search
  box collapses to just a magnifier icon. The theme toggle stays visible — it's one
  small button and people look for it.

### Search box placement

On desktop the nav shows a real input, styled to look clickable, with a `⌘K` / `Ctrl K`
hint on the right. It is **not** a working input — clicking or focusing it opens the
full-screen search overlay, which is where typing actually happens.

This is the pattern most documentation sites use, and it's deliberate: a live input in
a cramped nav has nowhere good to put a results dropdown, especially on mobile. The
overlay gets the full viewport, proper keyboard navigation, and one code path on every
screen size. Details of the overlay itself are in
[05-search-design.md](05-search-design.md).

## Light and dark mode

**Behaviour:** default to the OS/browser setting, allow a manual override, remember
the override across visits.

Three states, not two: `system` (follow the OS), `light` (forced), `dark` (forced).
Storing only a boolean means someone who toggles once can never get back to following
their OS. Cycle the button through all three.

### The flash you must prevent

If you decide the theme in React, the browser paints the default (light) HTML first,
then React loads and switches to dark. The visitor sees a white flash. On a dark-themed
site this looks broken, and it's the single most common bug in hand-rolled theme
switchers.

The fix is to set the theme **before the first paint**, with a small blocking script
inline in `index.html` — not in a module, not in React:

```html
<script>
  (function () {
    try {
      var stored = localStorage.getItem('theme')
      var dark = stored === 'dark' ||
        (stored !== 'light' && matchMedia('(prefers-color-scheme: dark)').matches)
      if (dark) document.documentElement.classList.add('dark')
    } catch (e) {}
  })()
</script>
```

It's inline and synchronous on purpose: the browser stops and runs it before painting.
The `try/catch` matters because `localStorage` throws in some privacy modes.

React then reads the existing class as its initial state rather than deciding it.

### Tailwind v4 note

In Tailwind v4, `dark:` follows `prefers-color-scheme` by default and ignores your
class. To make it respond to the `.dark` class above, declare the variant once in your
CSS:

```css
@import "tailwindcss";
@custom-variant dark (&:where(.dark, .dark *));
```

Miss this and your toggle will appear to do nothing while the system preference still
works — a confusing failure, since it half-works.

### Also do this

- Add `<meta name="color-scheme" content="light dark">` so form controls, scrollbars
  and the browser's own UI match.
- When someone is on `system`, listen for changes to the media query so the site
  follows if they switch their OS theme while the tab is open.
- Pick both palettes before writing components. Retrofitting dark mode onto colours
  chosen only for light mode is genuinely annoying.

## Scroll-spy nav highlighting

The nav item for the section currently in view is highlighted.

Use `IntersectionObserver`, not a scroll event listener — scroll handlers fire
constantly and are a common source of janky pages.

```ts
const observer = new IntersectionObserver(callback, {
  rootMargin: '-20% 0px -70% 0px',
})
```

That `rootMargin` shrinks the detection zone to a band near the top of the viewport, so
a section becomes "active" when it reaches reading position rather than when its first
pixel appears. Without it, two sections are frequently "visible" at once and the
highlight flickers between them.

**Edge case:** the last section is often too short to reach that band, so it never
highlights. Special-case "scrolled to the bottom" and activate the final item.

Respect `prefers-reduced-motion` by disabling `scroll-behavior: smooth` for people who
ask for less motion.

## Design: perception overlay

Chosen in Dec 2026 from three directions mocked up side by side (perception overlay,
engineering notebook, case files), with A and C then built in full and compared
locally. Perception overlay won as the more professional read: the page borrows the
visual language of a vision model's debug output, which is the work itself.

| Element | Treatment |
| --- | --- |
| Type | Space Grotesk for headings and body, JetBrains Mono for kickers, labels, dates and meta. Self-hosted via `@fontsource`, imported in `src/main.tsx`; no font CDN. |
| Palette | Tailwind's `neutral` retuned to a cool slate in `src/styles.css`, so every existing light/dark class pair recoloured at once and the 3-state theme toggle needed no change. `sky` (primary accent) and `amber` (secondary) are Tailwind defaults. |
| Hero | Mono `kicker` (from `about.md`), name, tagline, then **highlight rows** (`Now`, `Trained as`, `Seeking`) as a `<dl>` with a sky rule, then the body prose. The portrait sits in a detection box: corner brackets, and an `engineer · 0.99` label. |
| Section headings | `SectionHeading`: amber mono index (`01`..`04`), title, hairline rule, optional mono note. |
| Experience | A trajectory: dashed vertical line with waypoint dots; the current role's dot is filled and glowing. |
| Projects | Cards with detection-box corners (sky for featured, amber otherwise), a mono meta line (`domain · period`), an optional `stamp:` badge, the body, and outlined link buttons. |
| Footer | Mono status line: `status: open to perception and autonomy roles`. |

**Hero fields in `about.md`.** `kicker` is an optional string. `highlights` is an
optional list of `{label, text}`; `text` accepts inline Markdown (bold, links).
`content.ts` validates the list and fails the build naming the file. The rows replaced
the intro and "looking for" paragraphs, so keep the body for background, not a repeat
of the rows.

**Stamps** sit in a wrapping row with the date line, not absolutely positioned. On a
narrow card (phones, and the two-column tablet layout) an absolute stamp landed on the
title; in the row it drops under the date instead. Stamps never wrap, so keep them
under about 24 characters. Only use them for verdicts the content itself states (a
placement, a headline metric).

**Link preview and favicon** follow the same look. `ml/build_og_image.py` draws
`public/og.png` with the site's own fonts, read straight from the `@fontsource` WOFF
files in `node_modules` (so `npm install` first), and puts the portrait in the hero's
detection box. The kicker and tagline come from `about.md`, so rerun `npm run build:og`
after changing them. `public/favicon.svg` is the detection-box corners around a V.

## Projects: domain filtering, not tag filtering

**Built differently from the original plan.** Filtering runs on a single-value
`domain` field, while `tags` are search signal only. They are not displayed (see
[Tags are not shown](#tags-are-not-shown)).

The reason is measured: 9 projects carried **26 distinct tags, 20 of which appeared
exactly once**. A chip matching one project is a label, not a filter. Four domains
(Robotics, Computer Vision, Medical Imaging, ML Systems) give mutually-exclusive
buckets that each match more than one thing, while `slam`, `mujoco`, `tensorrt` and
the rest survive where they are actually useful: as keyword-search terms (boost 2) and
in each item's summary embedding.

### Tags are not shown

Cards used to render tags as a row of chips. They were removed in Dec 2026 for UX
reasons:

- **False affordance.** Small rounded pills sat just below the domain filter chips,
  which look the same and *are* clickable. Tag chips did nothing on click.
- **Duplication.** Bullets already bold the key technology (**MuJoCo**, **TensorRT**),
  so the chips repeated what a skimmer reads first anyway.
- **Register.** Lowercase slugs (`sim2real`, `pose-estimation`) read as config, not as
  copy, next to polished bullets.
- **Density.** One more row on every card, between the title and the bullets.
- **Precedent.** Experience entries always had tags and never displayed them.

Making them clickable (one click runs a search) was rejected: most tags appear on one
item, so most clicks would dead-end on a single result. Tags stay in frontmatter, and
search is unaffected.

`domain` is **required**; a missing one fails the build naming the file, rather than
letting the project vanish from every filter.

`getDomains()` derives the list and counts from the files, so a new domain appears the
moment a project declares one.

Domain chips are **multi-select**: each toggles on its own and the grid shows the union
(a project has one domain, so OR is the only useful combination). "all" clears the
selection, and deselecting the last domain falls back to "all", because an empty
selection means everything. Each chip carries `aria-pressed`.

### Archived items

Any content file can set `archived: true`. It drops out of the default view behind a
"Show N earlier…" toggle but stays fully searchable.

The subtle part: archived items are in the DOM but carry the **`hidden` attribute**
(so the prerendered HTML holds every role and project for readers without JavaScript).
A hidden element cannot be scrolled to, so a search result would scroll nowhere, silently.
`useRevealOnNavigate` watches the hash, expands the section first, then scrolls on the
next frame.

Picking domains searches **everything**, archived included — someone who clicked a
filter has stated their interest, and hiding matches behind a second toggle would read
as a broken filter.

### Frontmatter

Each project is a Markdown file with frontmatter:

```markdown
---
title: Semantic Search Portfolio
slug: semantic-search
summary: One sentence; shown only as the search-result snippet.
domain: Robotics          # required — drives the filter chips
tags: [python, ml, react] # search only, never displayed
period: 2026
order: 1
archived: false           # optional; hides behind "Show N earlier"
links:                    # optional; buttons under the card, icon picked from the label
  - label: Report         # "Report"/"Paper" -> document, "Slides"/"Deck" -> slides,
    url: /files/report.pdf  # "Code" -> GitHub, anything else -> external link.
  - label: Slides         # url must start with https:// or / (a file in public/)
    url: https://canva.link/...
---
```

The `summary` field is **not shown on cards**, for projects or experience: it restated the
bullets below it (removed from project cards in Dec 2026, after Experience). It is the
snippet under each search result and the first thing embedded for semantic search, so
search quality is summary quality.

Cards render in a 2-column grid from `md` up, 1 column below. The page shell is
`max-w-5xl` to give the grid room; Experience stays capped at `max-w-3xl` because
running prose past ~75 characters a line is tiring.

## Resume download — currently disabled

**Not shipped.** The resume carries a phone number, and `public/` is served at the site
root and indexed by search engines. The file is gitignored at the repo root instead,
and the Download button renders only when `resume:` is set in `about.md` — it is
commented out, so no broken link.

To enable: put a stripped PDF in `public/`, uncomment the `resume:` line, push.

- Name the file something meaningful — `Vaibhav-Resume.pdf`, not `resume-final-v3.pdf`.
  It's what lands in the downloader's folder.
- Button in the About section, and optionally in the nav. Recruiters look for this
  before anything else, so make it obvious.
- Anything in `public/` is copied to the site root untouched and is publicly
  accessible. Your resume will be indexed by search engines. That's normally fine, but
  it means the phone number and address on it are public too — consider what's on it.

## Contact section

Two halves: direct links, and a form.

### Links

Email, GitHub, LinkedIn, anything else. Use real `<a>` tags with `aria-label`s — icon-
only links are invisible to screen readers otherwise.

A plain-text email address on a public page does get scraped. Mitigations range from
mild (render it from parts in JS) to none (accept it, spam filters are good now).
Your call; it's a real but small cost.

### The form — Google Forms, and its one catch

**Yes, this works, and it keeps the site fully static.** You do not embed the ugly
iframe; you build your own form, matching your design and dark mode, and POST to the
Google Form's submit endpoint.

Setup:

1. Create the Google Form with the fields you want (name, email, message).
2. Open the "Get pre-filled link" option, fill in dummy values, and copy the generated
   link. It contains `entry.123456789=...` parameters — those numeric IDs are the field
   names you'll POST.
3. Your form's endpoint is
   `https://docs.google.com/forms/d/e/{FORM_ID}/formResponse`.
4. POST a `FormData` built with those `entry.*` keys, using `mode: 'no-cors'`.

**The catch, stated plainly:** Google does not send CORS headers on that endpoint, so
`mode: 'no-cors'` gives your JavaScript an *opaque* response. The submission goes
through, but your code cannot read the status. You can detect a network failure; you
cannot detect a rejected submission. In practice you show "thanks, I'll be in touch"
optimistically.

For a contact form, that's a real cost — a silent failure means a missed opportunity
and neither of you knows. Two things make it acceptable:

- **Always show your email address next to the form**, so there's a path that doesn't
  depend on the form working.
- **Submit a test message yourself after every deploy** that touches the form, and
  check the responses sheet.

**The alternative, for honesty:** Web3Forms or Formspree are purpose-built for static
sites, also free, also require no hosting, take about the same 15 minutes — and they
return a real success/error response *and* email you directly instead of leaving
messages sitting in a spreadsheet you have to remember to check.

Google Forms wins on: you already know it, responses land in a spreadsheet, unlimited
submissions, no account with a new service. If those matter more to you than knowing
whether a submission succeeded, it's a reasonable pick — just add the email fallback.

Either way: add a honeypot field (a hidden input that real users leave empty, bots fill
in) and drop submissions where it's non-empty. It costs five lines and stops most
automated spam.

## Accessibility — audited and fixed

An audit was run against the built components with computed contrast ratios. Fixed:

- **27 contrast failures.** `text-neutral-400` on white is 2.58:1 and `text-neutral-500`
  on `neutral-950` is 4.18:1 — both fail 4.5:1. Now `text-neutral-600
  dark:text-neutral-400` (7.81:1 / 7.66:1). Links moved `sky-600` → `sky-700` (4.02 →
  5.86:1).
- **Invalid listbox ownership** in the search overlay. A `listbox` may own only
  `option` children and an `option` may not contain interactive descendants; the
  original `<li><button role="option">` broke both, so `aria-activedescendant` could
  not resolve and arrow-key navigation announced nothing. The `<li>` is now the option.
- **Unreachable focusable elements.** The backdrop was a `<button>` sitting in the tab
  order that `Tab` was unconditionally swallowing. It is now an `aria-hidden` div;
  Escape is the keyboard route out.
- **`role="combobox"` + `aria-expanded`** added to the search input — the
  `aria-autocomplete`/`aria-activedescendant` cluster is defined on combobox, not
  textbox.
- **`outline-none` with no substitute** on three form controls; now `focus-visible`
  outlines.
- Mobile menu moved inside the `<nav>` landmark, `aria-controls` on disclosure
  toggles, and a skip-to-content link.

**Re-audited after the Dec 2026 redesign**, with ratios computed from the actual
palette (the slate `neutral` hex values, and Tailwind's OKLCH `sky`/`amber` converted to
sRGB) against `neutral-50` and `neutral-950`. Three fixes:

- **Focus outlines** `sky-500` → `sky-600`: 2.55 → 3.78:1 in light mode (3:1 needed for
  non-text contrast); 4.84:1 in dark.
- **Search-field icon** `neutral-400` → `neutral-500` in light mode: 2.40 → 4.59:1.
- **Selected filter chip's count** was the label colour at 60% opacity, 4.42:1 on the
  tinted chip; now `neutral-700` / `neutral-300`.

The tightest remaining pair is light-mode `neutral-500` text (dates, notes, footer) at
**4.59:1** on `neutral-50`. It passes only on the page background: do not put it on
`neutral-100` (4.28:1) or darken the page. Amber `700` (section indexes) is 4.73:1 in
light mode; white on the `sky-700` button is 5.86:1.

### Still worth checking by hand

- Every interactive element reachable by Tab, with a visible focus ring.
- The search overlay traps focus while open and closes on Escape.
- Colour contrast at least 4.5:1 for body text, **in both themes**. Dark mode is where
  contrast usually fails — pure `#000` backgrounds with grey text is the classic
  mistake.
- Images have `alt` text.
- One `<h1>` on the page; heading levels don't skip.
- A `<title>` and `<meta name="description">` that read well in search results, plus an
  OG image so the link previews properly when you share it.
- Test at 390px wide before you consider anything done.
