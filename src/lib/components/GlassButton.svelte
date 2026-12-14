<script lang="ts">
	/**
	 * GlassButton — the site's panel material, made interactive.
	 *
	 * The site's identity is `.glass` (7% white fill, hairline border, 20px
	 * radius, blur over the starfield). Earlier prototypes explored matte
	 * "physical" caps (metal/chunky/knob) and frosted caps with a cast edge
	 * (hybrid). Both add mass, which fights a translucent page. This component
	 * keeps the panel's material and signals interactivity with *light*: a
	 * starlight hairline on the top edge, accent light pooled along the bottom
	 * edge, a bloom that bleeds out from behind the glass, and, on hover, light
	 * catching the top of the glass.
	 */
	export let size: 'sm' | 'md' | 'lg' | 'icon' = 'md';
	export let tone: 'neutral' | 'accent' = 'neutral';
	export let disabled = false;
	export let type: 'button' | 'submit' | 'reset' = 'button';
	/** When set the control renders as an anchor instead of a button. */
	export let href: string | undefined = undefined;
	export let target: string | undefined = undefined;
	export let rel: string | undefined = undefined;
	/** Required when the slot holds only an icon. */
	export let ariaLabel: string | undefined = undefined;
</script>

<svelte:element
	this={href ? 'a' : 'button'}
	class="g-btn"
	data-size={size}
	aria-label={ariaLabel}
	data-tone={tone}
	type={href ? undefined : type}
	disabled={href ? undefined : disabled}
	{href}
	{target}
	{rel}
	on:click
>
	<span class="g-bloom" aria-hidden="true" />
	<span class="g-face glass-face">
		<span class="g-pool" aria-hidden="true" />
		<span class="g-sheen" aria-hidden="true" />
		<span class="g-label"><slot /></span>
	</span>
</svelte:element>

