# CLAUDE.md

Portfolio site for Vaibhav Mahapatra. React + TypeScript + Vite + Tailwind v4, static,
deployed to GitHub Pages at https://vai-bhav-m.github.io.

Read [`README.md`](README.md) for what the repo is, and [`docs/`](docs/) for why things
are the way they are. **The docs describe the system as built, not as planned** — they
were rewritten after implementation.

---

## Commands

```powershell
npm run dev -- --host   # dev server + a LAN URL for phone testing
npm run build           # types, content check, vite build, prerender, llms.txt
npm run preview         # serves dist/ — what Pages will actually serve
npm run check           # types + content check, fast

npm run build:index     # regenerate search vectors  (needs .venv)
npm run build:og        # regenerate public/og.png    (needs .venv)
npm run build:assets    # both
```

## Two Pythons on this machine — use the right one

`python` on PATH is an **MSYS2 build**. Its venv reports platform `mingw_x86_64`, and
PyTorch only publishes `win_amd64` wheels, so `pip install torch` finds nothing and
tries to build from source.

Always use the venv, which was created from real CPython via `py -3.11`:

```powershell
.venv\Scripts\python.exe ml/build_index.py
```

Recreating it:

```powershell
py -3.11 -m venv .venv
.venv\Scripts\python.exe -m pip install torch --index-url https://download.pytorch.org/whl/cpu
.venv\Scripts\python.exe -m pip install -r ml/requirements.txt
```

Install CPU-only torch first — the default wheel pulls ~2 GB of CUDA that is never used.

---

## Things that look wrong but are deliberate

Do not "fix" these without reading the linked rationale.

