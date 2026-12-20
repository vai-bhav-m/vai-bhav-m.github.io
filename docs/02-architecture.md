# Architecture

## The whole system in one picture

```
  YOUR LAPTOP                            GITHUB                      VISITOR'S BROWSER
  -----------                            ------                      -----------------

  content/*.md ---+
                  |
                  +--> ml/build_index.py        (run manually, not in CI)
                  |     (sentence-transformers)     67 chunks: a card chunk
                  |          |                      + one per bullet
                  |          v
                  |    src/data/search-index.json
                  |          |
                  +----------+--> git push --> GitHub Actions
                                                 |  npm ci
                                                 |  npm run build
                                                 |      |
                                                 |      v
                                                 |    dist/
                                                 |      |
                                                 +------+--> GitHub Pages
                                                                |
                                                                |  HTTPS
                                                                v
                                                       username.github.io
                                                                |
                                          +---------------------+----------------+
                                          |  React app renders content           |
                                          |  Visitor types a query               |
                                          |    |- keyword search  (instant)      |
                                          |    +- semantic search (self-hosted    |
                                          |         model, ~22 MB, then cached)   |
                                          +--------------------------------------+
```

Read that as three columns with a clean handoff between each. Nothing in the middle
column runs code you wrote *at request time* — GitHub Pages only hands over files.
All of your logic runs either on the left (build time) or the right (the browser).

## The two halves, and why the split matters

|  | Build time (Python) | Request time (JavaScript) |
| --- | --- | --- |
| Runs on | Your laptop, or a CI runner | The visitor's machine |
| Runs how often | When you change content | Every search |
| Can be slow | Yes — seconds are fine | No — must feel instant |
| Can be large | Yes — PyTorch is 2 GB, who cares | No — every byte is a download |
| Has secrets | Could, but doesn't need any | **Never.** Everything here is public. |

Every design question in this project resolves to: *which column does this belong in?*
Expensive, rare, and private goes left. Cheap, frequent, and public goes right.

## Repo layout

```
<username>.github.io/
├── .github/
│   └── workflows/
│       └── deploy.yml           # builds and publishes on push to main
├── content/                     # the single source of truth for site text
│   ├── about.md
│   ├── projects/
│   │   ├── project-one.md
│   │   └── project-two.md
│   ├── experience/
│   └── education/               # degrees, grades; not searchable
├── docs/                        # these planning docs
├── ml/                          # build-time Python, never runs in CI
│   ├── build_index.py           # reads content/, writes src/data/search-index.json
│   ├── chunking.py              # splits bodies into embeddable pieces
│   ├── build_og_image.py        # public/og.png from about.md (name, tagline, focus:, location)
│   └── requirements.txt
├── public/                      # copied to the site root verbatim
│   ├── models/Xenova/all-MiniLM-L6-v2/   # self-hosted weights (~22.6 MB)
│   ├── og.png                   # link-preview card (generated)
│   ├── robots.txt               # deliberately allows every crawler
│   ├── sitemap.xml
│   └── favicon.svg
├── scripts/
│   ├── check-content.mjs        # runs the content loaders at build time; bad file = failed build
│   ├── prerender.mjs            # after vite build: renders the app into dist/index.html
│   └── build-llms.mjs           # after vite build: dist/llms.txt, and checks the JSON-LD
├── src/
│   ├── main.tsx                 # browser entry; hydrates the prerendered HTML
│   ├── entry-server.tsx         # Node entry for prerender.mjs; never shipped
│   ├── App.tsx                  # page composition
│   ├── components/
│   │   ├── Nav.tsx              # sticky nav, scroll-spy, search box, theme toggle
│   │   ├── SearchOverlay.tsx    # the search UI (Ctrl+K)
│   │   ├── ThemeToggle.tsx      # system / light / dark
│   │   ├── About.tsx
│   │   ├── Projects.tsx         # 2-col grid, domain filter, archive toggle
│   │   ├── ProjectCard.tsx
│   │   ├── ProjectFilter.tsx    # DOMAIN chips, not tags
│   │   ├── ShowMore.tsx         # archived-item disclosure
│   │   ├── Experience.tsx
│   │   ├── Education.tsx
│   │   ├── Prose.tsx            # markdown renderer
│   │   └── Contact.tsx          # links + Google Form
│   ├── data/
│   │   └── search-index.json    # GENERATED by ml/build_index.py - committed
│   ├── lib/
│   │   ├── content.ts           # ALL content access goes through here
│   │   ├── search.ts            # keyword + semantic, scoring, merging
│   │   ├── embedder.ts          # transformers.js, self-hosted weights
│   │   ├── theme.ts             # theme state + persistence
│   │   ├── useScrollSpy.ts      # IntersectionObserver nav highlighting
│   │   └── useRevealOnNavigate.ts  # expands archived items for deep links
│   └── styles.css
├── index.html
├── package.json
├── tsconfig.json
└── vite.config.ts
```

