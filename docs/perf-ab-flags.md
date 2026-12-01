# Perf A/B flags

Temporary URL flags for the mobile work-card stutter investigation. Flags
combine and unknown tokens are ignored.

**Phase 3 changed the default.** With no `?perf=` parameter the page now runs
the shipping candidate — the ten `tier1` arms plus `a2` — and an adaptive
monitor may demote a measurably weak device. Any explicit `?perf=` is a manual
selection: exactly the tokens given, no default arms on top, and **no automatic
demotion ever**. An explicit param with no matching arm (for example
`?perf=badge` or `?perf=none`) is the empty control. See
[Phase 3](#phase-3-default-stack--adaptive-tier-2026-12-01) below.

### Phase 3 default at a glance

| URL                    | Arms                | Tier monitor | Badge |
| ---------------------- | ------------------- | ------------ | ----- |
| bare `/`               | `tier1` + `a2` (11) | on           | off   |
| `?perf=tier1,a2`       | the same 11         | off          | off   |
| `?perf=tier1,a2,badge` | the same 11         | off          | on    |
| `?perf=badge`          | none (control)      | off          | on    |
| `?perf=all,badge`      | all 16              | off          | on    |
| `?perf=nope`           | none (control)      | off          | off   |
| `?perf=reset,badge`    | none; clears tier   | off          | on    |

The badge is **opt-in only**: it appears when the `badge` token is present and
never on a bare `/`. Debug UI must not ship to visitors. The adaptive monitor
is independent of it and runs silently on the default stack, so the badge is
not needed to observe a demotion. It is instrumentation and is deleted with
the rest of the scaffolding.

### Cheap / invisible arms

| Flag          | Effect                                                                  | Where                                        |
| ------------- | ----------------------------------------------------------------------- | -------------------------------------------- |
| `30fps`       | Starfield draws at ~30fps; rAF keeps ticking, skipped time is caught up | `src/lib/Starfield.svelte`                   |
| `focusedblur` | Removes `backdrop-filter` from non-focused cards; focused card keeps it | `src/lib/components/CarouselWorkCard.svelte` |
| `smallimg`    | Serves 800×500 `static/works/sm/*.webp` instead of the 1600×1000 files  | `src/lib/components/CarouselWorkCard.svelte` |
| `tightpark`   | Parks the deck at ±1.5 slots under 640px instead of ±3                  | `src/lib/components/CarouselWorkCard.svelte` |
| `panpause`    | Starfield skips draws for 480ms after a carousel pan; warps exempt      | `src/lib/Starfield.svelte`                   |

### Heavy arms (visually degrading, kept as fallback/reference)

| Flag          | Effect                                                               | Where                                        |
| ------------- | -------------------------------------------------------------------- | -------------------------------------------- |
| `nocover`     | Removes the full-viewport `#cover` blur; the vignette gradient stays | `src/routes/+layout.svelte`                  |
| `nobtnblur`   | Removes the 18px blur from all `.glass-face` panels (buttons)        | `src/app.css`                                |
| `nofocusblur` | Also removes the focused card's blur; the whole deck is flat glass   | `src/lib/components/CarouselWorkCard.svelte` |
| `staticgrad`  | Stops the animated `--deg` gradient; angle holds at its 120deg start | `src/routes/+layout.svelte`                  |

### Phase 1: look-preserving middle grounds

Each replaces one heavy arm with a cheap version that should keep the look.
They are the candidate stack (`tier1`), not defaults.

| Flag        | Replaces      | Effect                                                                                                                                                                               | Where                                                               |
| ----------- | ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------- |
| `softstars` | `nocover`     | Drops the `#cover` blur but rasterises the star canvas at 0.5× the clamped DPR (floor 1.0 at DPR2/3), so the upscale keeps the stars soft instead of a blur pass                     | `src/routes/+layout.svelte`, `src/lib/Starfield.svelte`             |
| `gentlebtn` | `nobtnblur`   | `.glass-face` blur 18px → 6px, saturate 1.4 → 1.25, tint alphas +20% so the frost still reads                                                                                        | `src/app.css`                                                       |
| `restblur`  | `nofocusblur` | Focused card keeps its frost at rest and loses it only for 480ms while a pan is in motion (`.is-panning` on `<html>`; never under `prefers-reduced-motion: reduce`)                  | `src/lib/components/WorkCarousel.svelte`, `CarouselWorkCard.svelte` |
| `rotgrad`   | `staticgrad`  | Keeps a slow drift compositor-only: static 170deg gradient on an oversized layer that rotates −5deg ↔ +5deg over 9s instead of animating `--deg` (a per-frame full-viewport repaint) | `src/routes/+layout.svelte`                                         |
| `fadering`  | `snapring`    | Focus ring still eases over 420ms, but as `opacity` on a `.plane::after` copy of the ring shadow, so the compositor owns the fade instead of a per-tick `box-shadow` paint           | `src/lib/components/CarouselWorkCard.svelte`                        |

### Phase 2: compositor-driven pan

| Flag | Effect                                                                                                                                                                                                                                                                                                                                         | Where                                                               |
| ---- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| `a2` | Skips the Svelte `tweened` pan entirely: `go()` writes the final `pan` value once (`duration: 0`) and a CSS `transition: transform 420ms cubic-bezier(0.33, 1, 0.68, 1)` on each `.plane` (plus the veil's `opacity`) animates from the current computed pose. The switch runs on the compositor with zero per-frame style writes from Svelte. | `src/lib/components/WorkCarousel.svelte`, `CarouselWorkCard.svelte` |

`a2` is opt-in, not part of `tier1`: the intended candidate is
`?perf=tier1,a2`. It composes with every existing arm; `tightpark` still clamps
the parked planes (harmless — their transform simply does not change), and
`restblur` / `panpause` still fire from `go()` on tap. Two intended differences:

- **z-index flips at tap time, not mid-tween.** Stacking cannot transition, so
  the incoming card gains the top slot the moment the tap lands instead of when
  the tween crosses its midpoint. The incoming card therefore slides _over_ the
  outgoing one for the whole 420ms rather than passing under it for the first
  half. It reads as the new card sliding in on top; verified on mid-switch
  captures.
- **Easing is CSS `cubic-bezier(0.33, 1, 0.68, 1)`**, the closest stock curve to
  `cubicOut`. At rest the computed transforms are identical to the tweened
  ones (same per-function endpoints), so nothing shifts when the arm is on.

`all` is a convenience token: `?perf=all` expands to every arm above (so the
badge lists all sixteen). Unknown tokens are still ignored.

`tier1` is a **macro, not an arm**: it expands to
`30fps,focusedblur,smallimg,tightpark,panpause,softstars,gentlebtn,restblur,rotgrad,fadering`
— every cheap/invisible arm plus all five middle grounds, without the four
heavy arms. The badge lists the ten expanded arms, not the macro name. This is
the shipping candidate; `all` remains a legacy reference.

`badge` is instrumentation, not an arm: `?perf=badge` (or appended to any arm
list) shows a small overlay in the bottom-left with the active arms, a rolling
fps counter and a summary of the **last switch** — frames slower than 20ms and
the worst frame, counted over a 700ms window opened by each Next/Previous tap
(`… 58fps · last switch 2×>20ms, worst 33ms`). It is opt-in only; a bare `/`
has no badge. Its label lists the real arms, or `(control)` when the param
matches none; when a tier is active it appends `· tier 2 (auto)` /
`· tier 3 (auto)`, read from `<html data-perf-tier>` at refresh time. The
window rides the badge's existing rAF loop, so it adds no frame work. Deltas
are attributed to the frame they started on, the same bucketing the harness
uses, so the two agree within a frame or two. The window is arrow-only (the
badge listens for Next/Previous clicks); the tier monitor below watches every
pan.

The inline script in `src/app.html` parses `location.search` before hydration
and sets `data-perf-<flag>` on `<html>`. It also selects the default stack when
there is no `?perf=`, and applies a persisted tier **pre-paint** (see Phase 3).
CSS arms use those attributes; JS arms read them through
`src/lib/perfFlags.ts`. The JS arms (`30fps`, `smallimg`, `tightpark`,
`restblur`, `panpause`, `softstars`, `a2`) are read once at component init; the
three tier arms are CSS-only, so a live demotion needs no component re-read.

No Content-Security-Policy is configured for the site, so the inline pre-paint
script runs unhindered. If a CSP is ever added it needs a hash or nonce for
that script (the optional badge is created by the same script), or the
pre-paint tier application silently stops working.

## URLs

```
http://localhost:5199/                                      Phase 3 default (tier1 + a2, monitor, no badge)
http://localhost:5199/?perf=badge                           empty control + badge
http://localhost:5199/?perf=none                            empty control, no badge
http://localhost:5199/?perf=tier1,a2                        same 11 arms, explicit (no monitor/badge)
http://localhost:5199/?perf=tier1,a2,badge                  same 11 arms + badge
http://localhost:5199/?perf=all,badge                       all 16 arms + badge (reference)
http://localhost:5199/?perf=reset,badge                     clear persisted tier; control + badge
http://localhost:5199/?perf=nocover
http://localhost:5199/?perf=focusedblur
http://localhost:5199/?perf=smallimg
http://localhost:5199/?perf=30fps
http://localhost:5199/?perf=nobtnblur
http://localhost:5199/?perf=nocover,focusedblur
http://localhost:5199/?perf=30fps,focusedblur,smallimg,nocover
http://localhost:5199/?perf=30fps,focusedblur,smallimg,nocover,nobtnblur,badge
http://localhost:5199/?perf=nofocusblur
http://localhost:5199/?perf=staticgrad
http://localhost:5199/?perf=snapring
http://localhost:5199/?perf=tightpark
http://localhost:5199/?perf=panpause
http://localhost:5199/?perf=softstars
http://localhost:5199/?perf=gentlebtn
http://localhost:5199/?perf=restblur
http://localhost:5199/?perf=rotgrad
http://localhost:5199/?perf=fadering
http://localhost:5199/?perf=tier1
http://localhost:5199/?perf=tier1,badge
http://localhost:5199/?perf=a2
http://localhost:5199/?perf=tier1,a2
http://localhost:5199/?perf=tier1,a2,badge   (same config as the Phase 3 default; explicit, with badge)
# ?perf=tier1 without one arm, e.g. drop softstars:
http://localhost:5199/?perf=30fps,focusedblur,smallimg,tightpark,panpause,gentlebtn,restblur,rotgrad,fadering
http://localhost:5199/?perf=softstars,badge
http://localhost:5199/?perf=30fps,focusedblur,smallimg,nocover,nobtnblur,nofocusblur,staticgrad,snapring,tightpark,panpause
http://localhost:5199/?perf=all
http://localhost:5199/?perf=all,badge
```

## Measuring

Use a 390×844 DPR2 mobile emulation with 4× CPU throttle. Load the arm **twice**
and measure the second load: the first load after an idle gap differs from
immediate reloads by up to ~4× on switch jank in this harness, so warm runs are
the only comparable ones. Then scroll the carousel into view and click
Next/Prev ten times, ~1.1s apart. Record rAF frame
intervals and bucket them into switch windows (0–600ms after each click) and
idle windows (700ms after a click until the next click). Compare the share of
frames slower than 33.4ms (dropped below 30fps); frames slower than 50ms show
the severe stalls.

Headless Chromium uses software GL, so absolute numbers are not phone numbers —
compare arms against the control in the same session.

Measured 2026-11-30, medians of 3–5 warm runs:

| Arm           | switch >33.4ms | switch p50 | switch >50ms | idle p50 | idle >33.4ms |
| ------------- | -------------- | ---------- | ------------ | -------- | ------------ |
| control       | 42%            | 33ms       | 11           | 33ms     | 32%          |
| `30fps`       | 39%            | 33ms       | 11           | 33ms     | 32%          |
| `focusedblur` | 32%            | 33ms       | 7            | 33ms     | 16%          |
| `smallimg`    | 46%            | 33ms       | 14           | 33ms     | 36%          |
| `nocover`     | 16%            | 33ms       | 4            | 33ms     | 7%           |
| all four      | 11%            | 33ms       | 1            | 17ms     | 3%           |

Notes for interpreting the arms:

- `nocover` is the dominant win, and the only single flag that clearly changes
  switch jank. `focusedblur` helps about half as much (the focused card, the
  biggest and moving plane, still blurs).
- `30fps` reduces starfield draw calls from ~60/s to ~29/s on a display that can
  exceed 30fps, but in the saturated 4×-throttled mobile run the pipeline is
  already presenting at ~33ms, so it has no frame-pacing effect there.
- `smallimg` is flat in these runs. Two reasons: (1) in **dev** the SSR
  markup emits the original `src`, so the original file is still fetched and
  decoded once before hydration swaps in the `sm/` path — there is no
  server-side view of the query string. The production build is an SPA shell
  (`adapter-static` fallback, no prerendered card markup), so there is no
  double fetch in prod: the first `src` the browser sees is already `sm/` when
  the arm is on; (2) with warm decoded textures, image source resolution is
  not the compositing bottleneck (serving 800px bytes at the original URLs
  measured the same as control). Treat it as a first-visit decode saving at
  best unless image choice moves to build time or the variant becomes the only
  asset.

## Real-tap runs (input-path correction)

The numbers above were driven with in-page `button.click()`, which skips the
browser's touch input pipeline. Real taps add work (touch synthesis, hover /
active button styles) and — before a separate fix — fired a synthetic
`mousemove` that kicked all three parallax springs on every tap. Two changes
came out of that:

1. **Parallax is now mouse-only** (unconditional, not a flag): both
   `svelte:window` listeners moved from `on:mousemove` to `on:pointermove`
   gated on `pointerType === 'mouse'` in `+page.svelte` and
   `Starfield.svelte`. Touch taps no longer animate the hero layers or the
   starfield camera; desktop mouse behavior is unchanged.
2. The harness now dispatches CDP touch/mouse input, which reproduces the
   on-device report that the flag set alone under-covers the jank:

| Arm (real touch taps)  | switch >33.4ms | switch >50ms | idle p50 | idle >33.4ms |
| ---------------------- | -------------- | ------------ | -------- | ------------ |
| control                | 48%            | 19           | 33ms     | 41%          |
| all four flags         | 26%            | 10           | 17ms     | 4%           |
| all four + `nobtnblur` | 15%            | 5            | 17ms     | 0.3%         |

The residual after `nobtnblur` is the focused card's live blur plus the
tween's per-tick layer churn (8 planes re-transform, veil repaints).

## Round 2: focused blur, static gradient, snap ring, tight parking, pan pause

Measured 2026-11-30 (later pass), medians of 2–5 **paired** warm runs per row.
Every row was bracketed by a fresh pass of the five-arm stack
(`30fps,focusedblur,smallimg,nocover,nobtnblur`) in the same browser session;
values are `baseline → arm`. The switch window is `[tap, tap+600ms]`; idle is
`[tap+700ms, next tap)`. `p16` is the share of switch frames at ≤20ms (the
60fps share) and is the sharpest discriminator because the distribution is
bimodal.

| Arm (stacked on five)                      | switch p16  | switch p50    | switch >33.4ms | switch >50ms | idle p50      | idle >33.4ms  |
| ------------------------------------------ | ----------- | ------------- | -------------- | ------------ | ------------- | ------------- |
| control (no flags)                         | 0% → 0%     | 50 → 66.6ms   | 86.3% → 100%   | 47 → 58      | 33.3 → 50ms   | 32.9% → 97.4% |
| five stack (self-pair, noise floor)        | 0.9% → 0%   | 50 → 50ms     | 85.9% → 84.8%  | 46 → 46      | 33.3 → 33.4ms | 39.2% → 32.2% |
| + `nofocusblur`                            | 0% → 2.4%   | 49.9 → 49.9ms | 60.2% → 57.1%  | 31 → 21      | 33.3 → 16.8ms | 17.9% → 15.2% |
| + `nofocusblur,staticgrad,snapring` (BEST) | 0.9% → 2.8% | 50 → 33.4ms   | 69.7% → 48.6%  | 36 → 23      | 33.3 → 16.7ms | 27.4% → 10.2% |
| BEST + `tightpark`                         | 0% → 0%     | 50 → 49.9ms   | 84.6% → 64.1%  | 47 → 16      | 33.4 → 16.7ms | 33% → 8.9%    |
| BEST + `panpause`                          | 0% → 64.9%  | 50 → 16.7ms   | 89.5% → 4.7%   | 50 → 1       | 33.4 → 16.7ms | 38.7% → 4%    |
| `?perf=all`                                | 1% → 85.1%  | 50 → 16.7ms   | 80.4% → 3.6%   | 46 → 1       | 33.4 → 16.7ms | 36.5% → 7.5%  |

Caveat on this pass: the shared machine was heavily loaded (another agent's
Chromium kept a core pegged), so the absolute anchors are worse than the
earlier session (control here is 100% dropped, not ~44–48%; the five stack is
~85%, not ~13–15%). The paired deltas are the usable signal. In this
environment the software-rendered starfield draw is the largest single cost:
the deck reaches 60fps at idle once the blurs are gone (BEST idle p16 64.6%),
but every switch still misses until `panpause` removes the starfield draw for
the tween. On a phone with a real GPU the starfield draw is much cheaper, so
expect a smaller but still positive `panpause` effect there.

Notes:

- `nofocusblur` is the first arm that moves the idle floor: with the whole deck
  flat, idle p50 halves to ~16.7ms. Its switch effect depends on how much
  headroom the device has: in one quiet sample it halved dropped frames
  (54.7% → 27.9%, p16 5% → 19.8%), in the loaded samples the pipeline stayed
  saturated and the median gain was small. The flag and the computed styles
  were verified (`.focused .slide` → `backdrop-filter: none`).
- `staticgrad` and `snapring` were measured only as part of BEST, so their
  individual contributions are not separated here. Both remove fixed
  per-frame work (a full-viewport animated gradient; a 420ms box-shadow
  transition), so they should be at worst neutral.
- `tightpark` cut >50ms stalls by two thirds (47 → 16) and restored the idle
  floor, but did not lift the p16 share on this box; it removes per-tick style
  writes for the parked planes rather than the compositor cost.
- `panpause` is the decisive arm in this environment. Functionally verified:
  draws stop for ~480–520ms after a tap, resume on schedule, and never stop
  during a warp (warp active → draws continue; warp started mid-pan → draws
  continue immediately).
- `all` reaches 16.7ms p50 with 85% of switch frames at 60fps and at most 1
  frame >50ms, and leaves idle at the 60fps floor.

## Phase 1: look-preserving middle grounds (2026-12-01)

Five replacements for the four visually-degrading arms. `tier1` is the candidate
stack; the heavy arms stay available as fallback and as the reference point.
Method: same real-tap harness as round 2 (390×844 DPR2, touch emulation, 4× CPU
throttle, 10 taps at ~1.1s). Every leave-one-out pass is **paired**: one
invocation loads `tier1` warm, measures `tier1`, then measures `tier1` minus one
arm. The `tier1` self-pair is the noise floor: a second `tier1` load is +2.3
points of `p16` and −2.1 points of `>33.4ms` ahead of the first, so the
`Δp16 (corr)` column subtracts that order bias. The box was quiet (no stale
browser; load ≈ 1.1 on 8 cores). Values are medians of 2 pairs.

| Pass (base → arm)                | p16 (60fps share) | Δp16 corr | p50         | p95         | max        | >33.4ms      | >50ms   | idle p50    | idle >33.4   |
| -------------------------------- | ----------------- | --------- | ----------- | ----------- | ---------- | ------------ | ------- | ----------- | ------------ |
| control (self-pair)              | 0% → 0%           | —         | 50 → 50ms   | 66.7 → 75   | 83 → 117ms | 72.5 → 66.6% | 16 → 18 | 33.4 → 33.4 | 54.2 → 55.8% |
| `tier1` (self-pair, noise floor) | 84 → 86.3%        | 0         | 16.7 → 16.7 | 33.4 → 33.3 | 50 → 50    | 4.5 → 2.4%   | 0.5 → 0 | 16.7 → 16.7 | 2.3 → 1.7%   |
| − `softstars` (→ blurred cover)  | 78.8 → 11.2%      | **−69.9** | 16.7 → 33.3 | 33.4 → 41.6 | 50 → 75ms  | 4.7 → 15.3%  | 0.5 → 2 | 16.7 → 33.3 | 3.6 → 19.5%  |
| − `gentlebtn` (→ 18px frost)     | 80.9 → 85.6%      | +2.4      | 16.7 → 16.7 | 33.4 → 33.3 | 50 → 50.1  | 6 → 3%       | 0 → 1   | 16.7 → 16.7 | 2.2 → 1.8%   |
| − `restblur` (→ blur in motion)  | 82.3 → 77.5%      | **−7.1**  | 16.7 → 16.7 | 33.4 → 33.4 | 58 → 75ms  | 2.5 → 4.2%   | 1.5 → 2 | 16.7 → 16.7 | 1.4 → 1.9%   |
| − `rotgrad` (→ `staticgrad`)     | 82.8 → 90.1%      | **+5.0**  | 16.7 → 16.7 | 33.4 → 33.3 | 50 → 42ms  | 2.8 → 0.9%   | 1.5 → 0 | 16.7 → 16.7 | 1.6 → 0.4%   |
| − `fadering` (→ box-shadow ease) | 81.9 → 85.1%      | +0.9      | 16.7 → 16.7 | 33.4 → 33.3 | 50 → 50    | 4.2 → 2.1%   | 0 → 0.5 | 16.7 → 16.7 | 1.6 → 1.6%   |
| `all` (base = `tier1`)           | 81.1 → 84.8%      | +1.4      | 16.7 → 16.7 | 33.4 → 33.3 | 50 → 75ms  | 3.5 → 4.1%   | 2 → 1   | 16.7 → 16.7 | 2.4 → 0.1%   |

`tier1` lands on the old `all` numbers (p16 ≈ 82–85%, p50 16.7ms, idle at the
60fps floor) while dropping every heavy arm. Notes:

- **`softstars` carries the whole `nocover` win.** Removing it restores the
  full-viewport blur and the switch 60fps share collapses 78.8 → 11.2% and idle
  p50 doubles to 33.3ms. It is also cheaper than the default: no blur pass plus
  4× fewer star pixels (backing ratio 1.0 instead of 2.0).
- **`restblur` is worth ~7 points.** Removing it (blur during the pan) costs
  7.1 points of `p16` and grows the tail (max 58 → 75ms). At rest the focused
  card is pixel-identical to the default: a focused-card crop of the two
  differs by 0.1/255 mean.
- **`rotgrad` is the one middle ground that costs.** Removing it (back to a
  still gradient) gains 5.0 points of `p16`; a transform animation still makes
  the compositor submit a frame every vsync, whereas a still layer submits
  none. p50 and the tail are unchanged, and it is still ~83% p16 vs control's
  0%. It buys the drift back for that price. On a phone GPU the per-frame cost
  should be smaller, but if the on-device pass regresses, drop `rotgrad` first.
- **`gentlebtn` and `fadering` are within noise** (±2.3 points): the software
  rasteriser charges little for the 18px blur radius and the `::after` layer,
  so the win over the heavy arm does not show here. Their case is the look
  (6px vs 18px is a third of the sampling work on a real GPU) and the removal
  of the per-tick `box-shadow` repaint.

The `all` row confirms `tier1` is not leaving performance on the table: the
heavy stack is only +1.4 corrected points of `p16` over `tier1`.

### Phase 1 visual check

Screenshots at rest and ~200ms into a real tap, 390×844 DPR2, saved under
`/tmp/opencode/perf/shots/phase1/` as `<pass>-rest.png` and `<pass>-mid.png`
for `control`, `tier1`, `loo-softstars`, `loo-gentlebtn`, `loo-restblur`,
`loo-rotgrad`, `loo-fadering`, `all`.

Rest-state pixel diffs (mean abs per channel, 0–255) against `tier1`:

| Pass compared   | mean | note                                                |
| --------------- | ---- | --------------------------------------------------- |
| `control`       | 1.7  | star softness + button frost + gradient drift phase |
| `loo-softstars` | 0.33 | the starfield/cover difference only                 |
| `loo-gentlebtn` | 0.26 | buttons only                                        |
| `loo-restblur`  | 0.35 | gradient drift phase; the card is identical at rest |
| `loo-fadering`  | 0.22 | focused ring, identical at rest                     |
| `loo-rotgrad`   | 1.4  | different static angle, still inside the old sweep  |

Star sharpness was tuned from isolated captures: at 0.65× the stars still read
crisper than the 4px-blurred default, at 0.5× (the floor) the bilinear upscale
gives soft cores without blockiness, so `SOFT_RATIO = 0.5`. `rotgrad` corner
coverage was hit-tested at −5°, 0° and +5°: all four viewport corners land on
the gradient layer.

## A2 escalation path (implemented as `a2`)

If the full stack still falls short on-device, the next step is to stop
tweening the deck from Svelte and let the compositor own the motion: on a tap,
write each plane's final target transform once and animate it with a CSS
`transition: transform 420ms`. That moves the whole switch onto the
compositor thread, leaving the main thread idle for the 420ms, and makes the
per-tick style writes disappear entirely. Two visible differences would need
signing off: `z-index` would have to flip at tap time (the incoming card must
win the overlap before the motion starts) instead of at the tween's midpoint,
and the tween's easing must be reproduced in CSS (`cubic-bezier(0.33, 1, 0.68,
1)` is already close to the current `cubicOut`). It also subsumes `tightpark`,
since there are no per-tick writes left to trim.

This is now the `a2` arm; see the Phase 2 section above for its verified
behaviour and measured impact.

## Phase 2 results: compositor-driven pan (`a2`) (2026-12-01)

Method: same real-tap harness as Phase 1 (390×844 DPR2, touch emulation, 4× CPU
throttle, 10 taps at ~1.1s). Each pass is paired — `tier1` warm, measure
`tier1`, then measure `tier1,a2`, with the baseline immediately preceding the
arm. Values are medians; the `tier1` self-pair is the order bias. The box was
quiet at the start of the batch (load 0.3–2.8); the run-to-run spread is large
because each 600ms switch window holds only ~30 frames.

| Pass (base → arm)                    | p16          | Δp16 corr | p50         | p95         | max         | >33.4ms      | >50ms   | idle p50    | idle >33.4   |
| ------------------------------------ | ------------ | --------- | ----------- | ----------- | ----------- | ------------ | ------- | ----------- | ------------ |
| control (self-pair, n=2)             | 0% → 0%      | —         | 33.4 → 33.4 | 50.1 → 50.1 | 83.3 → 83.3 | 51.1 → 47.2% | 14 → 13 | 33.4 → 33.4 | 43.8 → 35.8% |
| `tier1` (self-pair, noise, n=2)      | 82.3 → 78.7% | 0         | 16.7 → 16.7 | 33.4 → 33.4 | 50.1 → 50   | 3.3 → 3.0%   | 1 → 0   | 16.7 → 16.7 | 1.9 → 2.0%   |
| `tier1` + `a2` (n=3)                 | 81.3 → 79.9% | +2.2      | 16.7 → 16.7 | 33.4 → 33.4 | 66.7 → 50.1 | 4.5 → 3.3%   | 2 → 1   | 16.7 → 16.7 | 3.0 → 3.4%   |
| `all` vs `all,a2` (same config, n=1) | 85.6 → 88.6% | —         | 16.7 → 16.7 | 33.4 → 33.3 | 50.1 → 50   | 1.6 → 2.5%   | 1 → 0   | 16.7 → 16.7 | 0 → 0.3%     |

**`a2` is performance-neutral on this harness.** The raw paired change is
−1.4 points of `p16`; removing the −3.6-point order bias of the second pass
gives +2.2, but `?perf=all` and `?perf=all,a2` — the _same_ configuration, since
`all` now includes `a2` — differed by 3.0 points, so ±3 points is this
harness's noise floor. The switch already spends its cost on the first
composited frame and on the software rasteriser, not on Svelte's per-tick style
writes; removing those writes (68 → 8 attribute writes per switch) does not move
frame pacing here. The tail is very slightly smaller (`>33.4ms` −1.2 raw,
`>50ms` 2 → 1); p50/p95 and idle are unchanged. This is a case where the
mechanism is unproven rather than refuted: the part it targets — a separate
compositor thread on a real GPU — is exactly what headless software GL cannot
model.

Functional checks (390×844 DPR2, real CDP touch):

- **Transition wiring.** `.plane` computes `transition-property: transform`,
  `transition-duration: 0.42s`, `transition-timing-function:
cubic-bezier(0.33, 1, 0.68, 1)`; `.veil` the same for `opacity`. The curve is
  within **0.28% of the distance** of `cubicOut` (mean 0.13%); both reach 50% of
  the distance at 87ms and 90% at 225 vs 227ms.
- **Write count.** MutationObserver on the 8 plane `style` attributes during one
  switch: control writes **17 per moving plane** (the four parked planes never
  change), `a2` writes **2 per moving plane** — 68 → 8 writes total.
- **Rest equality.** At index 3 the computed transform strings of all 8 planes
  are identical between control and `a2` (and the same at index 5, the jump
  target), so nothing shifts when the arm is on.
- **Reduced motion.** With CDP `prefers-reduced-motion: reduce`, the computed
  transition is `none` / `0s` on `.plane` and `.veil`, and a tap lands the final
  transforms within one frame (verified 50ms after the tap).
- **Interruption.** Three real taps ~150ms apart settle at index 3 with the
  exact at-rest transforms and z-order of a fresh render at index 3 — no stuck
  card, no teleport.
- **Dot jump 0 → 5.** All 8 planes fire one `transitionend` with
  `elapsedTime = 0.42s`; the settled pose equals the control at index 5.
  Caveat: on this software renderer the transition clock starts at the first
  _composited_ frame — ~85ms after the click with `tier1` (~190ms with `a2`
  alone, where the focused blur is still live). The old tween's clock starts at
  the tap, so its first rendered frame already shows part of the motion; `a2`
  holds the old pose for that first-frame delay. That is raster cost, not extra
  animation time.
- **Composition.** With `?perf=tier1,a2,badge`, `.is-panning` is on `<html>` for
  the whole transition (`restblur`) and the starfield stops drawing for ~480ms
  then resumes (`panpause`). `tightpark` still parks the off-screen planes;
  under `a2` their transform simply never changes, so they do not transition.
- **z-index / stacking.** Stacking flips at tap time. For a one-step move the
  deck keeps its gap throughout, so adjacent cards never actually overlap and
  the flip is invisible. For a multi-step dot jump every card keeps its
  _destination_ z-order while mid-flight, so two non-focus cards can be stacked
  by destination depth rather than current distance; the focus card is always
  on top, so the incoming card never passes _under_ a neighbour it should cross.
- **Badge.** The `badge` overlay's last-switch counters match a raw-frame
  recomputation of the same 700ms window exactly on three consecutive taps
  (`over20`/`worst`: 6/49.9 → "6×, 50ms", 2/50.1 → "2×, 50ms", 4/33.4 →
  "4×, 33ms").

Visual check, `/tmp/opencode/perf/shots/phase2/`: freeze-frame pairs
(`a2-match-pan*.png` vs `control-freeze-pan*.png`) at the same pan — `a2`
frozen via the Web Animations API, control via a slowed, freezable rAF clock, so
neither is distorted by screenshot latency. Plane transforms agree within
0.4–1.0px; the only difference is stacking. `a2-freeze-jump5-pan50.png` shows
the long jump with the incoming card on top. Screenshot passes used a
390×1000 viewport (same 390px width, so identical deck geometry) so the whole
card fits in frame.

## Phase 3: default stack + adaptive tier (2026-12-01)

### Default and override

With no `?perf=` the page runs `tier1` + `a2` (the eleven arms listed in the
glance table above). Any explicit `?perf=` selects exactly the tokens given:
macros expand as before, unknown tokens are ignored, and a param with no
matching arm is the empty control. The default is never layered on top of an
explicit param, and the tier monitor never runs there, so a URL always means
what it says.

### Adaptive tier (`src/lib/perfTier.ts`)

`startTierMonitor()` is called from `+layout.svelte`'s `onMount`. It is a no-op
when `location.search` has a `perf` param (manual override wins) or when the
default stack is not active.

It opens a 700ms window on **every carousel pan** — arrows, dots, keyboard
moves and swipes all count, because the carousel calls `signalPan()` from
`go()` and the monitor subscribes to that pulse (`src/lib/starfieldStore.ts`).
It uses the same bucketing as the badge (a delta is attributed to the frame it
started on) and counts frames `> 33.4ms` plus the worst frame. **The first two
completed windows after a load are discarded as warm-up.** The first switch
after a load can include cold raster work that is not representative of the
device: on a quiet box the first 4× window showed a 50ms frame and three frames
over 33.4ms while the next eight windows were clean, and on a loaded box even
1× showed 50ms frames in the first two windows. Counting those would demote a
capable device. Detection therefore starts on the third switch, so a four-tap
run can apply the rule to windows 3 and 4 (a window landing exactly on the 50ms
boundary does not count as "worse than 50ms", so the demotion can arrive on the
fifth tap instead).

**Demotion rule:** two consecutive measured windows where each window has
`worst > 50ms` **and** at least three frames `> 33.4ms`. A good window resets
the streak. The tier moves one step per pair of bad windows, is one-way, and
never auto-promotes.

The AND is empirical. The originally proposed OR demoted a capable device in
the 4× harness: a 10-tap run produced two adjacent windows that each met only
one side (a single 50ms frame, or three dropped frames) while the stack still
held ~60fps. Requiring both means "a severe stall **and** repeated dropped
frames in the same window", which is what the 12× collapse looks like and what
the 1×/4×/8× runs never do.

| Tier | Change on top of the default stack                                                                                                                                                    |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 2    | Remove `rotgrad` → `staticgrad` (still gradient, now 120deg and still); remove `gentlebtn` → `nobtnblur` (flat button glass). Keeps `restblur`, `softstars`, `a2` and the cheap arms. |
| 3    | Tier 2 plus `nofocusblur`: the focused card also loses its rest frost, so the whole deck is flat glass. Still keeps `softstars`, `a2`, `panpause`, `fadering`, etc.                   |

The superseded middle grounds are **removed**, not just shadowed: `app.css`
declares `gentlebtn` after `nobtnblur`, and `+layout.svelte` declares `rotgrad`
after `staticgrad`, so leaving both attributes set would let the expensive rule
keep winning. Every tier arm is CSS-only, so a live demotion is just attribute
edits on `<html>`; no Svelte component re-reads a flag. `data-perf-tier="2"` or
`"3"` is set for the badge and for observability.

**Persistence and pre-paint.** The tier is stored in `localStorage` under
`perfTier` (`"2"` / `"3"`). The inline script in `src/app.html` reads it before
the first paint and applies the tier attributes (removing `rotgrad` /
`gentlebtn` in the same pass), so a demoted phone never flashes the full stack
on reload. Storage access is wrapped in `try/catch` for private modes. An
explicit `?perf=` ignores the stored tier entirely; it does not clear it.

**Reset.** `?perf=reset` (optionally `?perf=reset,badge`) clears the stored tier
and selects the empty control; the next bare `/` is full quality. The
equivalent without the query is
`localStorage.removeItem('perfTier')` plus a reload, or clearing site data on
the phone. `?perf=badge` only ignores the tier while that URL is open; it does
not clear it.

**What a demoted device loses.** Tier 2 loses the slow gradient drift (the
gradient becomes the still 120deg heavy-arm look) and the button frost (flat
glass instead of the 6px `gentlebtn` frost); the focused card keeps its frost at
rest and loses it only while panning (`restblur`), and the stars stay soft
(`softstars`). Tier 3 additionally loses the focused card's rest frost, so the
deck reads as flat glass; the star softness and the compositor pan are
unchanged.

**Composition.** Tier attributes are static CSS gates, so they do not touch
`restblur`'s `.is-panning` timing or `panpause`'s 480ms timer. With
`prefers-reduced-motion: reduce`, the `a2` transitions are `none/0s` and a tap
lands the final pose within one frame. `go()` also skips `signalPan()` and
`markPanning()` there, so a reduced-motion tap never opens a measurement
window, never adds `.is-panning` (the frost stays put) and never pauses the
starfield. The 1× reduced-motion check produced no bad window (worst
33.3–33.4ms, zero frames over 33.4ms) when taps still opened windows, so the
instant pan was never mistaken for jank; it is now simply not measured.

Measured composition (default, tier 2, tier 3, one real tap each): `.is-panning`
is on `<html>` 100ms after the tap and off again by 700ms in all three.
Computed styles: tier 2 `gradient-background` animation `none` (base default is
the `gradient-rotate` animation), `.glass-face` backdrop `none` (base default
`blur(6px) saturate(1.25)`), focused card `blur(6px)` at rest → `none` while
panning → `blur(6px)` after; tier 3 focused card `none` at rest and while
panning. The tier does not remove `restblur` or `panpause`, so the pan gate
behaves exactly as on the full default.

**Two loops.** The monitor runs its own rAF loop rather than hooking the badge's.
The monitor runs on the default stack, which may carry no badge at all (the
badge is opt-in), so this is one callback per frame (two comparisons and a few
additions). That is deliberately cheaper than moving the badge out of the
pre-paint inline script and coupling the two instruments; it also means the
monitor works whether or not the badge is shown. Both loops stop when the tab is
hidden (rAF is throttled) and the monitor stops for good at tier 3.

### Threshold verification (quiet box, 390×844 DPR2, real touches)

The box was quiet (load ~0.2–0.4, no stale browser) for the runs below. Window =
700ms after a tap, same bucketing as the monitor; `frames` is the number of
deltas whose start fell in the window.

| Rate | Window worst frames (ms)                 | Frames > 33.4ms | Bad windows     | Result                                       |
| ---- | ---------------------------------------- | --------------- | --------------- | -------------------------------------------- |
| 1×   | 16.8 (stray 33.3 / 33.4)                 | 0–1             | 0 / 10          | no demotion; ~60fps                          |
| 4×   | 16.8–50.1                                | 0–3             | 0 / 10          | no demotion; stack holds ~60fps most windows |
| 8×   | 33.4–50 (before-load), 33.4 (after-load) | 0–3             | 0 / 6 and 0 / 6 | no demotion; stack holds ~50–60fps           |
| 12×  | 49.9–433.3                               | 3–10            | 3–6 / 6         | tier 2 after 4–5 taps                        |
| 16×  | 50.1–100                                 | 6–10            | 6 / 6           | tier 2 after tap 4, tier 3 after tap 6       |

The 8× row is the interesting one: the candidate stack does **not** collapse on
this box at the CPU throttle the original plan assumed. It stays around
50–60fps, so the conservative rule correctly leaves it alone. 12× is where the
renderer falls apart (3–14 frames per 700ms window; most windows are bad, and
strictly-50ms frames sit on the boundary), and 16× makes every window bad and
reaches tier 3 deterministically. On a loaded box, 8× also produces bad windows,
so the monitor follows actual contention rather than the throttle number. The
1× and 4× rows are the no-false-positive evidence.

Functional checks (see the Phase 3 report for the full run): bare `/` applies
the eleven default arms and shows **no badge**; `?perf=badge` applies none and
shows `(control)` behind a badge; with `perfTier` preseeded to 2 or 3 the
attributes are already present on the first evaluate after `load`; an explicit
param wins over a persisted tier; 12–16× real taps demote to tier 2 (tap 4–5)
and 16× reaches tier 3 on tap 6; 1× taps do not; `?perf=badge` at 12× never
gains a tier; and `?perf=reset` or removing `perfTier` plus a reload returns to
the full default stack.

### Phase 3 harness (paired, real taps, 4× CPU, warm loads)

390×844 DPR2, touch emulation, 4× CPU throttle, 10 taps (5 next / 5 previous)
~1.1s apart, switch window `[tap, tap+600ms]`, idle `[tap+700, next tap)`.
Medians of all measured runs in brackets; each pair warm-loaded the base and
measured it immediately before the arm. No default run changed tier during
measurement (`tierChanges = 0` in all 16 measured runs), so these are the full
default stack, not a partially demoted one.

| Pass                      | n   | switch p16 | p50    | p95    | max    | >33.4ms | >50ms | idle p50 | idle >33.4ms |
| ------------------------- | --- | ---------- | ------ | ------ | ------ | ------- | ----- | -------- | ------------ |
| control `?perf=badge`     | 2   | 0%         | 33.4ms | 58.4ms | 91.7ms | 47.9%   | 14    | 33.4ms   | 35.4%        |
| default bare `/`          | 8   | 83.7%      | 16.7ms | 33.4ms | 50.1ms | 3.7%    | 0.5   | 16.7ms   | 2.1%         |
| explicit `?perf=tier1,a2` | 6   | 84.5%      | 16.7ms | 33.4ms | 50.1ms | 4.2%    | 1     | 16.7ms   | 1.7%         |

Pairing sanity: the two `default` self-pairs moved +0.4 and +1.7 points of
`p16` (second run); the `explicit` self-pair moved −0.6. `default → explicit`
moved +5.4, +5.1 and +6.2 points (the arm is always the third run in that
session), while `explicit → default` moved only +0.3. The winner therefore flips
with order, and the aggregate medians agree within 0.8 points of `p16`: the rest
is order bias, not an arm difference. The two URL forms apply the same eleven
attributes; at the time of these runs the bare default's only extra work was
the badge and monitor rAF loops. The badge has since become opt-in, so today
the bare default carries only the monitor's loop.

The default is the look-preserving config from Phase 1/2 (p16 ≈ 84%, p50
16.7ms, idle at the 60fps floor), against a control that is at 0% p16, 33.4ms
p50 and 47.9% dropped below 30fps.

## Remove after the A/B

1. Delete the inline `?perf=` script from `src/app.html` and `src/lib/perfFlags.ts`.
2. Delete the `:global(html[data-perf-…])` blocks in `+layout.svelte` and
   `CarouselWorkCard.svelte`, and the `html[data-perf-nobtnblur]` /
   `html[data-perf-gentlebtn]` blocks in `app.css`. If `nocover` or
   `softstars` wins, delete the `backdrop-filter` lines on `#cover`; a
   `softstars` win also hard-codes `SOFT_RATIO` (and its star pixel ratio) in
   `Starfield.svelte`. If `focusedblur` / `nofocusblur` / `restblur` win, keep
   the matching rule unguarded (`restblur` also keeps `markPanning` and the
   `is-panning` CSS but drops the flag read). If `nobtnblur` or `gentlebtn`
   wins, drop the blur from `.glass-face` itself to the winning value. If
   `staticgrad` wins, delete the `gradient-animation` keyframes and
   `animation`; if `rotgrad` wins, make the static-170deg rotating layer the
   unguarded `.gradient-background` (and delete `@property --deg` plus the
   keyframes, but keep the reduced-motion `animation: none` block). If `snapring`
   or `fadering` wins, delete the `box-shadow` transition (a `fadering` win
   keeps the `::after` ring, the neutralised focused shadow and its
   reduced-motion override).
