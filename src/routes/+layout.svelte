<script>
	import '../app.css';
	import { onMount } from 'svelte';
	import Starfield from '$lib/Starfield.svelte';
	import { startTierMonitor } from '$lib/perfTier';

	let mobileMenuOpen = false;

	// lean: A/B scaffolding — ceiling: owner concludes the A/B. upgrade: remove the tier plumbing and hard-code the winning look
	// Adaptive demotion for the default stack only; the module is a no-op when
	// an explicit ?perf= is present, so a manual selection always wins.
	onMount(() => startTierMonitor());
</script>

<svelte:head>
	<title>Bismani Rafi Lusadi Soemarno</title>
	<meta name="description" content="Full-stack developer building with agents." />
	<meta name="author" content="Bismani Rafi Lusadi Soemarno" />
	<meta property="og:title" content="Bismani Rafi Lusadi Soemarno" />
	<meta property="og:description" content="Full-stack developer building with agents." />
	<meta property="og:type" content="website" />
	<link rel="stylesheet" href="/fonts/quicksand.css" />
	<link rel="stylesheet" href="/fonts/material-icons-round.css" />
	<link rel="stylesheet" href="/fonts/material-icons-outlined.css" />
	<link rel="stylesheet" href="/fonts/fa-brands.css" />
</svelte:head>

<header class="select-none" class:menu-open={mobileMenuOpen}>
	<div class="header-inner">
		<a href="/#hero" class="title">Rafi Soemarno</a>
		<menu>
			<a href="/#about" class="link">About</a>
			<a href="/#work" class="link">Work</a>
			<a href="/#contact" class="link">Contact</a>
		</menu>
		<div class="meta">
			<a
				href="mailto:soemarnorafi@gmail.com"
				target="_blank"
				rel="noopener noreferrer"
				aria-label="Email soemarnorafi@gmail.com"
				><span class="material-icons-round align-middle contact">mail</span><span class="meta-label"
					>soemarnorafi@gmail.com</span
				></a
			>
			<a
				href="https://github.com/RafiSoemarno"
				target="_blank"
				rel="noopener noreferrer"
				aria-label="GitHub: RafiSoemarno"
				><span class="fab fa-github contact align-middle" /><span class="meta-label"
					>RafiSoemarno</span
				></a
			>
			<a
				href="https://www.linkedin.com/in/rafi-soemarno/"
				target="_blank"
				rel="noopener noreferrer"
				aria-label="LinkedIn: Rafi Soemarno"
				><span class="fab fa-linkedin contact align-middle" /><span class="meta-label"
					>Rafi Soemarno</span
				></a
			>
		</div>
		<button
			class="hamburger"
			on:click={() => (mobileMenuOpen = !mobileMenuOpen)}
			aria-label="Toggle navigation"
			aria-expanded={mobileMenuOpen}
		>
			<span class="material-icons-round">{mobileMenuOpen ? 'close' : 'menu'}</span>
		</button>
	</div>
</header>

