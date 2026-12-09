<script lang="ts">
	import Skill from '$lib/components/Skill.svelte';
	import TimelineCard from '$lib/components/TimelineCard.svelte';
	import WorkCarousel from '$lib/components/WorkCarousel.svelte';
	import ContactSection from '$lib/components/ContactSection.svelte';
	import GlassButton from '$lib/components/GlassButton.svelte';
	import { triggerWarp } from '$lib/starfieldStore';
	import { education, experiences, publications, skills, works } from '$lib/data';
	import type { Skill as SkillData } from '$lib/data/types';
	import { spring } from 'svelte/motion';
	import { onMount } from 'svelte';
	import { browser } from '$app/environment';

	// Skills filter Work: multi-select, OR semantics — a work shows when it
	// demonstrates any selected skill. The Set is replaced on every change, never
	// mutated in place, so Svelte sees each toggle.
	let selected = new Set<string>();

	function toggleSkill(name: string) {
		const next = new Set(selected);
		if (next.has(name)) next.delete(name);
		else next.add(name);
		selected = next;
	}

	function clearSkills() {
		selected = new Set();
	}

	$: filteredWorks =
		selected.size === 0
			? works
			: works.filter((work) => work.skills?.some((skill) => selected.has(skill)));

	// The carousel owns its index and pan, so a changed result set gets a fresh
	// deck instead of clamping a stale one: remount whenever the selection moves.
	$: filterKey = [...selected].sort().join('|');

	// Categories in the order the data lists them, so skills.json owns the order and
	// there is no second list to keep in sync.
	function groupSkills(list: SkillData[]) {
		const groups: { category: string; skills: SkillData[] }[] = [];
		for (const skill of list) {
			// An uncategorised skill joins one unlabelled group rather than
			// inventing an "Other" heading.
			const category = skill.category ?? '';
			const group = groups.find((entry) => entry.category === category);
			if (group) group.skills.push(skill);
			else groups.push({ category, skills: [skill] });
		}
		return groups;
	}

	const status = [
		{ icon: 'school', text: 'Graduated from Bina Nusantara University' },
		{ icon: 'biotech', text: 'Studied Business Information Systems' },
		{ icon: 'location_on', text: 'Located in Bogor, Indonesia' },
		{ icon: 'language', text: 'Fluent in English & Bahasa Indonesia' }
	];

	function scrollTo(id: string) {
		document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
	}

	// Pointer parallax: shifts opposite the starfield's camera pan, with a slight 3D tilt.
	const tilt = spring({ x: 0, y: 0 }, { stiffness: 0.03, damping: 0.25, precision: 0.00001 });
	// Hero button: same pointer feed, higher damping so it trails the heading.
	const drift = spring({ x: 0, y: 0 }, { stiffness: 0.03, damping: 0.4, precision: 0.00001 });

	const reducedMotion = browser ? matchMedia('(prefers-reduced-motion: reduce)') : null;

	// pointermove + a pointerType gate, not mousemove: touch taps fire a
	// synthetic mousemove, so on phones every tap would kick both springs for
	// seconds. Parallax is a mouse flourish; ignore non-mouse pointers.
	function tiltToPointer(event: PointerEvent) {
		if (event.pointerType !== 'mouse') return;
		if (reducedMotion?.matches) return;
		const nx = event.clientX / window.innerWidth - 0.5;
		const ny = event.clientY / window.innerHeight - 0.5;
		tilt.set({ x: nx, y: ny });
		drift.set({ x: nx, y: ny });
	}

	// A hidden tab pauses rAF mid-flight, so a spring task can resume with a
	// multi-second dt — and svelte/motion scales the spring force by that dt
	// with no clamp, throwing the hero off-screen on the first frame back.
	// Settling it to rest while hidden means it resumes from centre instead of
	// flying in from wherever the paused task stopped.
	onMount(() => {
		function settle() {
			if (!document.hidden) return;
			tilt.set({ x: 0, y: 0 }, { hard: true });
			drift.set({ x: 0, y: 0 }, { hard: true });
		}
		document.addEventListener('visibilitychange', settle);
		return () => document.removeEventListener('visibilitychange', settle);
	});
</script>

<svelte:window on:pointermove={tiltToPointer} />

