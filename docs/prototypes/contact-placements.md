---
title: Contact + CV — decision and implementation
status: applied
date: 2026-08-08
---

# Contact + CV — decision and implementation

> [!success] Shipped
> **M2 layout, no page footer.** The page now ends on a dedicated `#contact`
> section: heading, CV card, three channel tiles with the email weighted above
> the socials, and one signature row. The standalone footer is gone; the
> prototype routes have been removed.

## What it looks like

The end of the page on desktop:

![Implemented contact section, desktop](contact/implemented-desktop.webp)

On mobile:

![Implemented contact section, mobile](contact/implemented-mobile.webp)

## What shipped

- `src/lib/components/ContactSection.svelte` — the section: eyebrow, pitch, CV
  card, channel tiles, signature. Card material is `.glass`; the CV card carries
  the accent cast; micro labels use zinc-400 so they clear AA at 12 px.
- `src/routes/+page.svelte` — renders the section after `#work`.
- `src/routes/+layout.svelte` — footer removed, `Contact` added to the desktop
  menu and the mobile menu.
- `static/cv.pdf` — **placeholder**. Replace it with the real CV.

Details worth knowing:

- The email tile takes 1.4fr of the tile row and a 20 px value; the social tiles
  take 1fr and 16 px. Starting a conversation outranks browsing profiles.
- Channel tiles get an accent `:focus-visible` ring, matching `GlassButton`.
- The signature row (`name · location · © year`) sits under a hairline and is the
  last thing on the page, which is why no footer is needed.
- `Contact` in the header targets `#contact`. The section carries no top
  padding: `#work` already ends with the gap that follows a section, so the seam
  matches About → Work. A `scroll-margin-top` keeps the eyebrow clear of the
  fixed header when the anchor is used.

## Why this shape

**Why M2 over M1.** M1 leads with the email, which is efficient, but it demotes
the CV to a button. This site has exactly one document to hand over; the card
gives it framing, a description, and an action. The tiles then carry the
channels without competing.

**Why no footer.** The measured footer held nothing unique: its three links also
live in the fixed header and now in the section, and it had no navigation, no
copyright, and no legal line. On mobile its labels were hidden, leaving 18–24 ×
28 px icon targets. The signature row keeps the one thing that was genuinely
missing — identity, location, year — at 44 px of height.

## Open item

`static/cv.pdf` is a generated placeholder that says so. Replace the file; the
"PDF · 1 page" note should match whatever the real CV turns out to be.

<details>
<summary>Earlier rounds — placements and mixes</summary>

### Round one

Three placements were tested: a dedicated section after Work (A), contact merged
into the footer (B), and a `/contact` route (C). A won on structure, B won on
finish, and A's desktop two-column grid was weak: an unequal 1.35fr / 1fr split
left the channel column short and the CV card narrow.

### Round two mixes

**M1 — band section.** The B footer band promoted into the section. Shortest of
the three (573 px desktop, 543 px mobile), but the CV has no card.

![M1 desktop](contact/mix-band-desktop.webp)

**M2 — stacked.** Full-width CV card plus three equal tiles. Shipped, with the
email tile widened so priority is no longer flat.

![M2 desktop](contact/mix-stacked-desktop.webp)

**M3 — split.** CV section plus the band as footer. Coherent, but it ends the
page with two contact clusters and ends heavier than the shipped version.

![M3 desktop](contact/mix-split-desktop.webp)

### M1 vs M2, measured

|                         | M1 band                 | M2 stacked            |
| ----------------------- | ----------------------- | --------------------- |
| Section height, desktop | 573 px                  | 744 px                |
| Section height, mobile  | 543 px                  | 844 px                |
| Email type size         | 28 px                   | 16 px (20 px shipped) |
| Channel targets         | 108×42, 117×42 px pills | 291×122 px tiles      |
| CV as an object         | no, a button            | yes, a card           |

Both shared one defect, fixed in the shipped component: micro labels at
zinc-500 / 12 px measured 3.24:1, below AA. zinc-400 gives 6.1:1.

</details>

## Files

```text
src/lib/components/ContactSection.svelte   new
src/routes/+page.svelte                    renders the section
src/routes/+layout.svelte                  footer removed, nav link added
static/cv.pdf                              placeholder, replace
docs/prototypes/contact/*.webp             screenshots above
```

Removed: `src/routes/prototypes/**`, `src/lib/proto/**`.