3. In `CarouselWorkCard.svelte`, if `tightpark` wins, replace `PARK_RADIUS`
   with the conditional (or make the clamp a prop) and delete the flag.
4. In `Starfield.svelte`, either drop the gate or keep it with `FPS_30` removed
   and `FRAME_MS` hard-coded. If `panpause` wins, keep `panPulse` /
   `signalPan()` and the `PAN_SETTLE_MS` gate unguarded; otherwise delete the
   store, the subscription and the two gates.
5. If `smallimg` wins, move the decision to build/SSR time and remove the
   client swap and `static/works/sm/`; otherwise delete both.
6. If `tier1` wins, the whole macro collapses to its ten arms taken
   unguarded; `nocover`, `nobtnblur`, `nofocusblur` and `staticgrad` (and their
   CSS) go away entirely.
7. If `a2` wins, keep the `.plane` / `.veil` transitions and the
   `prefers-reduced-motion` override unguarded, drop the `A2` const and the
   `|| A2` in `go()` (the reduced-motion branch stays). Note that a viewport
   resize then eases the deck for 420ms, because `--card-w` changes feed the
   transformed planes; that is a benign side effect of the arm. The same
   mechanism eases any transform change on an already-mounted plane, so a
   skills-filter change would ease too — but today it remounts the carousel
   (`{#key filterKey}` in `+page.svelte`), so those planes mount at their rest
   pose and do not animate.
8. If the default + adaptive tier ships, delete `src/lib/perfTier.ts`, the
   `startTierMonitor()` call in `+layout.svelte`, and the `perfTier` read /
   `reset` handling in `src/app.html`. Keep the tier-2/3 attribute sets
   unguarded if the tier should remain a permanent fallback; otherwise drop
   them. Delete the opt-in badge and the `?perf=` parsing with the rest of
   this scaffolding.
9. Fold the results into `docs/backdrop-filter-3d.md` and delete this file.
