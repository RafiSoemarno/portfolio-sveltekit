---
title: Backdrop filter on the 3D work cards
status: applied
verified: Chromium (Playwright headless-shell, 2024-era build)
---

# Backdrop filter on the 3D work cards

> [!success] Verdict
> Yes — a real `backdrop-filter` can work on the coverflow cards. The 3D
> transform is **not** the blocker. Two compositing hints on ancestors are:
> `will-change: opacity` and `transform-style: preserve-3d`. Remove both and
> the blur returns while the cards stay in 3D.

## What actually breaks it

A `backdrop-filter` element only samples what is painted inside its nearest
**backdrop root**. An ancestor that creates a new grouping/compositing boundary
becomes that root, so the starfield behind it is no longer part of the backdrop.

Measured on a fixed high-contrast checkerboard, with a blurred card inside each
ancestor:

| Ancestor condition | Backdrop filter |
| --- | --- |
| none (control) | works |
| `will-change: transform` | works |
| `will-change: opacity` | **ignored** |
| `will-change: transform, opacity` | **ignored** |
| `transform-style: preserve-3d` | **ignored** |
| `opacity: 0.99` | **ignored** |
| `opacity: 1` | works |
| `rotateY(...)` + `translateZ(...)` + `perspective` | works |
| `perspective` + `transform-style: preserve-3d` | **ignored** |

Order matters, too: fixing only one blocker is not enough. Removing
`will-change` alone, or flattening the stage alone, still leaves the blur
disabled.

## The two blockers in this repo

- `src/lib/components/CarouselWorkCard.svelte` — `.plane` sets
  `will-change: transform, opacity`. The `opacity` hint is the problem.
- `src/lib/components/WorkCarousel.svelte` — `.stage` sets
  `transform-style: preserve-3d`. Nothing inside a plane is 3D, so this is
  unnecessary.

## Recipe (verified working)

```css
/* WorkCarousel.svelte */
.stage {
  perspective: 1400px;
  perspective-origin: 50% 42%;
  transform-style: flat; /* or just omit the declaration */
}

/* CarouselWorkCard.svelte */
.plane {
  will-change: transform; /* drop the opacity hint */
}

/* app.css */
.glass {
  -webkit-backdrop-filter: blur(6px);
  backdrop-filter: blur(6px);
}
```

With that in place the focused card blurs the page behind it, and the flanking
planes keep their `rotateY` / `translateZ` / `perspective` look. `flat` only
stops descendants from sharing the plane's 3D space, and there are none.

## Caveat: the side planes dim themselves with opacity

`CarouselWorkCard` fades the flanking planes with `opacity:
1 - distance * 0.3`. Any value below `1` creates a backdrop root, so those
planes will never blur their own backdrop. Only the focused plane (opacity `1`)
does.

If blur is wanted on the side planes too, dim them with a painted veil instead:

```css
.plane::after {
  content: '';
  position: absolute;
  inset: 0;
  border-radius: inherit;
  background: rgba(0, 0, 0, var(--dim, 0));
  pointer-events: none;
}
```

`filter: brightness()` is **not** a substitute — `filter` also creates a
backdrop root.

## Other approaches considered

- **`-webkit-backdrop-filter`** — not the cause in Chromium, but still required
  for Safari. Add it alongside the standard property regardless.
- **SVG `feGaussianBlur` over a duplicated backdrop** — works under any
  transform, but needs a copy of the animated canvas per card. Too expensive
  for a WebGL starfield.
- **Fake the 3D with 2D `skew`/`scale`** — allows blur but loses true
  perspective.

## Current state

The recipe above is applied. `.glass` uses `backdrop-filter: blur(6px)` with the
`-webkit-` prefix, `.plane` hints only `transform`, and no ancestor uses
`preserve-3d`. The header, footer, mobile menu and `#cover` keep their original
blurred styling.

The deck was later reworked: the side cards stay on one depth (one resting
scale, no `translateZ`), with a small inward `rotateY` for a 3D read. The stage
keeps a plain `perspective` for that yaw; per the table above, perspective plus
a rotation still allows `backdrop-filter`.

Dimming is a painted veil (`.veil`) inside `.slide` rather than plane opacity,
so every plane keeps `opacity: 1` and the focused card still blurs the
starfield behind it. The veil's opacity is driven by the same tween as the
movement, so the dimming and the slide stay in step.

The deck must not widen the page: off-stage cards are far wider than the
viewport. Both the carousel and the root clip horizontally with `overflow-x:
clip`, never `hidden` — `hidden` still leaves a scrollable overflow area that
touch browsers pan, while `clip` leaves none. Clipping this way does not create
a backdrop root, so the glass keeps blurring (measured: identical pixels with
and without the clip).

## Browser coverage

Chromium was tested directly. Firefox and Safari follow the same backdrop-root
rules, and `-webkit-backdrop-filter` covers Safari's prefixing. Neither engine
was available in this environment to verify pixel-for-pixel.
