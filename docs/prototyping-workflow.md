# Component Prototyping Workflow

A reusable playbook for prototyping new component styles in this repo (SvelteKit +
Tailwind + PostCSS). Written from the "physical button" task and refined on the
"physical ↔ glass button spectrum" task. It covers how to read the site's style,
where to put throwaway previews, how to start a preview server in a worktree, how
to verify visually on this headless host, and the gotchas that cost time.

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

Notes from the button-spectrum pass:

- The hero button sits in a `.hero-cta` wrapper carrying pointer **parallax**
  (`translate3d` from a `svelte/motion` spring). Keep that wrapper's own stacking
  context if you restyle the CTA, so a glow can still paint behind the button.
- Split a multi-variant component across three axes of CSS custom properties:
  **`variant`** = structure (shadows/blur/background), **`tone`** = colour
  (`--face-*`, `--tint`, `--ink`, `--glow`), **`size`** = scale (`--radius`,
  `--lift`, `--travel`, padding, font-size). A combination is then a few overrides.

## 2. Findings — environment & harness

- **Install deps first.** Worktrees start with no `node_modules`. `npm install`
  works; npm may print `allow-scripts` warnings for `esbuild` / `@sveltejs/kit`
  postinstalls but `vite build` / `svelte-check` still run correctly.
- **`svelte-check` needs env vars.** `src/lib/server/data.ts` imports
  `DB_URL` / `API_KEY` from `$env/static/private`. Without a `.env` they are
  "no exported member" errors. `.env` is gitignored — create one locally. There is
  **no committed `.env.example`** (despite the `!.env.example` entry in
  `.gitignore`), so write the file yourself; any placeholder value works for
  check/build: `DB_URL=…`, `API_KEY=…`.
- **Port collisions across worktrees are normal — and the tracked default can be
  one of them.** Observed in one session: 5173, 5174 **and 5180** all held by other
  threads. The stored config defaulted to 5180, which belonged to the _earlier
  "Physical buttons" worktree_, so this worktree's server silently failed to bind.
  `bb dev show` is per-worktree (`"worktreeOnly": true`), so repin safely with
  `bb dev enable <projectId> --command "npm run dev -- --port <free> --strictPort" --port <free>`,
  then `bb dev up`.
- **An HTTP 200 does not prove it is _your_ server.** The app uses `adapter-static`
  with `fallback: 'index.html'`, so another worktree's dev server answers any
  unknown path with _its own_ SPA shell and a 200. Verify identity before trusting
  curl — compare the title (or grep a unique string):
  `curl -s http://localhost:<port>/prototypes/buttons | grep -oE '<title>[^<]*</title>'`.
- **Dev server:**
  - `bb dev show` / `bb dev status` — inspect (show = config, status = live terminal).
  - `bb dev enable <projectId> --command "npm run dev -- --port <free> --strictPort" --port <free>`
  - `bb dev up` / `bb dev down` / `bb dev logs`.
  - `bb dev up` can report _"running in terminal …"_ while `bb dev status` /
    `bb dev logs` say _"No tracked dev server running"_ (the terminal died). If curl
    still returns 200, check the title — you are probably hitting **another
    worktree's** server — then `bb dev up` again and read `bb dev logs` for the real
    port/URL.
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
   typed props (`variant` / `size` / `tone` / state), `<slot />` for content, and a
   `lang="postcss"` style block. Prefer CSS custom properties per variant so the
   base rules stay in one place. If the task spans two themes (e.g. physical ↔
   glass), make **one** component with a `variant` spectrum rather than N copies
   (§4).
3. **Add throwaway preview routes** that inherit the real `+layout.svelte`
   (starfield, glass, header/footer) so you judge components _in context_:
   - `src/routes/prototypes/+page.svelte` — index linking sub-pages.
   - `src/routes/prototypes/<thing>/+page.svelte` — polished variations.
   - `src/routes/prototypes/lab/+page.svelte` — rough, self-contained experiments.
     Add `<meta name="robots" content="noindex" />` and clear "safe to delete" notes.
   - These routes do **not** break `npm run build`: only the root page sets
     `prerender = true`, and the `index.html` fallback covers the rest.
4. **Wire the dev server on a free port** (§2), then confirm the response is _your_
   app — check `<title>` / a unique string, not just an HTTP 200.
5. **Verify visually** with the cached Chromium (§5): full-page shots for layout
   and depth, and `playwright-core` for hover / `:active` / drag states. Screenshot
   a **container**, not a bare button, so cast shadows aren't clipped (§5).