<svelte:head>
	<title>Bismani Rafi Lusadi Soemarno</title>
	<meta name="description" content="Full-stack developer building with agents." />
	<meta property="og:title" content="Bismani Rafi Lusadi Soemarno" />
	<meta property="og:description" content="Full-stack developer building with agents." />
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
			Full-stack developer building with agents.
		</h1>
		<div class="hero-cta" style="transform: translate3d({$drift.x * 6}px, {$drift.y * 6}px, 0);">
			<GlassButton
				size="lg"
				tone="accent"
				on:click={() => {
					triggerWarp();
					scrollTo('work');
				}}
			>
				See my work.
			</GlassButton>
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
				I'm a Business Information Systems graduate from Bina Nusantara University, based in Bogor,
				Indonesia. I enjoy building clean, functional web experiences — from thoughtful UI to solid
				backends. I enjoy thinking deeply about systems and trying new AI-driven workflows.
			</p>
			<ul class="status-list">
				{#each status as item}
					<li>
						<span class="material-icons-round status-icon select-none" aria-hidden="true"
							>{item.icon}</span
						>
						<span>{item.text}</span>
					</li>
				{/each}
			</ul>
		</div>

		<section class="sub-section">
			<h2 class="section-heading">Experience</h2>
			<ul class="timeline">
				{#each experiences as experience}
					<TimelineCard
						icon={experience.icon}
						title={experience.role}
						date={experience.date}
						subtitle={experience.location
							? `${experience.company} · ${experience.location}`
							: experience.company}
						tags={experience.tags}
					/>
				{/each}
			</ul>
		</section>

		<section class="sub-section">
			<h2 class="section-heading">Education</h2>
			<ul class="timeline">
				{#each education as entry}
					<TimelineCard
						icon={entry.icon}
						title={entry.degree}
						date={entry.date}
						subtitle={entry.institution}
						tags={entry.tags}
					/>
				{/each}
			</ul>
		</section>

		<section class="sub-section">
			<h2 class="section-heading">Research &amp; Publications</h2>
			<ul class="timeline">
				{#each publications as publication}
					<TimelineCard
						icon={{
							class: 'material-icons-round',
							name: publication.type === 'Thesis' ? 'school' : 'article'
						}}
						title={publication.title}
						date={publication.year}
						subtitle={publication.venue
							? `${publication.type} · ${publication.venue}`
							: publication.type}
						description={publication.description}
						link={publication.link}
						linkLabel="Read paper"
					/>
				{/each}
			</ul>
		</section>

		<section class="sub-section">
			<h2 class="section-heading">Skills</h2>
			<div class="skill-panel glass" role="group" aria-label="Skills">
				{#each groupSkills(skills) as group}
					<div class="skill-row">
						{#if group.category}
							<span class="skill-group-label">{group.category}</span>
						{/if}
						<ul class="skill-grid" aria-label={group.category}>
							{#each group.skills as skill}
								<Skill
									icon={skill.icon}
									glyph={skill.glyph}
									name={skill.name}
									active={selected.has(skill.name)}
									on:click={() => toggleSkill(skill.name)}
								/>
							{/each}
						</ul>
					</div>
				{/each}
				<div class="skill-status" aria-live="polite">
					<span class="skill-status-text">
						{#if selected.size > 0}
							Showing {filteredWorks.length} of {works.length}
						{:else}
							Select skills to filter work
						{/if}
					</span>
					<!-- In flow in both states: a Clear button that only existed while
					     filtering would grow this row and move everything below it. -->
					<span class="clear-slot" class:idle={selected.size === 0}>
						<GlassButton
							size="sm"
							tone="neutral"
							disabled={selected.size === 0}
							on:click={clearSkills}
						>
							Clear
						</GlassButton>
					</span>
				</div>
			</div>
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
			{#if filteredWorks.length === 0}
				<p class="filter-empty">No projects demonstrate those skills yet.</p>
			{:else}
				{#key filterKey}
					<WorkCarousel works={filteredWorks} />
				{/key}
			{/if}
		</section>
	</div>
</section>

<!-- ══════════════════════════════════════════
     CONTACT
══════════════════════════════════════════ -->
<ContactSection />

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

	/* Parallax carrier: keeps its own stacking context so the CTA's bloom
	   (z-index: -1) can still paint behind the button itself. */
	.hero-cta {
		@apply w-fit mx-auto;
		will-change: transform;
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

	/* Skills live in one glass block: the pane states "these chips filter this list"
	   by containment. Every child carries the same padding-block, so a divider has
	   equal space above and below it, and the top and bottom edges breathe by the
	   same amount as the dividers do. */
	.skill-panel {
		--row-y: 0.95rem;
		padding-inline: 1.25rem;
		border-radius: 1.25rem;
	}

	.skill-panel > * {
		padding-block: var(--row-y);
	}

	.skill-panel > * + * {
		border-top: 1px solid rgba(255, 255, 255, 0.08);
	}

	.skill-row {
		@apply flex flex-wrap items-baseline gap-x-4 gap-y-2;
	}

	.skill-group-label {
		flex: 0 0 11.5rem;
		font-size: 0.65rem;
		font-weight: 700;
		letter-spacing: 0.14em;
		text-transform: uppercase;
		color: #71717a;
	}

	/* Below this width the label owns its own line, so the chips get the full row. */
	@media (max-width: 40rem) {
		.skill-group-label {
			flex: 1 1 100%;
		}
	}

	/* Status row: the instruction it carries becomes the result count, and the
	   Clear slot never leaves the flow, so toggling a chip moves nothing. */
	.skill-status {
		@apply flex items-center gap-3;
	}

	.skill-status-text {
		@apply text-xs tracking-wide uppercase text-zinc-400 whitespace-nowrap;
	}

	.clear-slot {
		@apply inline-flex;
	}

	/* Hidden, not removed: the button keeps its box, so the row keeps its height
	   and the section below never moves when a filter starts or stops. */
	.clear-slot.idle {
		visibility: hidden;
	}

	.filter-empty {
		@apply text-sm text-zinc-500;
	}

	.timeline {
		@apply flex flex-col gap-5 p-0 m-0;
	}

	/* The label is a column, so the chip list takes the rest of the row. */
	.skill-grid {
		@apply flex flex-wrap gap-3 p-0 m-0;
		flex: 1 1 auto;
		min-width: 0;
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
