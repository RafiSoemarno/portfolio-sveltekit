<script lang="ts">
	import type { Work } from '$lib/data/types';
	import { browser } from '$app/environment';
	import { perfFlagEnabled } from '$lib/perfFlags';
	import GlassButton from './GlassButton.svelte';

	// lean: A/B scaffolding — ceiling: owner concludes the A/B. upgrade: remove the flag plumbing and hard-code the winning config
	// The sm/ variant is generated at half resolution; the path convention is
	// the original with `sm/` inserted after `/works/`.
	const SMALL_IMAGES = perfFlagEnabled('smallimg');
	$: imageSrc = SMALL_IMAGES ? work.image.replace('/works/', '/works/sm/') : work.image;

	export let work: Work;
	export let position: number; // 1-based slot in the list
	export let total: number;
	export let offset: number; // distance from the focused plane, in card slots
	export let active = false;
	export let height = 0; // measured content height, reported to the parent stage

	// Deck geometry. Every card that is not focused sits at the same depth and
	// the horizontal gap between neighbours is constant, so the deck reads as
	// one evenly spaced row with a slight inward tilt instead of a receding fan.
	const GAP = 32; // px between adjacent card edges (see --deck-gap)
	const SCALE = 0.9; // resting scale of every non-focused card
	const TILT = 8; // deg of inward yaw on every non-focused card
	const DIM = 0.6; // veil opacity on every non-focused card

	// lean: A/B scaffolding — ceiling: owner concludes the A/B. upgrade: remove the flag plumbing and hard-code the winning config
	// On a phone-width deck only the +/-1 neighbours are ever visible, so
	// parking at 3 makes the tween commute ~5 invisible planes every frame.
	// 1.5 still sits ~1.4 card-widths off-centre (fully off-screen at 390px),
	// so the clamp is invisible. Positions are a continuous function of the
	// clamped offset, so dots and drags resume mid-motion correctly. Read once
	// at mount and deliberately not re-read on resize: this is an A/B arm, not
	// a shipped behaviour.
	const PARK_RADIUS = browser && perfFlagEnabled('tightpark') && window.innerWidth < 640 ? 1.5 : 3;

	// Clamped so a card never travels further than the layout was tuned for.
	$: o = Math.max(-PARK_RADIUS, Math.min(PARK_RADIUS, offset));
	$: d = Math.abs(o);
	$: dir = o > 0 ? -1 : 1; // later slots sit to the right
	$: scale = 1 - Math.min(d, 1) * (1 - SCALE);
	$: rotY = -o * TILT; // side cards yaw their inner edge away from the focused card
	$: dim = Math.min(d, 1) * DIM;
	// Distance from the focused card's centre: half of the focused card, half of
	// a scaled neighbour, then one GAP. Each further card adds only SCALE + GAP.
	$: units = d <= 1 ? d * (0.5 + SCALE / 2) : 0.5 + SCALE / 2 + (d - 1) * SCALE;
	$: x = `calc(var(--card-w) * ${dir * units} + var(--deck-gap, ${GAP}px) * ${dir * d})`;
	$: zIndex = 1000 - Math.round(d * 100);
</script>

<div
	bind:clientHeight={height}
	class="plane"
	class:focused={active}
	role="listitem"
	aria-label="{position} of {total}: {work.title}"
	aria-hidden={!active}
	inert={!active}
	style="transform: translate(-50%, -50%) translateX({x}) rotateY({rotY}deg) scale({scale});
		z-index: {zIndex};"