6. **Type-check and build:** `npm run check` and `npm run build`.
7. **Also produce a standalone HTML preview** and show it inline in chat with the
   `inline-vis` directive (see §6) so the user can poke it without a server.
8. **Cleanup** when the user has picked a direction: delete throwaway routes,
   temp scripts and screenshots; keep only the real component.

## 4. The physical ↔ glass button recipe

Two materials, one skeleton. Both raise a **cap** off an invisible base; the
difference is _how_ depth is faked.

### Physical — depth from a hard lip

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

### Glass — depth from a soft bloom

No lip. A translucent face + `backdrop-filter` + a bright inner top highlight; the
button floats on a blurred shadow, and hover adds an accent bloom.

```css
.glass-face {
	background: linear-gradient(
		180deg,
		rgb(var(--tint) / 0.22),
		rgb(var(--tint) / 0.06) 55%,
		rgb(var(--tint) / 0.02)
	);
	border: 1px solid var(--border);
	backdrop-filter: blur(25px) saturate(1.3);
	box-shadow:
		inset 0 1px 0 rgba(255, 255, 255, 0.4),
		inset 0 -1px 0 rgba(255, 255, 255, 0.04),
		0 10px 30px rgba(0, 0, 0, 0.4);
}
```

**Hybrid** = the glass face above **plus** the physical lip shadows
(`0 var(--lift) 0 -1px …`) and a softer `backdrop-filter`. It is usually the best
bridge between the two: it keeps the site's translucent + blue-bloom language while
adding real physical weight.

### Layer the DOM so glow is deterministic

Don't hang the glow off `::after { z-index: -1 }` — it only works when an ancestor
happens to create the right stacking context. Use a sibling layer + `isolation`:

```html
<button class="proto-btn" data-variant="hybrid" data-tone="accent">
	<span class="pb-glow" aria-hidden="true"></span>
	<span class="pb-face">
		<span class="pb-sheen" aria-hidden="true"></span>
		<span class="pb-content"><slot /></span>
	</span>
</button>
```

```css
.proto-btn {
	isolation: isolate; /* traps the glow in this button's stacking context */
}

.pb-glow {
	/* absolute, inset: -3px, blurred accent radial — paints before .pb-face */
}

.pb-face {
	position: relative; /* still above the glow; owns background + shadows */
}
```

### Key mechanics

- Drive everything from CSS vars (`--face-hi/--face-mid/--face-lo`, `--lift`,
  `--travel`, `--radius`, `--top-gloss`, `--tint`, `--border`, `--glow`) so
  variants are a few overrides.
- Face = `linear-gradient(180deg, --face-hi, --face-mid, --face-lo)` (light from above).
- **Name the two shadow stacks as vars** (`--rest-shadow` / `--press-shadow`) and
  apply them once. The pressed rule then collapses to one selector covering both
  `:active` and `[data-pressed="true"]`, and each variant is just two values:

  ```css
  .pb-face {
  	box-shadow: var(--rest-shadow, none);
  }

  .proto-btn:not(:disabled):active .pb-face,
  .proto-btn[data-pressed='true'] .pb-face {
  	transform: translateY(var(--travel));
  	box-shadow: var(--press-shadow, var(--rest-shadow));
  }
  ```

- Hover: `filter: brightness(1.1)`, `translateY(-1px)`, bigger shadow + faint
  accent glow — keep it _subtle_.
- Scale `--lift` / `--travel` / `--radius` **together** per size so a small button
  still reads as the same material (an `sm` cap with an `lg` lip looks broken).
- Knob variant: radial gradient + a `::before`/`.cap` indicator line.
- Accessibility: `aria-pressed` for toggles, `:focus-visible` ring
  (`outline: 2px solid rgb(var(--glow)); outline-offset: 4px`), honor `disabled`,
  and gate transitions behind `prefers-reduced-motion`.

## 5. Verifying visually on this host (no system Chrome)

Playwright browsers are cached; use them directly (the `chrome` binary sits under a
`chrome-linux64/` subdir the find pattern must reach):

```sh
CHROME=$(find ~/.cache/ms-playwright -maxdepth 3 -type f -name chrome | sort | tail -1)

# Full-page screenshot (tall window captures more of the page)
"$CHROME" --headless=new --no-sandbox --disable-gpu --hide-scrollbars \
  --force-device-scale-factor=1 --window-size=1280,2400 \
  --virtual-time-budget=5000 \
  --screenshot=/tmp/opencode/shot.png "http://localhost:<port>/prototypes/buttons"
```

`playwright-core` is available in the npx cache; use it for **hover / active / drag**
states that `--screenshot` can't reach:

