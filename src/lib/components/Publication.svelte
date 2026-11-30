<script lang="ts">
	import type { Publication } from '$lib/data/types';

	export let publication: Publication;
</script>

<li class="entry glass">
	<div class="icon-wrap">
		<span class="material-icons-round select-none" aria-hidden="true">
			{publication.type === 'Thesis' ? 'school' : 'article'}
		</span>
	</div>
	<div class="content">
		<div class="head">
			<span class="title">{publication.title}</span>
			{#if publication.year}
				<span class="year">{publication.year}</span>
			{/if}
		</div>
		<span class="meta">
			{publication.type}{#if publication.venue}{' · '}{publication.venue}{/if}
		</span>
		<p class="description">{publication.description}</p>
		{#if publication.link}
			<a class="link" href={publication.link} target="_blank" rel="noopener noreferrer">
				Read paper
			</a>
		{/if}
	</div>
</li>

<style lang="postcss">
	.entry {
		@apply flex items-start gap-4 relative list-none p-5;
	}

	.icon-wrap {
		@apply flex-shrink-0 w-10 h-10 rounded-xl bg-white bg-opacity-10 flex items-center justify-center text-zinc-100;
		font-size: 20px;
	}

	.content {
		@apply flex flex-col gap-1 min-w-0;
	}

	.head {
		@apply flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1;
	}

	.title {
		@apply text-zinc-100 font-semibold leading-snug;
	}

	.year {
		@apply text-sm text-zinc-500 whitespace-nowrap;
	}

	.meta {
		@apply text-xs font-semibold tracking-widest uppercase text-zinc-500;
	}

	.description {
		@apply text-sm text-zinc-400 leading-relaxed mt-1;
	}

	.link {
		@apply text-sm text-blue-200 transition-colors mt-1;
		&:hover {
			@apply text-blue-100;
		}
	}
</style>