>
	<article class="slide glass">
		<div class="image-wrap">
			<img src={imageSrc} alt={work.title} draggable="false" />
		</div>
		<div class="body">
			<h3>{work.title}</h3>
			<p>{work.description}</p>
			{#if work.skills && work.skills.length > 0}
				<ul class="skill-list" aria-label="Skills demonstrated">
					{#each work.skills as tag}
						<li>{tag}</li>
					{/each}
				</ul>
			{/if}
			{#if work.link}
				<GlassButton
					size="sm"
					tone="accent"
					href={work.link}
					target="_blank"
					rel="noopener noreferrer"
				>
					<span class="material-icons-round align-middle" aria-hidden="true">open_in_new</span>
					View project
				</GlassButton>
			{/if}
		</div>
		<!-- Painted veil instead of plane opacity: opacity < 1 would turn the
		     plane into a backdrop root and drop the glass blur. Driven by the
		     same tween as the movement, so the dimming stays in step. -->
		<div class="veil" aria-hidden="true" style="opacity: {dim}" />
	</article>
</div>

<style lang="postcss">
	/* Plane: the layout wrapper unique to the carousel. Its width is the single
	   size knob for the whole deck; the parent sets --card-w per breakpoint. */
	.plane {
		@apply absolute top-1/2 left-1/2;
		width: var(--card-w, clamp(20rem, min(62vw, 74vh), 52rem));
		width: var(--card-w, clamp(20rem, min(62vw, 74svh), 52rem));
		/* The card is a drag surface: don't let a drag select its text. */
		user-select: none;
		-webkit-user-select: none;
		/* Keep the transform hint only: `will-change: opacity` would create a
		   backdrop root and disable backdrop-filter on descendants. See
		   docs/backdrop-filter-3d.md. */
		will-change: transform;
		pointer-events: none;
	}

	.plane.focused {
		pointer-events: auto;
	}

	/* lean: A/B scaffolding — ceiling: owner concludes the A/B. upgrade: remove the flag plumbing and hard-code the winning config */
	/* a2 arm: WorkCarousel writes the final pan value in one go and these
	   transitions carry the 420ms move on the compositor, so the main thread
	   does no per-frame style work. The timing function matches the old
	   cubicOut tween closely. Both endpoints use the same transform function
	   list, so the browser interpolates translateX/rotateY/scale per function
	   and the rest pose is byte-identical to the tweened one. The veil fades
	   with the same curve so the dimming stays in step with the motion. */
	:global(html[data-perf-a2]) .plane {
		transition: transform 420ms cubic-bezier(0.33, 1, 0.68, 1);
	}

	:global(html[data-perf-a2]) .veil {
		transition: opacity 420ms cubic-bezier(0.33, 1, 0.68, 1);
	}

	/* Reduced motion must stay instant: the duration-0 write already lands the
	   final transform immediately, so the CSS must not animate it. The ring
	   override lives below its arm rules, where it can win on source order. */
	@media (prefers-reduced-motion: reduce) {
		:global(html[data-perf-a2]) .plane,
		:global(html[data-perf-a2]) .veil {
			transition: none;
		}
	}

	.plane.focused .slide {
		box-shadow: 0 0 0 1px rgba(255, 255, 255, 0.14), 0 30px 80px -20px rgba(0, 0, 0, 0.7);
	}

	/* lean: A/B scaffolding — ceiling: owner concludes the A/B. upgrade: remove the flag plumbing and hard-code the winning config */
	/* Only the focused card blurs its backdrop. Flanking cards are already
	   dimmed by the painted .veil, so dropping their blur is nearly invisible
	   but removes their render pass (which also samples #cover's blur). */
	:global(html[data-perf-focusedblur]) .plane:not(.focused) .slide {
		-webkit-backdrop-filter: none;
		backdrop-filter: none;
	}

	/* lean: A/B scaffolding — ceiling: owner concludes the A/B. upgrade: remove the flag plumbing and hard-code the winning config */
	/* nofocusblur arm: the focused card is the biggest, moving plane, so its
	   live backdrop sample is the last expensive blur on the deck. Drops it to
	   the same flat glass as the parked cards. */
	:global(html[data-perf-nofocusblur]) .plane.focused .slide {
		-webkit-backdrop-filter: none;
		backdrop-filter: none;
	}

	/* lean: A/B scaffolding — ceiling: owner concludes the A/B. upgrade: remove the flag plumbing and hard-code the winning config */
	/* restblur arm: the look-preserving replacement for nofocusblur. The
	   focused card drops its frost only while a pan is in motion; WorkCarousel
	   toggles .is-panning on <html> for 480ms after a tap. At rest this rule
	   matches nothing, so the card is pixel-identical to today. */
	:global(html[data-perf-restblur].is-panning) .plane.focused .slide {
		-webkit-backdrop-filter: none;
		backdrop-filter: none;
	}

	/* lean: A/B scaffolding — ceiling: owner concludes the A/B. upgrade: remove the flag plumbing and hard-code the winning config */
	/* snapring arm: the focus ring pops on at tap time instead of easing its
	   box-shadow for 420ms, removing a per-tick paint on the focused card. */
	:global(html[data-perf-snapring]) .slide {
		transition: none;
	}

	/* lean: A/B scaffolding — ceiling: owner concludes the A/B. upgrade: remove the flag plumbing and hard-code the winning config */
	/* fadering arm: the look-preserving replacement for snapring. The ring
	   still eases in over 420ms, but as opacity on a pseudo-element the
	   compositor can fade instead of a box-shadow the main thread repaints on
	   every tick. At rest it paints the same ring the base focused rule paints.
	   The pseudo lives on .plane, not .slide: .slide is overflow:hidden (to
	   round the image), which would clip the ring's own outer shadow. .plane
	   has the same box as the card (the slide is its only child and is
	   full-width), and no clip, so the ring paints outside the card as before.
	   border-radius matches .glass. */
	:global(html[data-perf-fadering]) .slide {
		transition: none;
	}

	:global(html[data-perf-fadering]) .plane::after {
		content: '';
		position: absolute;
		inset: 0;
		border-radius: 1.25rem;
		pointer-events: none;
		box-shadow: 0 0 0 1px rgba(255, 255, 255, 0.14), 0 30px 80px -20px rgba(0, 0, 0, 0.7);
		opacity: 0;
		transition: opacity 420ms cubic-bezier(0.33, 1, 0.68, 1);
	}

	:global(html[data-perf-fadering]) .plane.focused::after {
		opacity: 1;
	}

	/* Ring lives only on ::after under fadering, so neutralise the slide's own
	   instant focused shadow (otherwise the ring would double up). */
	:global(html[data-perf-fadering]) .plane.focused .slide {
		box-shadow: none;
	}

	/* fadering under reduced motion: the ring must pop, not fade. Declared
	   after the arm's transition so it wins on source order; the .focused
	   variant only flips opacity, so one selector covers both states. */
	@media (prefers-reduced-motion: reduce) {
		:global(html[data-perf-fadering]) .plane::after {
			transition: none;
		}
	}

	/* Card styling mirrors WorkCard.svelte exactly, except the image sits on
	   top of the text block instead of beside it. */
	.slide {
		@apply relative flex flex-col items-start w-full overflow-hidden;
		box-shadow: 0 18px 50px -28px rgba(0, 0, 0, 0.6);
		/* Follows the tween timing so the focus ring arrives with the card. */
		transition: box-shadow 420ms cubic-bezier(0.33, 1, 0.68, 1);
	}

	/* Fixed image ratio keeps every card the same shape at a given width; the
	   text below is free to take its natural height. */
	.image-wrap {
		@apply w-full flex-shrink-0 overflow-hidden;
		aspect-ratio: 16 / 10;
	}

	/* Short, wide viewports: the card lies on its side, image left, body right,
	   so a wide card can still fit above the fold. The card stays content
	   sized and the image stretches to match the body; the max-height is only
	   a guard for unusually long copy. Keep this condition in sync with
	   WorkCarousel.svelte. */
	@media (orientation: landscape) and (max-height: 40rem) {
		.slide {
			@apply flex-row items-stretch;
			max-height: min(78vh, 22rem);
			max-height: min(78svh, 22rem);
		}

		.image-wrap {
			@apply h-auto flex-none;
			flex-basis: 42%;
			aspect-ratio: auto;
		}

		.body {
			@apply p-4 gap-2 overflow-hidden;
		}

		h3 {
			@apply text-xl;
		}

		p {
			@apply text-sm;
			/* Three lines keep the natural card height inside the fold on a
			   390px-tall phone; the rest of the copy is still in the DOM. */
			display: -webkit-box;
			-webkit-line-clamp: 3;
			-webkit-box-orient: vertical;
			overflow: hidden;
		}
	}

	img {
		@apply w-full h-full object-cover object-top;
		-webkit-user-drag: none;
	}

	.veil {
		@apply absolute inset-0 pointer-events-none;
		background: #07090f;
		border-radius: inherit;
	}

	.body {
		@apply flex flex-col gap-3 flex-1 w-full p-5;
	}

	@screen md {
		.body {
			@apply gap-4 p-6;
		}
	}

	@screen xl {
		.body {
			@apply p-8;
		}
	}

	h3 {
		@apply text-2xl font-semibold text-zinc-100;
	}

	p {
		@apply text-sm text-zinc-300 leading-relaxed;
	}

	@screen md {
		h3 {
			@apply text-3xl;
		}

		p {
			@apply text-base;
		}
	}

	.skill-list {
		@apply flex flex-wrap gap-2 list-none p-0 m-0;
	}

	.skill-list li {
		@apply text-xs text-zinc-300 bg-white bg-opacity-10 rounded-full px-2.5 py-1;
	}

	@screen md {
		.skill-list li {
			@apply text-sm px-3;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.slide {
			transition: none;
		}
	}
</style>
