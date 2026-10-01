# Component Prototyping Workflow

A reusable playbook for prototyping new component styles in this repo (SvelteKit +
Tailwind + PostCSS), based on the "physical button" task. It covers how to read the
site's style, where to put throwaway previews, how to start a preview server in a
worktree, how to verify visually on this headless host, and the gotchas that cost
time.

---

## 1. Findings — this site's style

Read before styling anything; match these tokens so new components feel native.

| Aspect               | Value                                                                                                                                                   |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Base surface         | `bg-zinc-900` `#18181b` (`+layout.svelte` `.base-background`)                                                                                           |
| Glass panel          | `.glass` in `src/app.css`: `rgba(255,255,255,.07)` bg, `1px solid rgba(255,255,255,.08)` border, `border-radius: 1.25rem`, `backdrop-filter: blur(6px)` |
| Text                 | `zinc-100/200/300` primary, `zinc-400/500` secondary, `zinc-600` faint                                                                                  |
| Accent               | `blue-300` `#93c5fd` (also `blue-200`); used for links and glow                                                                                         |
| Radius               | `rounded-2xl` (1rem) / `1.25rem`; pills for tags                                                                                                        |
| Font                 | **Quicksand** (`body` in `app.css`), loaded from `/fonts/quicksand.css`                                                                                 |
| Icons                | Material Icons Round + Outlined + FA brands (loaded in `+layout.svelte`)                                                                                |
| Technique            | `<style lang="postcss">` with `@apply` + SCSS-like nesting (`&:hover`)                                                                                  |
| Existing hero button | `+page.svelte`: `border-4 border-zinc-200 rounded-2xl`, hover inverts to `bg-zinc-200 text-zinc-900` + animated blue blur glow (`::after`)              |
| Layout               | `main` has `max-width:1600px`, `z-index:10`; fixed header ~64px; backgrounds (`base/gradient/starfield/cover`) are fixed layers at z-index 0–3          |

Conventions: Prettier (tabs), ESLint, `lang="postcss"` in component `<style>`, props
typed in `<script lang="ts">`.

## 2. Findings — environment & harness

- **Install deps first.** Worktrees start with no `node_modules`. `npm install`
  works; npm may print `allow-scripts` warnings for `esbuild` / `@sveltejs/kit`
  postinstalls but `vite build` / `svelte-check` still run correctly.
- **`svelte-check` needs env vars.** `src/lib/server/data.ts` imports
  `DB_URL` / `API_KEY` from `$env/static/private`. Without a `.env` they are
  "no exported member" errors. `.env` is gitignored — create one locally with
  placeholders (`!.env.example` is whitelisted in `.gitignore`).
- **Port collisions across worktrees are normal.** 5173/5174 may be held by other
  threads' dev servers. Pin a free port explicitly.
- **Dev server:**
  - `bb dev show` / `bb dev status` — inspect.
  - `bb dev enable <projectId> --command "npm run dev -- --port 5180 --strictPort" --port 5180`
  - `bb dev up` / `bb dev down` / `bb dev logs`.
  - The Dev Router gateway (default `127.0.0.1:7777`) may **not** be listening in a
    headless host; if `curl http://p<port>.localhost:7777/...` returns `000`, fall
    back to `http://localhost:<port>/...` directly and/or the Dev Router panel in
    the left nav.
- **`bb browser-automation` needs Chrome**, which this host lacks. Use the
  Playwright-browser cache instead (see §5).
- **No default codegraph index** for this project — use Read/Grep/Glob.

## 3. Optimal workflow (repeatable)

1. **Recon (match the style).** Read `src/app.css`, `tailwind.config.js`,
   `src/routes/+layout.svelte`, `+page.svelte`, and 2–3 existing components
   (`src/lib/components/*.svelte`). Note colors, radii, fonts, `@apply` usage,
   and how states (hover/focus/disabled) are handled.
2. **Build a real, reusable component** in `src/lib/components/<Name>.svelte` with
   typed props (`variant` / `size` / state), `<slot />` for content, and a
   `lang="postcss"` style block. Prefer CSS custom properties per variant so the
   base rules stay in one place.
3. **Add throwaway preview routes** that inherit the real `+layout.svelte`
   (starfield, glass, header/footer) so you judge components _in context_:
   - `src/routes/prototypes/+page.svelte` — index linking sub-pages.
   - `src/routes/prototypes/<thing>/+page.svelte` — polished variations.
   - `src/routes/prototypes/lab/+page.svelte` — rough, self-contained experiments.
     Add `<meta name="robots" content="noindex" />` and clear "safe to delete" notes.
4. **Wire the dev server on a free port** (§2), then verify with `curl` for 200s.
5. **Verify visually** with the cached Chromium (§5): full-page shots for layout,
   and `playwright-core` for hover / `:active` / drag states.
6. **Type-check and build:** `npm run check` and `npm run build`.
7. **Also produce a standalone HTML preview** and show it inline in chat with the
   `inline-vis` directive (see §6) so the user can poke it without a server.
