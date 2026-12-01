<script lang="ts">
	import { tweened } from 'svelte/motion';
	import { cubicOut } from 'svelte/easing';
	import { onMount, onDestroy } from 'svelte';
	import { browser } from '$app/environment';
	import type { Work } from '$lib/data/types';
	import CarouselWorkCard from './CarouselWorkCard.svelte';
	import GlassButton from './GlassButton.svelte';
	import { signalPan, PAN_SETTLE_MS } from '$lib/starfieldStore';
	import { perfFlagEnabled } from '$lib/perfFlags';

	export let works: Work[];

	const reducedMotion = browser ? matchMedia('(prefers-reduced-motion: reduce)') : null;

	// lean: A/B scaffolding — ceiling: owner concludes the A/B. upgrade: remove the flag plumbing and hard-code the winning config
	// restblur arm: the look-preserving replacement for nofocusblur. The focused
	// card keeps its frost at rest and loses it only while the 420ms pan is in
	// motion, where the movement hides the difference; at rest it is
	// pixel-identical to today. One class on <html> drives the CSS gate in
	// CarouselWorkCard.svelte, so no per-card state is involved.
	const RESTBLUR = perfFlagEnabled('restblur');
	let panTimer: ReturnType<typeof setTimeout> | null = null;

	function markPanning() {
		if (!RESTBLUR) return;
		const root = document.documentElement;
		root.classList.add('is-panning');
		// Re-armed on every tap, so a fast double tap keeps the flat glass
		// through both tweens and only settles once the last one ends.
		if (panTimer) clearTimeout(panTimer);
		panTimer = setTimeout(() => {
			root.classList.remove('is-panning');
			panTimer = null;
		}, PAN_SETTLE_MS);
	}

	onDestroy(() => {
		if (panTimer) clearTimeout(panTimer);
		// Teardown must not leave the page stuck in the flat state. Guarded by
		// the flag (always false during SSR) because onDestroy also runs at the
		// end of the server render, where document does not exist.
		if (RESTBLUR) document.documentElement.classList.remove('is-panning');
	});

	// Snappy ease-out: leaves immediately and settles without overshoot, close
	// to the browser's native scroll-into-view feel.
	const pan = tweened(0, { duration: 420, easing: cubicOut });

	// lean: A/B scaffolding — ceiling: owner concludes the A/B. upgrade: remove the flag plumbing and hard-code the winning config
	// a2 arm: skip the JS tween entirely and write the final pan value once.
	// The planes carry the motion instead, as a CSS transition on transform
	// (see CarouselWorkCard.svelte), so the whole switch animates on the
	// compositor with no per-frame style writes from Svelte. The easing in the
	// CSS transition matches cubicOut closely enough to read the same.
	// perfFlagEnabled returns false during SSR (the helper guards on `browser`),
	// so the server render is identical either way.
	const A2 = perfFlagEnabled('a2');

	let index = 0;
	let dragging = false;
	let dragStartX = 0;
	let root: HTMLDivElement;
	let inView = false;
	let heights: number[] = [];

	// The stage grows to fit the tallest card, so the planes' 3D layout never
	// clips the card content or collides with the controls below.
	$: stageHeight = Math.max(0, ...heights);

	onMount(() => {
		const observer = new IntersectionObserver(([entry]) => (inView = entry.isIntersecting), {
			threshold: 0.35
		});
		observer.observe(root);
		return () => observer.disconnect();
	});

	$: last = Math.max(works.length - 1, 0);

	function go(next: number) {
		const clamped = Math.min(Math.max(next, 0), last);
		// No-op move (a clamped edge or the already-active dot): do nothing at
		// all. Under restblur the old code still stripped the focused card's
		// frost for 480ms, i.e. a visible flicker for a pan that never happens.
		if (clamped === index) return;
		index = clamped;
		// lean: A/B scaffolding — ceiling: owner concludes the A/B. upgrade: remove the flag plumbing and hard-code the winning config
		// Tells Starfield a pan just started, so the panpause arm can idle the
		// canvas for the tween. Harmless when the arm is off. Under reduced
		// motion the pan lands in one frame, so there is no motion to hide the
		// frost drop or the starfield pause behind; skip both instead of
		// flickering.
		if (!reducedMotion?.matches) {
			signalPan();
			markPanning();
		}
		// a2 short-circuits the tween: the final offsets are written immediately
		// and the CSS transition on each plane (and veil) carries the 420ms
		// motion. Rapid taps retarget from the current computed transform for
		// free, because the browser interpolates from where the element
		// actually is. Reduced motion stays instant on both paths.
		if (A2 || reducedMotion?.matches) pan.set(index, { duration: 0 });
		else pan.set(index);
	}

	function onKeydown(event: KeyboardEvent) {
		if (!inView) return;
		const target = event.target as HTMLElement | null;
		if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
		if (event.key === 'ArrowLeft') {
			event.preventDefault();
			go(index - 1);
		} else if (event.key === 'ArrowRight') {
			event.preventDefault();
			go(index + 1);
		}
	}

	function onPointerDown(event: PointerEvent) {
		dragging = true;
		dragStartX = event.clientX;
	}

	function onPointerUp(event: PointerEvent) {
		if (!dragging) return;
		dragging = false;
		const dx = event.clientX - dragStartX;
		if (Math.abs(dx) > 48) go(index + (dx < 0 ? 1 : -1));
	}

	// Recomputed on every spring tick, not just on index change: reading `$pan`
	// here (rather than inside a helper) is what keeps Svelte subscribed.
	$: offsets = works.map((_, i) => $pan - i);
