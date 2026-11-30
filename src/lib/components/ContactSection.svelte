<script lang="ts">
	/**
	 * ContactSection — the page's terminus.
	 *
	 * Contact, then the CV, then the channels. The CV is the only document the
	 * site hands over, so it gets card framing and the accent cast; the email
	 * tile is sized above the social tiles because starting a conversation is
	 * the likelier intent. A signature row closes the page, so no separate
	 * footer is needed.
	 */
	import GlassButton from '$lib/components/GlassButton.svelte';

	export let cvHref = '/cv.pdf';

	const email = {
		iconClass: 'material-icons-round',
		icon: 'mail',
		label: 'Email',
		value: 'soemarnorafi@gmail.com',
		href: 'mailto:soemarnorafi@gmail.com',
		external: false
	};

	const socials = [
		{
			iconClass: 'fab fa-github',
			icon: '',
			label: 'GitHub',
			value: 'RafiSoemarno',
			href: 'https://github.com/RafiSoemarno',
			external: true
		},
		{
			iconClass: 'fab fa-linkedin',
			icon: '',
			label: 'LinkedIn',
			value: 'Rafi Soemarno',
			href: 'https://www.linkedin.com/in/rafi-soemarno/',
			external: true
		}
	];

	const channels = [email, ...socials];
	const year = new Date().getFullYear();
</script>