### Two files that carry the architecture

**`src/lib/content.ts`** is the seam between "where content comes from" and "how it
gets displayed". It reads Markdown from disk at build time:

```ts
const files = import.meta.glob('../../content/**/*.md', {
  query: '?raw', import: 'default', eager: true,
})
```

If content ever moves to a Flask + Postgres backend, this file becomes a `fetch()`
and every component above it is untouched. That is the whole reason it exists as a
separate file rather than being inlined into components — it is the designated place
for that change to happen.

**`ml/build_index.py`** is the seam between content and search. It is the only thing
that knows how text becomes vectors. Its output contract — the shape of
`search-index.json` — is what `src/lib/search.ts` depends on, *not* the model or the
library. Swap the model, keep the contract, and the frontend doesn't change.

### Prerendering

The picture above says "React app renders content" in the browser. That is still true,
but it is no longer the only place. `npm run build` finishes with
`scripts/prerender.mjs`, which bundles `src/entry-server.tsx` for Node, calls
`renderToString`, and writes the result into `<div id="root">` in `dist/index.html`.
The browser then *hydrates* that markup (`hydrateRoot` in `src/main.tsx`) rather than
building the page from nothing.

Why: `robots.txt` invites AI assistants and crawlers, and most of them never run
JavaScript. They used to receive a title and an empty div. Now the full text is in
the HTML, archived roles and projects included (rendered with the `hidden` attribute).
`scripts/build-llms.mjs` also writes `/llms.txt`, the same content as plain Markdown,
from the same loaders in `content.ts`.

It is a second Vite build, not a dev-mode module load, because an imported image
must resolve to the same hashed `/assets/` URL the client bundle uses. The script
checks that every asset the markup references exists in `dist/`.

This is still the left column of the table above: it runs once at build time, and
GitHub Pages still only hands over files. The cost is one rule for components, spelled
out in `CLAUDE.md`: nothing may touch `window` or `document` during render, and the
first client render must match the server's.

## The searchable-item contract

The seam between content and search is a single list of items — one entry per project
or experience entry, not per paragraph:

```ts
export type SearchItem = {
  id: string
  kind: 'project' | 'experience' | 'about'
  title: string
  summary: string
  tags: string[]
  text: string       // full body — keyword-indexed, never displayed
  url: string        // '#nafnet-deblur' — where a result scrolls to
}

export function getSearchItems(): SearchItem[]
```

Everything downstream consumes this shape. MiniSearch indexes it directly;
`ml/build_index.py` chunks and embeds the same content into
`src/data/search-index.json`.

**16 items → 67 chunks** (a card chunk plus one per bullet). About is excluded from
both — see
[05-search-design.md](05-search-design.md#about-is-deliberately-not-indexed). That
exclusion is duplicated in `content.ts` and `build_index.py` and must stay in sync.

## Data flow when someone searches

1. Visitor hits Ctrl+K or clicks the nav search box. The overlay opens, and that is
   when the lazy `import()` of the embedding model starts.
2. They type. MiniSearch scores title, summary, tags and body. Results render on every
   keystroke.
3. When the model is ready, the query is embedded and dot-producted against all 67
   chunks; each item takes its best chunk's score.
4. Semantic and keyword results merge, deduped by id, and re-render in place.
5. Enter sets `location.hash` to `item.url`. If the target is an archived item,
   `useRevealOnNavigate` expands its section first, then scrolls.

Step 2 is the load-bearing one for user experience. Search is *never* broken or blank
while the model loads — it gets smarter a few seconds in, and if the model never loads
at all, search still works.

## What this architecture deliberately does not do

- **No server.** Nothing to deploy twice, nothing to wake up, nothing to pay for.
- **No database.** No schema to migrate, no connection string to leak.
- **No secrets.** There is nowhere to put one, so there is nowhere to leak one from.
- **No ML in CI.** The deploy pipeline is a plain Node build, the most reliable thing
  GitHub Actions does. PyTorch never touches it.
- **No third-party runtime dependency.** The model and the ONNX runtime are both served
  from this site.

Each of those is a thing that cannot break, because it isn't there. For a site whose
job is to be online and fast when a stranger clicks a link, that is the feature.