| | Why |
| --- | --- |
| **About is excluded from search**, in `src/lib/content.ts` *and* `ml/build_index.py` | Generic bio prose scored 0.336 on "fluid dynamics" — noise crowding out real hits. **Both files must stay in sync.** |
| **`env.allowRemoteModels = false`** in `src/lib/embedder.ts` | Load-bearing. Without it a broken local model path silently falls back to the HF CDN, and self-hosting breaks invisibly. |
| **`ml/build_index.py` never runs in CI** | Installing PyTorch on every deploy would add minutes and be the most fragile step. The index is committed instead. |
| **`public/robots.txt` allows every AI crawler** | Job-seeking site; being found is the point. Do not harden it. |
| **Filtering uses `domain`, not `tags`** | 26 tags across 9 projects, 20 used once. A chip matching one item is a label, not a filter. |
| **`neutral` is retuned** in `src/styles.css` | The "perception overlay" palette. Every `neutral-*` class is a cool slate, not Tailwind grey; `sky` and `amber` are defaults. Recolour by editing the scale, not the components. See [docs/03](docs/03-features-and-ui.md#design-perception-overlay). |
| **Tags are never displayed** | Search-only metadata. As chips they looked clickable next to the domain filter but did nothing, and repeated the bold terms in the bullets. See [docs/03](docs/03-features-and-ui.md#tags-are-not-shown). |
| **Resume PDF is gitignored** | Carries a phone number; `public/` is world-readable and indexed. |
| **Text below `<!-- search-only -->` is indexed but never shown** | Lets a card stay short without its detail dropping out of search. Split in `content.ts` *and* `build_index.py`; **both must stay in sync.** See [Search-only detail](#search-only-detail). |
| **`search()` is async and guards stale responses** | Seam for the embedding layer, which genuinely is async. |
| **Archived items are rendered with `hidden`**, not left out of the DOM | So the prerendered HTML carries every role and project. `Projects.tsx` and `Experience.tsx` always map the full list; do not go back to rendering only the visible ones. |
| **`ThemeToggle` starts as `'system'` and reads the stored theme in an effect** | Reading `localStorage` in the initialiser renders differently from the prerendered HTML and fails hydration. The page colours are unaffected: the inline script in `index.html` sets those. |
| **`<link rel="alternate">` to `llms.txt` is an absolute URL** | The file exists only after a build, and Vite tries to bundle a root-relative `href`. |

---

## Prerendering (the page works without JavaScript)

`npm run build` ends with two scripts that run after `vite build`:

- **`scripts/prerender.mjs`** bundles `src/entry-server.tsx` for Node, renders the app
  with `renderToString`, and writes the HTML into `<div id="root">` in `dist/index.html`.
  `src/main.tsx` then hydrates it (`hydrateRoot`); in `npm run dev` the root is empty and
  it falls back to `createRoot`. Readers that never run JavaScript (AI assistants, most
  crawlers) used to get a title and an empty div.
- **`scripts/build-llms.mjs`** writes `dist/llms.txt`, the same content as plain
  Markdown, through the loaders in `src/lib/content.ts`. Visible `body` only: nothing
  below a search-only marker, and no resume link. It also fails the build if the JSON-LD
  `Person` block in `index.html` disagrees with `content/` (name, email, socials,
  current role, schools). `knowsAbout` and the meta description are not checked; update
  them by hand when `about.md` changes.

Both fail the build with a named reason rather than shipping a blank or stale page. Do
not remove them from the build script.

### The SSR-safety rule for components

Every component now also runs once in Node, at build time. So:

- **No `window`, `document`, `localStorage`, `matchMedia` or `navigator` at module top
  level or during render.** Effects and event handlers only. Everything in
  `src/lib/theme.ts` counts.
- **The first client render must produce the same markup as the server.** Anything that
  depends on the browser (stored theme, scroll position, the URL hash) starts from a
  fixed default in `useState` and is corrected in `useEffect`.
- **Keep `@huggingface/transformers` behind the dynamic import** in `embedder.ts`.
- `src/entry-server.tsx` and `src/main.tsx` must render the same tree.

A violation shows up as a failed `npm run build` (server threw) or as a hydration error
in the browser console under `npm run preview`. Check the console there after touching
anything stateful; `npm run dev` does not hydrate and will not show it.

---

## Content

Markdown + YAML frontmatter under `content/` — `about.md`, `projects/*.md`,
`experience/*.md`, `education/*.md`. React renders from these files and the indexer reads
the same ones, so search cannot drift from the page. Education, like About, is not
searchable (in `content.ts` and `build_index.py` alike).

A frontmatter value containing `: ` must be quoted, or the YAML is invalid. Content is
parsed in the visitor's browser, so a bad file used to pass the build and ship a **blank
page**. `scripts/check-content.mjs` now runs the same loaders inside `npm run build` (and
`npm run check`), failing with the file's name. Do not remove it from the build script.

### Writing style

Every entry must read like it was written by the same person in one sitting. These rules
describe the content as it stands (Dec 2026); match them when adding or editing anything.

- **Voice.** About is first person and conversational. Everything else is impersonal
  résumé voice: no "I", "my", "we" or "our".
- **Summary** (frontmatter): one sentence, about 15 to 35 words, saying what it is and its
  headline result, with a number if there is one. Never shown on a card; it is the search-result
  snippet, clamped to two lines, so it must stand alone and lead with the key point. Quote it
  if it contains `: `.
- **Body:** an optional one-line context sentence (`Under **Prof. X**, University.`,
  `Formerly Sahay AI, Inc.`), then a flat bullet list. No `##` headings.
- **Bullets:** 2 or 3 per entry, one sentence each, roughly 10 to 35 words. Start with a
  past-tense action verb (*Developed*, *Benchmarked*, *Trained*), or a present participle
  for ongoing work (*Productionizing*). No bold "Label:" lead-ins.
- **Bold** marks one or two things per bullet: the key technique or the key number. Not
  whole phrases.
- **Numbers** as digits with units: `83% mIoU`, `2.19x`, `USD 4,000`, `14 to 33 AP`.
- **American spelling** (*modeled*, *labeled*, *optimize*). No em dashes anywhere in
  `content/`; use a colon, a comma or two sentences.
- **More detail than fits?** Put it under a `<!-- search-only -->` line (below). The
  visible part still follows these rules; the hidden part only needs to be accurate,
  one claim per bullet.

### Search-only detail

A body may contain one line reading exactly `<!-- search-only -->`. Everything above it is
shown on the card; everything below it is embedded and keyword-indexed but never
rendered. Use it to keep a card at 3 bullets without losing searchable detail. Write the
hidden part as one-claim bullets: the indexer embeds each bullet separately, and a
bullet that bundles several claims averages them all away.

A search hit on hidden text lands on a card that doesn't visibly say it, so keep hidden
bullets elaborating on what the card shows, not introducing unrelated work. The split
is implemented twice, in `src/lib/content.ts` (`SEARCH_ONLY`) and `ml/build_index.py`
(`SEARCH_ONLY`). **Both must stay in sync.**

**All content access goes through `src/lib/content.ts`.** It is the single seam where
"where content comes from" is decided. Components must not import Markdown directly.

Project frontmatter needs `domain` (required — build fails without it, naming the file).
`archived: true` hides an item behind a "Show N earlier" toggle while keeping it
searchable. It is still in the page's HTML (with the `hidden` attribute) and in `llms.txt`.

### After ANY change under `content/`

```powershell
npm run build:index
```

…and commit `src/data/search-index.json`. Forgetting means the live site shows text that
search cannot find — a silent failure with no error anywhere.

`summary` is **not shown on cards** (it restated the bullets). It is the search-result snippet
and the first thing embedded, so search quality is summary quality.

---

## Windows / tooling gotchas

**Never round-trip source files through PowerShell `Get-Content`/`Set-Content`.** It reads
UTF-8 as cp1252 and re-encodes: `©` → `Â©`, `—` → `â€”`, plus a stray BOM. Use `sed`,
Python, or the Edit tool. This has already shipped broken text once.

**`git commit -m` with a PowerShell here-string breaks** on embedded quotes — PowerShell
re-splits the argument. Write the message to a file and use `git commit -F`.

**Git uses Windows OpenSSH**, set via `core.sshCommand`. Git's bundled MSYS2 `ssh.exe`
cannot reach the Windows ssh-agent, which produces `Permission denied (publickey)` even
when `ssh -T git@github.com` succeeds.

**PowerShell reports native stderr as a failure.** `git push` "errors" that end with
`main -> main` succeeded.

**First `npm run dev` after a dependency change takes ~2 minutes** — Vite pre-bundles
onnxruntime-web. Subsequent starts are <1s.

---

## Deploying

Push to `main`. GitHub Actions builds and publishes; nothing else to do.

Pages **Source must be "GitHub Actions"**, not "Deploy from a branch". If it reverts, the
site serves the repo verbatim and renders blank — the tell is deployed HTML referencing
`/src/main.tsx` instead of `/assets/index-*.js`.

Run `npm run build` locally before pushing. A failing build blocks the deploy, and the
Actions log is a worse place to read the same error.

---

## Known incomplete

- Open points from the site review (project order, links/video, role labels, visuals
  branch): see [`docs/04-roadmap.md`](docs/04-roadmap.md#what-is-actually-left).

Deliberately not built: service worker / offline, per-project routes, analytics, any
backend. See [`docs/01-decisions.md`](docs/01-decisions.md).

---

## Working style

Verify rather than assume — this project has had several bugs that looked fine and were
not (silent model truncation, CDN fallback, encoding corruption, a green workflow
publishing nothing). Where a claim is checkable, check it and show the numbers.
