<script lang="ts">
	import Skill from '$lib/components/Skill.svelte';
	import Achievement from '$lib/components/Achievement.svelte';
	import WorkCarousel from '$lib/components/WorkCarousel.svelte';
	import { triggerWarp } from '$lib/starfieldStore';
	import type { PageData } from './$types';
	import { spring } from 'svelte/motion';
	import { browser } from '$app/environment';

	export let data: PageData;

	const status = [
		{ icon: 'school',      text: 'Binus International' },
		{ icon: 'biotech',     text: 'Business Information Systems' },
		{ icon: 'location_on', text: 'Bogor, Indonesia' },
		{ icon: 'language',    text: 'English & Bahasa Indonesia' }
	];

	function scrollTo(id: string) {
		document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
	}

	// Pointer parallax: shifts opposite the starfield's camera pan, with a slight 3D tilt.
	const tilt = spring({ x: 0, y: 0 }, { stiffness: 0.03, damping: 0.25, precision: 0.00001 });
	// Hero button: same pointer feed, higher damping so it trails the heading.
	const drift = spring({ x: 0, y: 0 }, { stiffness: 0.03, damping: 0.4, precision: 0.00001 });

	const reducedMotion = browser ? matchMedia('(prefers-reduced-motion: reduce)') : null;

	function tiltToPointer(event: MouseEvent) {
		if (reducedMotion?.matches) return;
		const nx = event.clientX / window.innerWidth - 0.5;
		const ny = event.clientY / window.innerHeight - 0.5;
		tilt.set({ x: nx, y: ny });
		drift.set({ x: nx, y: ny });
	}
</script>

<svelte:window on:mousemove={tiltToPointer} />

<svelte:head>
	<title>Rafi Soemarno</title>
	<meta name="description" content="Portfolio of Rafi Soemarno — developer building functional web experiences." />
	<meta property="og:title" content="Rafi Soemarno" />
	<meta property="og:description" content="Portfolio of Rafi Soemarno — developer building functional web experiences." />
	<meta property="og:type" content="website" />
</svelte:head>

<!-- ══════════════════════════════════════════
     HERO
══════════════════════════════════════════ -->
<section id="hero">
	<div class="hero-content">
		<h1
			style="transform: perspective(800px) translate3d({$tilt.x * 12}px, {$tilt.y * 12}px, 0)
				rotateY({$tilt.x * 4}deg) rotateX({$tilt.y * -4}deg);"
		>
			I build functional web experiences.
		</h1>
		<div class="hero-cta" style="transform: translate3d({$drift.x * 6}px, {$drift.y * 6}px, 0);">
			<button on:click={() => { triggerWarp(); scrollTo('work'); }}>See my work.</button>
		</div>
	</div>
</section>

<!-- ══════════════════════════════════════════
     ABOUT