```js
const { chromium } = require('/home/hazelnut/.npm/_npx/<hash>/node_modules/playwright-core');
const b = await chromium.launch({
	executablePath: CHROME,
	args: ['--no-sandbox', '--disable-gpu']
});
const p = await b.newPage({ viewport: { width: 1100, height: 900 }, deviceScaleFactor: 2 });
await p.goto('http://localhost:<port>/prototypes/buttons', { waitUntil: 'networkidle' });
// Screenshot a CONTAINER, not the bare button — element shots clip box-shadow.
await p.locator('.grid').first().screenshot({ path: '/tmp/opencode/spectrum.png' });
const btn = p.locator('button.proto-btn', { hasText: 'Hover me' }).first();
await btn.hover(); // hover state
await p.mouse.down(); // :active / pressed state
```

- **Element screenshots clip cast shadows.** `locator.screenshot()` crops to the
  element's bounding box, so the outer `box-shadow` that _is_ the physical lip /
  bloom disappears. Capture a parent (`.grid`, a cell, a panel), bump
  `deviceScaleFactor: 2` for detail, or take a full-page / `clip` region instead.
- Rediscover paths with `find` if they move — don't hardcode blindly (there may be
  several `chromium-*` dirs and npx hashes). Read the resulting PNGs with the
  image-reading tool; delete them when done.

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

Two things that make the standalone preview match the real page:

- **Load the font remotely.** The iframe runs from thread storage, so the site's
  `/fonts/quicksand.css` won't resolve. Link Google Fonts instead:
  `<link href="https://fonts.googleapis.com/css2?family=Quicksand:wght@400;500;600;700&display=swap" rel="stylesheet">`
  and fall back to `system-ui, sans-serif`.
- **Replicate the state machine with `data-*`.** Copy the `data-variant/-size/-tone`
  selectors verbatim and toggle `data-pressed` + `aria-pressed` in a few lines of JS
  on click, so latched toggles read exactly like the real component.

## 7. Gotchas that cost time

- **Don't parallel-edit the same file.** Two `edit` calls to one file in the same
  batch can race and silently drop one. Edit a file sequentially.
- **Verify large files after writing.** A big `write` can land truncated (a missing
  closing `</style>` broke type-check). Check the tail / `wc -l`.
- **`@apply <utility>` inside a class named after that utility** (e.g. `@apply grid`
  in `.grid`) → PostCSS circular-dependency error. Use the raw declaration
  (`display: grid`) for a rule whose class name is the utility.
- **Svelte components don't accept arbitrary attributes as props.** `aria-label`
  on `<ProtoButton>` becomes an unknown prop and fails `svelte-check`. Either
  declare a prop (e.g. `label`) and forward it, or type `$$restProps`.
- **ESLint is noisy for `.svelte` + TS, and it's baseline.** `eslint-plugin-svelte3`
  reports `'X' is defined but never used` and `'X' is not defined` for component /
  template usage — the unmodified `src/routes/+page.svelte` already emits these.
  `svelte-check` is the real gate; don't chase them.
- **An HTTP 200 may be another worktree's server.** See §2 — verify the `<title>`.
- **Element screenshots clip box-shadow.** See §5 — capture a container.
- **`bb dev up` reports "running" while `bb dev status` shows none** when the
  terminal dies; re-run and read `bb dev logs` for the real port/errors.
- **Autoplay/hover can't be captured with `--screenshot`.** Use Playwright.

## 8. Reference implementation

An earlier pass (a single "physical button") produced the paths that used to be
listed here, but they live on that branch/worktree — a **fresh worktree from `main`
does not contain them** (this session's started with only `+page.svelte` and
`Skill / Achievement / WorkCard / HomeSection`). Rebuild as needed.

This session's physical ↔ glass spectrum:

- `src/lib/components/ProtoButton.svelte` — one component; variants
  `physical` / `physical-soft` / `hybrid` / `glass-soft` / `glass` / `glass-lens`,
  plus `size` (`sm|md|lg`), `tone` (`neutral|accent`), `pressed`, `disabled`, `label`.
- `src/routes/prototypes/+page.svelte` — index linking the sub-pages.
- `src/routes/prototypes/buttons/+page.svelte` — spectrum, in-context CTA, sizes,
  tones, states (latched toggles + disabled), content (icon / label / icon-only).
- `src/routes/prototypes/lab/+page.svelte` — rough one-offs: keycap, knob, conic
  rim, magnet tilt, spotlight, liquid pill.
- `$BB_THREAD_STORAGE/reports/button-prototypes.html` — standalone inline preview.