<style lang="postcss">
	/* ── Frame ──────────────────────────────────────────────────────────
	   The button is a stage: the bloom sits behind, the face is the panel. */
	.g-btn {
		--radius: 1rem;
		--pad-x: 1.35rem;
		--pad-y: 0.8rem;
		--fs: 1rem;
		--glow: 147 197 253; /* blue-300, the site accent */
		--bloom: 0.5;
		--ink: #f4f4f5;

		position: relative;
		display: inline-flex;
		padding: 0;
		border: 0;
		background: transparent;
		border-radius: var(--radius);
		color: var(--ink);
		font-family: inherit;
		font-size: var(--fs);
		font-weight: 600;
		line-height: 1.15;
		letter-spacing: 0.01em;
		text-decoration: none;
		cursor: pointer;
		isolation: isolate;
		/* In a flex column (work cards) the pill hugs its label instead of stretching. */
		align-self: flex-start;
		-webkit-tap-highlight-color: transparent;
		transition: transform 0.14s cubic-bezier(0.2, 0.8, 0.3, 1);
	}

	.g-btn[data-size='sm'] {
		--radius: 0.85rem;
		--pad-x: 1rem;
		--pad-y: 0.5rem;
		--fs: 0.875rem;
		--bloom: 0.35;
	}

	.g-btn[data-size='lg'] {
		--radius: 1.5rem;
		/* Scales down on narrow phones so the label never touches the edge. */
		--pad-x: clamp(1.25rem, 5vw, 2.25rem);
		--pad-y: clamp(0.75rem, 2.4vw, 1rem);
		/* Height-aware, and never as loud as the hero heading it sits under. */
		--fs: var(--text-cta, clamp(1.75rem, 11vw, 2.25rem));
		--bloom: 0.62;
	}

	/* ── Shapes ── */
	/* Icon-only: a round control for nav arrows and other glyph buttons. */
	.g-btn[data-size='icon'] {
		--radius: 999px;
		--pad-x: 0;
		--pad-y: 0;
		--fs: 1.5rem;
		--bloom: 0.35;
		width: 2.75rem;
		height: 2.75rem;
		align-self: center;
	}

	/* ── Tones ── */
	.g-btn[data-tone='neutral'] {
		--glow: 228 228 231; /* zinc-200 */
		--tint: 255 255 255;
		--bloom: 0.22;
	}

	.g-btn[data-tone='accent'] {
		--glow: 147 197 253;
		--tint: 147 197 253;
	}

	/* ── Bloom: light bleeding out from behind the panel ── */
	.g-bloom {
		position: absolute;
		inset: -6px;
		z-index: -1;
		border-radius: inherit;
		pointer-events: none;
		opacity: calc(var(--bloom) * 0.4);
		background: radial-gradient(
			70% 90% at 50% 62%,
			rgb(var(--glow) / 0.55),
			rgb(var(--glow) / 0) 72%
		);
		filter: blur(20px);
		transition: opacity 0.35s ease;
	}

	/* ── The panel ── */
	.g-face {
		position: relative;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		box-sizing: border-box;
		width: 100%;
		border-radius: inherit;
		padding: var(--pad-y) var(--pad-x);
		overflow: hidden;
		/* Material lives in .glass-face (app.css) so the carousel controls can
		   wear the exact same panel. */
		transition: border-color 0.3s ease, box-shadow 0.3s ease, background 0.3s ease;
	}

	/* Hairline of starlight along the top edge. */
	.g-face::before {
		content: '';
		position: absolute;
		top: 0;
		left: 12%;
		right: 12%;
		height: 1px;
		background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.7), transparent);
		pointer-events: none;
		/* Dim at rest, bright on hover so the crisp line and the soft crown
		   reflection below it read as one light source. */
		opacity: 0.6;
		transition: opacity 0.3s ease;
	}

	.g-label {
		position: relative;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 0.45em;
		white-space: nowrap;
		text-shadow: 0 1px 2px rgba(0, 0, 0, 0.35);
	}

	/* ── Caustic pool: accent light collecting at the bottom of the glass ── */
	.g-pool {
		position: absolute;
		inset: 0;
		pointer-events: none;
		opacity: 0.85;
		background: radial-gradient(
			58% 66% at 50% 104%,
			rgb(var(--tint) / 0.5),
			rgb(var(--tint) / 0) 72%
		);
		/* Anchored to the bottom edge: the light grows down and out, never
		   lifting away from the rim and leaving a dark gap. */
		transform-origin: 50% 100%;
		transition: opacity 0.35s ease, transform 0.45s ease;
	}

	/* ── Hover reflection: light catching the top of the glass ──
	   A soft elliptical glow centred above the top rim that fades out by
	   mid-height, so the light appears to grow down from the crown. */
	.g-sheen {
		position: absolute;
		inset: 0;
		pointer-events: none;
		opacity: 0;
		background: radial-gradient(
			110% 76% at 50% -8%,
			rgba(255, 255, 255, 0.34) 0%,
			rgb(var(--tint) / 0.14) 30%,
			rgb(var(--tint) / 0) 68%
		);
		/* Anchored to the top edge: the reflection grows down from the crown,
		   never slides across the face. */
		transform-origin: 50% 0;
		transform: scaleY(0.7);
		transition: opacity 0.35s ease, transform 0.45s cubic-bezier(0.2, 0.7, 0.2, 1);
	}

	/* ═══ Interaction ═══ */
	.g-btn:not([disabled]):hover .g-face {
		border-color: rgba(255, 255, 255, 0.3);
		box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.5), inset 0 -1px 0 rgb(var(--tint) / 0.5),
			0 12px 32px -18px rgba(0, 0, 0, 0.6), 0 0 0 1px rgb(var(--glow) / 0.18);
	}

	.g-btn:not([disabled]):hover .g-bloom {
		opacity: var(--bloom);
	}

	.g-btn:not([disabled]):hover .g-face::before {
		opacity: 1;
	}

	.g-btn:not([disabled]):hover .g-sheen {
		opacity: 1;
		transform: scaleY(1);
	}

	.g-btn:not([disabled]):hover .g-pool {
		opacity: 1;
		transform: scaleY(1.08);
	}

	.g-btn:not([disabled]):hover {
		transform: translateY(-1px);
	}

	.g-btn:not([disabled]):active {
		transform: translateY(1px) scale(0.994);
	}

	.g-btn:not([disabled]):active .g-face {
		background: linear-gradient(180deg, rgba(255, 255, 255, 0.04), rgba(255, 255, 255, 0.08) 100%);
		box-shadow: inset 0 8px 20px -6px rgba(0, 0, 0, 0.55), inset 0 1px 0 rgba(255, 255, 255, 0.14);
	}

	.g-btn:not([disabled]):active .g-sheen {
		opacity: 0;
	}

	/* ═══ States ═══ */
	.g-btn:focus-visible {
		outline: 2px solid rgb(var(--glow) / 0.9);
		outline-offset: 3px;
	}

	.g-btn[disabled] {
		cursor: not-allowed;
		opacity: 0.45;
	}

	.g-btn[disabled] .g-bloom {
		opacity: 0;
	}

	@media (prefers-reduced-motion: reduce) {
		.g-btn,
		.g-face,
		.g-face::before,
		.g-pool,
		.g-sheen {
			transition: border-color 0.2s ease, box-shadow 0.2s ease, opacity 0.2s ease;
		}
		.g-btn:not([disabled]):hover,
		.g-btn:not([disabled]):active {
			transform: none;
		}
		/* The reflection still appears, but only by brightening: it sits at its
		   final geometry from the start. */
		.g-sheen,
		.g-btn:not([disabled]):hover .g-sheen,
		.g-btn:not([disabled]):hover .g-pool {
			transform: none;
		}
	}
</style>