</script>

<svelte:window on:keydown={onKeydown} />

<div
	bind:this={root}
	class="carousel"
	role="group"
	aria-roledescription="carousel"
	aria-label="Selected work"
>
	<div
		class="stage"
		style={stageHeight ? `height: ${stageHeight}px` : ''}
		role="list"
		on:pointerdown={onPointerDown}
		on:pointerup={onPointerUp}
		on:pointercancel={() => (dragging = false)}
	>
		{#each works as work, i}
			<CarouselWorkCard
				{work}
				position={i + 1}
				total={works.length}
				active={i === index}
				offset={offsets[i]}
				bind:height={heights[i]}
			/>
		{/each}
	</div>

	<div class="controls">
		<GlassButton
			size="icon"
			tone="neutral"
			disabled={index === 0}
			ariaLabel="Previous project"
			on:click={() => go(index - 1)}
		>
			<span class="material-icons-round" aria-hidden="true">chevron_left</span>
		</GlassButton>

		<ul class="dots" role="tablist" aria-label="Choose a project">
			{#each works as work, i}
				<li role="presentation">
					<button
						role="tab"
						class:active={i === index}
						aria-selected={i === index}
						aria-label={work.title}
						on:click={() => go(i)}
					/>
				</li>
			{/each}
		</ul>

		<GlassButton
			size="icon"
			tone="neutral"
			disabled={index === last}
			ariaLabel="Next project"
			on:click={() => go(index + 1)}
		>
			<span class="material-icons-round" aria-hidden="true">chevron_right</span>
		</GlassButton>
	</div>
</div>

<style lang="postcss">
	.carousel {
		@apply relative w-full;
		/* Full-bleed stage: the deck can use the whole viewport, not the narrower
		   text column. main's 1600px column must not clip it, so #work carries no
		   overflow rule. */
		width: 100vw;
		margin-inline: calc(50% - 50vw);
		/* Clip the off-stage cards here rather than leaning on body overflow alone:
		   `clip` (not `hidden`) keeps no scrollable overflow area, so the deck
		   cannot widen the document or be panned on touch browsers. The root also
		   sets overflow-x: clip as a page-wide backstop (see app.css). */
		overflow-x: clip;
		/* Single width knob for the whole deck, derived from both viewport axes:
		   the card is the smaller of a width share, a hard cap and a share of the
		   viewport height, so it grows with the screen but never outgrows the
		   fold. svh (with a vh fallback) keeps mobile toolbars out of the math.
		   No clamp floor: a floor is what pushed the card past the bottom of
		   short viewports. */
		--card-w: min(86vw, 50rem, 74vh);
		--card-w: min(86vw, 50rem, 74svh);
		--deck-gap: clamp(0.75rem, min(2vw, 3svh), 2rem);
	}

	/* Small screens: the gap shrinks so the next card still peeks in at the
	   edge of the screen. */
	@media (max-width: 639px) {
		.carousel {
			--deck-gap: clamp(0.5rem, 3vw, 0.75rem);
		}
	}

	/* Short, wide viewports (a phone in landscape, a squat desktop window): the
	   card lies on its side, so it can be wide and still fit above the fold.
	   Keep this condition in sync with CarouselWorkCard.svelte. */
	@media (orientation: landscape) and (max-height: 40rem) {
		.carousel {
			--card-w: min(78vw, 40rem);
			--deck-gap: 0.75rem;
		}
	}

	.stage {
		@apply relative w-full;
		height: 27rem;
		/* Perspective is what gives the side cards' slight yaw a depth cue.
		   Kept flat (no preserve-3d) so backdrop-filter keeps working; see
		   docs/backdrop-filter-3d.md. */
		perspective: 1400px;
		perspective-origin: 50% 50%;
		touch-action: pan-y;
		cursor: grab;
	}

	.stage:active {
		cursor: grabbing;
	}

	.controls {
		@apply flex items-center justify-center gap-6 mt-6;
	}

	/* Bare marks, no panel: the glass belongs to the arrows on either side. */
	.dots {
		@apply flex items-center gap-2.5 list-none p-0 m-0;
	}

	.dots button {
		@apply block w-2.5 h-2.5 rounded-full cursor-pointer
		       bg-white/25 transition-all duration-300;
	}

	.dots button.active {
		@apply bg-blue-300 w-6;
	}
</style>