{#if mobileMenuOpen}
	<nav class="mobile-menu" aria-label="Mobile navigation">
		<a href="/#about" class="mobile-link" on:click={() => (mobileMenuOpen = false)}>About</a>
		<a href="/#work" class="mobile-link" on:click={() => (mobileMenuOpen = false)}>Work</a>
		<a href="/#contact" class="mobile-link" on:click={() => (mobileMenuOpen = false)}>Contact</a>
		<div class="mobile-meta">
			<a
				href="mailto:soemarnorafi@gmail.com"
				target="_blank"
				rel="noopener noreferrer"
				on:click={() => (mobileMenuOpen = false)}
			>
				<span class="material-icons-round contact">mail</span> soemarnorafi@gmail.com
			</a>
			<a
				href="https://github.com/RafiSoemarno"
				target="_blank"
				rel="noopener noreferrer"
				on:click={() => (mobileMenuOpen = false)}
			>
				<span class="fab fa-github contact" /> RafiSoemarno
			</a>
			<a
				href="https://www.linkedin.com/in/rafi-soemarno/"
				target="_blank"
				rel="noopener noreferrer"
				on:click={() => (mobileMenuOpen = false)}
			>
				<span class="fab fa-linkedin contact" /> Rafi Soemarno
			</a>
		</div>
	</nav>
{/if}

<main>
	<slot />
</main>

<div class="base-background" aria-hidden="true" />
<div class="gradient-background" aria-hidden="true" />
<Starfield />
<div id="cover" aria-hidden="true" />

<style lang="postcss">
	main {
		@apply relative flex flex-col;
		z-index: 10;
		max-width: 1600px;
		margin-inline: auto;
		width: 100%;
	}

	header {
		@apply fixed top-0 left-0 right-0 w-full;
		z-index: 50;
		background: linear-gradient(to bottom, rgba(24, 24, 27, 0.7) 0%, transparent 100%);
		-webkit-backdrop-filter: none;
		backdrop-filter: none;
		transition: background 0.2s ease, backdrop-filter 0.2s ease;
	}

	header.menu-open {
		background: rgba(24, 24, 27, 0.25);
		-webkit-backdrop-filter: blur(6px);
		backdrop-filter: blur(6px);
	}

	.header-inner {
		@apply flex;
		padding: var(--header-y) var(--header-r) var(--header-y) var(--header-x);
		max-width: 1600px;
		margin-inline: auto;
		width: 100%;
	}

	.title {
		@apply text-2xl text-zinc-100 font-bold whitespace-nowrap;
	}

	.link {
		@apply text-xl text-zinc-100 self-end;
	}

	/* Fluid so the gaps, not the labels, absorb narrow screens. */
	menu {
		@apply flex;
		margin-inline: clamp(1rem, 4vw, 4rem);
		gap: clamp(1rem, 4vw, 4rem);
	}

	.meta {
		@apply flex items-center text-zinc-100 self-end gap-6 ms-auto pr-10;
	}

	.meta a {
		@apply flex items-center gap-2 whitespace-nowrap transition-colors duration-200;
		&:hover {
			@apply text-blue-200;
		}
	}

	.meta-label {
		@apply whitespace-nowrap;
	}

	/* Below the point where the full labels fit, the meta links collapse to
	   their icons; the anchors keep their names through aria-label. */
	@media (max-width: 1119px) {
		.meta {
			@apply gap-5 pr-0;
		}

		.meta-label {
			@apply hidden;
		}
	}

	.contact {
		@apply align-middle;
	}

	.hamburger {
		@apply hidden items-center text-zinc-100 ms-auto text-3xl;
	}

	@media (max-width: 767px) {
		menu {
			@apply hidden;
		}

		.meta {
			@apply hidden;
		}

		.hamburger {
			@apply flex;
		}
	}
	.mobile-menu {
		@apply fixed left-0 right-0 flex flex-col text-zinc-100;
		top: 64px;
		z-index: 49;
		background: rgba(24, 24, 27, 0.25);
		-webkit-backdrop-filter: blur(6px);
		backdrop-filter: blur(6px);
		border-bottom: 1px solid rgba(255, 255, 255, 0.08);
	}

	.mobile-link {
		@apply text-2xl px-8 py-5 border-b border-zinc-800 transition-colors;
		&:hover {
			background: rgba(24, 24, 27, 0.4);
		}
	}

	.mobile-meta {
		@apply flex flex-col gap-5 px-8 py-6 text-zinc-400;
	}

	.mobile-meta a {
		@apply text-base hover:text-zinc-100 transition-colors flex items-center gap-2;
	}

	/* No page footer: the contact section closes the page with its signature. */

	.base-background {
		@apply fixed top-0 left-0 right-0 bg-zinc-900;
		/* Backdrop layers cover the large viewport so their box never resizes
		   while a mobile toolbar slides (fixed elements otherwise do). */
		height: 100vh;
		height: 100lvh;
		z-index: 0;
	}

	#cover {
		@apply fixed top-0 left-0 right-0 select-none pointer-events-none opacity-50;
		height: 100vh;
		height: 100lvh;
		background-image: radial-gradient(transparent, rgb(24, 24, 27) 90%);
		-webkit-backdrop-filter: blur(4px);
		backdrop-filter: blur(4px);
		z-index: 2;
	}

	/* lean: A/B scaffolding — ceiling: owner concludes the A/B. upgrade: remove the flag plumbing and hard-code the winning config */
	/* Drop the full-viewport blur pass; the radial-gradient vignette stays. */
	:global(html[data-perf-nocover]) #cover {
		-webkit-backdrop-filter: none;
		backdrop-filter: none;
	}

	/* lean: A/B scaffolding — ceiling: owner concludes the A/B. upgrade: remove the flag plumbing and hard-code the winning config */
	/* softstars arm: the look-preserving replacement for nocover. The blur is
	   gone, but the star canvas is rendered at reduced backing resolution
	   (see Starfield.svelte), so the stars themselves stay soft. The vignette
	   gradient is untouched, same as nocover. */
	:global(html[data-perf-softstars]) #cover {
		-webkit-backdrop-filter: none;
		backdrop-filter: none;
	}

	/* lean: A/B scaffolding — ceiling: owner concludes the A/B. upgrade: remove the flag plumbing and hard-code the winning config */
	/* staticgrad arm: the animated --deg gradient repaints the full viewport on
	   the main thread every frame, forever. With the animation off the angle
	   falls back to the @property initial value (120deg), which is the keyframes'
	   own 0% frame, so the still image matches the animation's start. */
	:global(html[data-perf-staticgrad]) .gradient-background {
		animation: none;
	}

	/* lean: A/B scaffolding — ceiling: owner concludes the A/B. upgrade: remove the flag plumbing and hard-code the winning config */
	/* rotgrad arm: the look-preserving replacement for staticgrad. A gradient
	   angle cannot be animated on the compositor (it is a paint property), so a
	   transform-driven rotation of an oversized layer approximates the same
	   slow drift: the angle visibly moves, but every frame is a composited
	   layer transform at zero paint cost. Static angle 170deg sits in the middle
	   of the original 120-220deg sweep; ±5deg is the drift a 9s pass used to
	   produce. The layer is 150% of the viewport, centred, which still covers
	   the viewport at both rotation extremes (check the corners), and
	   background-size 120% puts the gradient image back at the original's 180%
	   of the viewport, so the still frame matches the old gradient geometry.
	   Oversizing further only costs compositor memory. */
	:global(html[data-perf-rotgrad]) .gradient-background {
		top: 50%;
		left: 50%;
		right: auto;
		width: 150%;
		height: 150%;
		background: linear-gradient(170deg, #18181b 50%, #8ec5ff, #a3b3ff);
		background-size: 120% 120%;
		background-position: 50% 50%;
		transform: translate(-50%, -50%) rotate(-5deg);
		animation: gradient-rotate 9s linear 0s infinite alternate;
	}

	@keyframes gradient-rotate {
		0% {
			transform: translate(-50%, -50%) rotate(-5deg);
		}
		100% {
			transform: translate(-50%, -50%) rotate(5deg);
		}
	}

	@property --deg {
		syntax: '<angle>';
		inherits: false;
		initial-value: 120deg;
	}

	.gradient-background {
		@apply fixed top-0 left-0 right-0 opacity-20 pointer-events-none;
		height: 100vh;
		height: 100lvh;
		z-index: 3;
		background: linear-gradient(var(--deg), #18181b 50%, #8ec5ff, #a3b3ff);
		background-size: 180% 180%;
		background-position: 50% 50%;
		animation: gradient-animation 9s linear 0s infinite alternate;
	}

	@keyframes gradient-animation {
		0% {
			--deg: 120deg;
		}
		50% {
			--deg: 170deg;
		}
		100% {
			--deg: 220deg;
		}
	}

	/* Reduced motion: the drift is decorative and both gradient variants run a
	   perpetual animation. Stillness means the base variant holds its 120deg
	   start (the @property initial value) and rotgrad holds its transform's
	   0% frame (-5deg, still inside the old sweep). The rotgrad selector is
	   listed explicitly because its arm rule is more specific than .gradient-
	   background alone. */
	@media (prefers-reduced-motion: reduce) {
		.gradient-background,
		:global(html[data-perf-rotgrad]) .gradient-background {
			animation: none;
		}
	}
</style>