8. **Cleanup** when the user has picked a direction: delete throwaway routes,
   temp scripts and screenshots; keep only the real component.

## 4. The physical-button CSS recipe (the pattern that worked)

Raised look = a **stack of shadows**; pressed look = **invert the stack + move the cap**.

```css
/* raised */
box-shadow:
	inset 0 1px 0 var(--top-gloss),
	/* bright top bevel */ inset 0 -2px 2px var(--bottom-shade),
	/* dark under-lip */ 0 var(--lift) 0 -1px var(--edge),
	/* hard cast edge = cap thickness */ 0 calc(var(--lift) + 6px) 14px rgba(0, 0, 0, 0.45); /* soft contact shadow */

/* pressed */
transform: translateY(var(--travel));
box-shadow:
	inset 0 3px 7px rgba(0, 0, 0, 0.7),
	/* recessed */ inset 0 -1px 0 rgba(255, 255, 255, 0.06),
	0 1px 0 -1px var(--edge);
```

Key mechanics:

- Drive everything from CSS vars (`--hi/--face/--lo`, `--lift`, `--travel`,
  `--radius`, `--top-gloss`, `--led`) so variants are a few overrides.
- Face = `linear-gradient(180deg, --hi, --face, --lo)` (light from above).
- Hover: `filter: brightness(1.09)`, `translateY(-1px)`, bigger shadow + faint
  accent glow — keep it _subtle_.
- Knob variant: radial gradient + a `::before`/`.cap` indicator line.
- Give `[data-pressed="true"]` the same rules as `:active` so latched toggles read
  as pressed.
- Accessibility: `aria-pressed` for toggles, `:focus-visible` ring, honor
  `disabled`.

## 5. Verifying visually on this host (no system Chrome)

Playwright browsers are cached; use them directly.

```sh
CHROME=$(find ~/.cache/ms-playwright -maxdepth 3 -type f -name chrome | sort | tail -1)

# Full-page screenshot (tall window captures more of the page)
"$CHROME" --headless=new --no-sandbox --disable-gpu --hide-scrollbars \
  --force-device-scale-factor=1 --window-size=1280,2400 \
  --virtual-time-budget=5000 \
  --screenshot=/tmp/opencode/shot.png "http://localhost:5180/prototypes/buttons"
```

`playwright-core` is available in the npx cache; use it for **hover / active / drag**
states that `--screenshot` can't reach:

```js
const { chromium } = require('/home/hazelnut/.npm/_npx/<hash>/node_modules/playwright-core');
const b = await chromium.launch({
	executablePath: CHROME,
	args: ['--no-sandbox', '--disable-gpu']
});
const p = await b.newPage({ viewport: { width: 1100, height: 800 } });
await p.goto('http://localhost:5180/prototypes/buttons', { waitUntil: 'networkidle' });
const btn = p.locator('button.phys-btn', { hasText: 'Hover me' }).first();
await btn.hover(); // hover state
await p.mouse.down(); // :active / pressed state
```

Rediscover paths with `find` if they move — don't hardcode blindly. Read the
resulting PNGs with the image-reading tool; delete them when done.

## 6. Inline preview in chat

Write a **self-contained** HTML file (inlined CSS + JS, no build step) and emit the
directive as its own line — not in a code fence:

```text
::inline-vis{source="thread-storage" file="reports/<name>.html" height="900"}
```

Use `source="thread-storage"` (path under `$BB_THREAD_STORAGE/reports/`) for
read-only throwaway previews, or the default workspace source for a file you want
to keep. Standalone HTML should replicate the component CSS and wire up real
`data-toggle` / drag JS so the preview is interactive.

## 7. Gotchas that cost time

- **Don't parallel-edit the same file.** Two `edit` calls to one file in the same
  batch can race and silently drop one. Edit a file sequentially.
- **Verify large files after writing.** A big `write` can land truncated (a missing
  closing `</style>` broke type-check). Check the tail / `wc -l`.
- **`@apply grid` inside a class named `.grid`** → PostCSS circular-dependency
  error. Use `display: grid` for a rule named after the utility.
- **Svelte components don't accept arbitrary attributes as props.** `aria-label`
  on `<PhysicalButton>` becomes an unknown prop and fails `svelte-check`. Either
  declare a prop (e.g. `label`) and forward it, or type `$$restProps`.
- **`bb dev up` reports "running" while `bb dev status` shows none** when the
  terminal dies; re-run and read `bb dev logs` for the real port/errors.
- **Autoplay/hover can't be captured with `--screenshot`.** Use Playwright.

## 8. Reference implementation

- `src/lib/components/PhysicalButton.svelte` — the component.
- `src/routes/prototypes/buttons/+page.svelte` — variations, sizes, states, usage.
- `src/routes/prototypes/lab/+page.svelte` — throwaway controls.
- `$BB_THREAD_STORAGE/reports/button-prototypes.html` — standalone inline preview.
