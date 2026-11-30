<script lang="ts">
	export let icon: string;
	/** Ligature text, for icon fonts that render a glyph from their content. */
	export let glyph: string | undefined = undefined;
	export let name: string;
	export let active = false;
</script>

<li class="skill-item">
	<button class="chip" aria-pressed={active} on:click>
		<span class="{icon} skill-icon select-none" aria-hidden="true">{glyph ?? ''}</span>
		<span class="skill-name">{name}</span>
	</button>
</li>

<style lang="postcss">
	.skill-item {
		@apply flex list-none;
	}

	/* Its own material, not GlassButton's. The button's lit layers (bloom, caustic
	   pool, starlight hairline, 18px backdrop blur) read as one loud control on the
	   hero, but as glare when twelve of them sit in a row: twelve blurred panes
	   smear the starfield and every chip carries a blue rim, because .glass-face
	   sets --tint itself and so overrides the neutral tone. A flat two-stop pane
	   with white rims keeps the same glass family and stays quiet in bulk. */
	.chip {
		@apply inline-flex items-center;
		gap: 0.45em;
		padding: 0.5rem 1rem;
		border: 1px solid rgba(255, 255, 255, 0.14);
		border-radius: 0.85rem;
		background: linear-gradient(165deg, rgba(255, 255, 255, 0.12), rgba(255, 255, 255, 0.04));
		box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.34), inset 0 -1px 0 rgba(255, 255, 255, 0.28),
			0 8px 26px -16px rgba(0, 0, 0, 0.6);
		font: inherit;
		font-size: 0.875rem;
		font-weight: 600;
		line-height: 1.15;
		color: #d4d4d8;
		cursor: pointer;
		-webkit-tap-highlight-color: transparent;
		transition: background 0.25s ease, border-color 0.25s ease, box-shadow 0.25s ease,
			color 0.25s ease, transform 0.14s ease;
	}

	.chip:hover {
		border-color: rgba(255, 255, 255, 0.3);
	}

	.chip:active {
		transform: translateY(1px);
	}

	.chip:focus-visible {
		outline: 2px solid rgb(147 197 253 / 0.9);
		outline-offset: 3px;
	}

	/* Selected: accent rim, accent fill, and a ring — the state has to survive
	   sitting next to eleven neighbours at 14px. */
	.chip[aria-pressed='true'] {
		border-color: rgb(147 197 253 / 0.55);
		background: linear-gradient(165deg, rgb(147 197 253 / 0.22), rgb(147 197 253 / 0.1));
		box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.45), inset 0 -1px 0 rgb(147 197 253 / 0.6),
			0 0 0 1px rgb(147 197 253 / 0.35), 0 12px 30px -18px rgb(147 197 253 / 0.8);
		color: #f4f4f5;
	}

	/* Sized here rather than in the icon font's own rule: the scoped selector
	   outranks the Material font's 24px. */
	.skill-icon {
		@apply flex-shrink-0;
		color: #a1a1aa;
		font-size: 18px;
		width: 20px;
		line-height: 1;
		text-align: center;
	}

	.skill-name {
		@apply font-medium;
	}

	@media (prefers-reduced-motion: reduce) {
		.chip {
			transition: background 0.2s ease, border-color 0.2s ease, box-shadow 0.2s ease,
				color 0.2s ease;
		}

		.chip:active {
			transform: none;
		}
	}
</style>