<section id="contact" class="contact">
	<div class="inner">
		<header class="lead">
			<h2 class="section-heading">Contact</h2>
			<p class="pitch">Let's work together.</p>
			<p class="lead-sub">
				Open to internships, freelance work, and problems worth a long conversation.
			</p>
		</header>

		<article class="cv glass">
			<div class="cv-body">
				<span class="cv-eyebrow">
					<span class="material-icons-round" aria-hidden="true">description</span>
					Curriculum vitae
				</span>
				<h3 class="cv-title">Rafi Soemarno</h3>
				<p class="cv-sub">
					Business Information Systems at Binus International. Education, projects, and the stack I
					build with, on one page.
				</p>
			</div>
			<div class="cv-action">
				<GlassButton
					size="lg"
					tone="accent"
					href={cvHref}
					target="_blank"
					rel="noopener noreferrer"
				>
					<span class="material-icons-round" aria-hidden="true">download</span>
					Download CV
				</GlassButton>
				<span class="micro">PDF · 1 page</span>
			</div>
		</article>

		<ul class="channels">
			{#each channels as channel}
				<li>
					<a
						class="channel glass"
						class:primary={channel === email}
						href={channel.href}
						target={channel.external ? '_blank' : undefined}
						rel={channel.external ? 'noopener noreferrer' : undefined}
					>
						<span class="channel-icon">
							<span class={channel.iconClass} aria-hidden="true">{channel.icon}</span>
						</span>
						<span class="channel-text">
							<span class="micro">{channel.label}</span>
							<span class="channel-value">{channel.value}</span>
						</span>
						<span class="material-icons-round channel-arrow" aria-hidden="true">arrow_outward</span>
					</a>
				</li>
			{/each}
		</ul>

		<div class="signature">
			<span class="signature-name">Rafi Soemarno</span>
			<span>Bogor, Indonesia · GMT+7</span>
			<span>© {year}</span>
		</div>
	</div>
</section>

<style lang="postcss">
	.contact {
		@apply relative flex flex-col w-full;
		/* No top padding: #work already ends with the gap that follows a section,
		   so the contact block sits at the same rhythm as the About → Work seam. */
		padding: 0 var(--page-x) var(--section-y);
		/* The anchor now lands on the section's top edge, so it needs the header
		   height as a scroll offset or the eyebrow hides behind the fixed header. */
		scroll-margin-top: 6rem;
	}

	.inner {
		@apply flex flex-col w-full mx-auto;
		max-width: var(--content-w);
		gap: var(--gap-items);
	}

	.lead {
		@apply flex flex-col gap-3;
	}

	.section-heading {
		@apply text-xs font-semibold tracking-widest uppercase text-zinc-500;
	}

	.pitch {
		@apply font-bold text-zinc-100;
		font-size: var(--text-title);
		line-height: 1.1;
	}

	.lead-sub {
		@apply text-zinc-400 leading-relaxed;
		font-size: clamp(1rem, min(1.6vw, 2svh), 1.125rem);
		max-width: 34rem;
	}

	/* Informative micro text clears AA at 12px; zinc-500 is decorative only. */
	.micro {
		@apply text-xs uppercase tracking-widest text-zinc-400;
	}

	/* ── CV card ── */
	.cv {
		@apply flex flex-col gap-6 p-8 relative overflow-hidden;
		background: radial-gradient(120% 120% at 0% 0%, rgba(147, 197, 253, 0.16), transparent 62%),
			rgba(255, 255, 255, 0.07);
	}

	.cv-body {
		@apply flex flex-col gap-3;
	}

	.cv-eyebrow {
		@apply flex items-center gap-2 text-xs font-semibold tracking-widest uppercase;
		color: rgb(191 219 254 / 0.85);
	}

	.cv-eyebrow .material-icons-round {
		font-size: 18px;
	}

	.cv-title {
		@apply font-bold text-zinc-100;
		font-size: clamp(1.5rem, min(3.4vw, 4.2svh), 2rem);
		line-height: 1.15;
	}

	.cv-sub {
		@apply text-zinc-400 leading-relaxed;
		max-width: 32rem;
	}

	.cv-action {
		@apply flex flex-wrap items-center gap-4;
	}

	/* The button is the card's primary action but must stay quieter than a hero
	   CTA: cap the size token so it never outgrows the CV title. */
	.cv-action :global(.g-btn[data-size='lg']) {
		--fs: clamp(1.125rem, 2.6vw, 1.375rem);
		--pad-x: 1.5rem;
	}

	@media (min-width: 820px) {
		/* Title left, action right: the card's own balance, not a split grid. */
		.cv {
			@apply flex-row items-end justify-between gap-10;
		}

		.cv-action {
			@apply flex-shrink-0 flex-col items-end gap-2;
		}
	}

	/* ── Channels ── */
	.channels {
		display: grid;
		grid-template-columns: 1fr;
		gap: 0.75rem;
		list-style: none;
		padding: 0;
		margin: 0;
	}

	@media (min-width: 760px) {
		/* Starting a conversation outweighs browsing profiles, so the email tile
		   takes the wider column. */
		.channels {
			grid-template-columns: 1.4fr 1fr 1fr;
		}
	}

	.channel {
		@apply flex items-center gap-3 h-full p-4 no-underline transition-colors duration-200;
	}

	.channel:hover {
		background: rgba(147, 197, 253, 0.1);
		border-color: rgba(147, 197, 253, 0.35);
	}

	.channel:focus-visible {
		outline: 2px solid rgb(147 197 253 / 0.9);
		outline-offset: 3px;
	}

	.channel-icon {
		@apply flex-shrink-0 flex items-center justify-center w-10 h-10 rounded-xl;
		@apply bg-white bg-opacity-10 text-zinc-100;
		font-size: 20px;
	}

	.channel-text {
		@apply flex flex-col min-w-0;
	}

	.channel-value {
		@apply text-zinc-100 font-medium;
		font-size: 1rem;
		overflow-wrap: anywhere;
	}

	.primary .channel-value {
		@apply font-semibold;
		font-size: 1.0625rem;
	}

	.channel-arrow {
		@apply ml-auto text-lg text-zinc-500 transition-colors duration-200;
	}

	.channel:hover .channel-arrow,
	.channel:focus-visible .channel-arrow {
		@apply text-blue-200;
	}

	.primary .channel-arrow {
		@apply text-blue-200;
	}

	/* Desktop: icon over text, so the three read as one row of cards and the
	   email tile's extra width is visible. */
	@media (min-width: 760px) {
		.channel {
			@apply relative flex-col items-start gap-2;
		}

		.channel-arrow {
			@apply absolute top-4 right-4 ml-0;
		}

		.primary .channel-value {
			font-size: 1.25rem;
		}
	}

	/* ── Signature: the page's last line ── */
	.signature {
		@apply flex flex-wrap items-center justify-between gap-3 text-xs text-zinc-400;
		border-top: 1px solid rgba(255, 255, 255, 0.08);
		padding-top: 1rem;
		margin-top: calc(var(--gap-items) * 0.5);
	}

	.signature-name {
		@apply text-zinc-300;
	}
</style>