══════════════════════════════════════════ -->
<section id="about">
	<div class="section-content">
		<div class="about-bio glass">
			<p class="greeting">Hi, I'm Rafi.</p>
			<p class="tagline">
				I'm a Business Information Systems student at Binus International, based in Bogor, Indonesia.
				I enjoy building clean, functional web experiences — from thoughtful UI to solid backends.
			</p>
			<ul class="status-list">
				{#each status as item}
					<li>
						<span class="material-icons-round status-icon select-none" aria-hidden="true">{item.icon}</span>
						<span>{item.text}</span>
					</li>
				{/each}
			</ul>
		</div>

		<section class="sub-section">
			<h2 class="section-heading">Education</h2>
			<ul class="timeline">
				{#await data.streamed.achievements}
					<li class="loading">Loading…</li>
				{:then achievements}
					{#each achievements as achievement}
						<Achievement icon={achievement.icon} name={achievement.name} date={achievement.date} />
					{/each}
				{:catch}
					<li class="error">Could not load education data.</li>
				{/await}
			</ul>
		</section>

		<section class="sub-section">
			<h2 class="section-heading">Skills</h2>
			<ul class="skill-grid">
				{#await data.streamed.skills}
					<li class="loading">Loading…</li>
				{:then skills}
					{#each skills as skill}
						<Skill icon={skill.icon} name={skill.name} />
					{/each}
				{:catch}
					<li class="error">Could not load skills data.</li>
				{/await}
			</ul>
		</section>
	</div>
</section>

<!-- ══════════════════════════════════════════
     WORK
══════════════════════════════════════════ -->
<section id="work">
	<div class="section-content">
		<section class="sub-section">
			<h2 class="section-heading">Work</h2>
			<WorkCarousel works={data.works} />
		</section>
	</div>
</section>

<style lang="postcss">
	/* ── Shared ── */
	section {
		@apply relative w-full flex-shrink-0;
	}

	/* ══ Hero ══ */
	#hero {
		@apply flex items-center justify-center;
		min-height: 100vh;
		/* svh: the small viewport height, so a mobile toolbar cannot push the
		   hero past the fold. min-height, not height, so large text can still
		   grow the section instead of overflowing it. */
		min-height: 100svh;
	}

	/* Portrait screens grow taller without growing their content, so a hero tied
	   to the full viewport turns into a column of empty space. In portrait the
	   hero tracks the width instead: capped at 50rem, the heading stays centred
	   and the next section peeks in. Short screens never reach the cap, and
	   landscape layouts (including desktop) keep the full viewport height. */
	@media (orientation: portrait) {
		#hero {
			min-height: min(100svh, 50rem);
		}
	}

	.hero-content {
		@apply flex flex-col w-full mx-auto;
		max-width: var(--content-w);
		padding-inline: var(--page-x);
		gap: clamp(1.5rem, min(4vw, 5svh), 3rem);
	}

	h1 {
		@apply font-semibold text-center text-zinc-100 overflow-hidden;
		font-size: var(--text-hero);
		line-height: 1.1;
		will-change: transform;
	}

	/* Parallax carrier: keeps its own stacking context so the button's ::after
	   glow (z-index: -1) can still paint behind the button itself. */
	.hero-cta {
		@apply w-fit mx-auto;
		will-change: transform;
	}

	button {
		@apply relative w-fit font-semibold text-zinc-200 mx-auto p-4 rounded-2xl
		       border-4 border-zinc-200 cursor-pointer
		       transition-[background-color,color,border-color] duration-500;
		font-size: var(--text-cta);
	}

	button:hover {
		@apply text-zinc-900 bg-zinc-200;
	}

	button::after {
		@apply transition-all duration-500 bg-blue-300;
		content: '';
		opacity: 0;
		position: absolute;
		z-index: -1;
		filter: blur(25px);
		inset: -3px;
		border-radius: 1.25rem;
		will-change: auto;
		animation: glow 1.5s linear infinite;
	}

	button:hover::after {
		opacity: 1;
	}

	@property --a {
		syntax: '<angle>';
		inherits: false;
		initial-value: 0deg;
	}

	@keyframes glow {
		from { --a: 0deg; }
		to   { --a: 360deg; }
	}

	/* ══ About ══ */
	#about {
		@apply flex flex-col;
		/* No min-height: on a tall screen it padded the section out below the
		   skills grid, leaving dead space before Work. The section now ends with
		   its content, and #work's top padding sets the gap below it. */
		padding: var(--section-y) var(--page-x) 0;
		gap: var(--stack);
	}

	.section-content {
		@apply flex flex-col w-full mx-auto;
		max-width: var(--content-w);
		/* One token for the rhythm between the bio card, Education and Skills, and
		   for the gap that follows the section (see #work below). */
		gap: var(--gap-items);
	}

	.about-bio {
		@apply flex flex-col gap-6 p-8;
	}

	.greeting {
		@apply font-bold text-zinc-100;
		font-size: var(--text-title);
		line-height: 1.1;
	}

	.tagline {
		@apply text-zinc-400 leading-relaxed;
		font-size: clamp(1rem, min(1.6vw, 2svh), 1.125rem);
	}

	.status-list {
		@apply flex flex-col gap-3 p-0 m-0;
	}

	.status-list li {
		@apply flex items-center gap-3 text-zinc-300 list-none;
	}

	.status-icon {
		@apply text-zinc-500 flex-shrink-0;
		font-size: 20px;
	}

	.sub-section {
		@apply flex flex-col;
	}

	.section-heading {
		@apply text-xs font-semibold tracking-widest uppercase text-zinc-500 mb-5;
	}

	.timeline {
		@apply flex flex-col gap-5 p-0 m-0;
	}

	/* Pills, not a fixed grid: with no level pips there is nothing to align, so
	   each skill sizes to its own name and the row packs tight. */
	.skill-grid {
		@apply flex flex-wrap gap-3 p-0 m-0;
	}

	.loading {
		@apply text-zinc-600 text-sm list-none animate-pulse;
	}

	.error {
		@apply text-red-400 text-sm list-none;
	}

	/* ══ Work ══ */
	#work {
		@apply flex flex-col;
		/* The top padding is the whole gap between the last About item and the
		   Work heading, so it uses the same token as the item rhythm above. */
		padding: var(--gap-items) var(--page-x) calc(var(--stack) * 1.5);
		gap: 0;
		/* No overflow clipping here: #work lives inside main's 1600px column, so
		   clipping at this level would cut the full-bleed deck 160px inside the
		   screen edge. The deck clips itself; html clips the page. */
	}
</style>

