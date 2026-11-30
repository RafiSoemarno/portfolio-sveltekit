<script lang="ts">
	import type { CardIcon } from '$lib/data/types';

	export let icon: CardIcon;
	export let title: string;
	export let date: string | undefined = undefined;
	export let subtitle: string | undefined = undefined;
	export let description: string | undefined = undefined;
	export let tags: string[] | undefined = undefined;
	export let link: string | undefined = undefined;
	export let linkLabel = 'Read more';
</script>

<li class="entry glass">
	<div class="icon-wrap">
		<span class="{icon.class} select-none" aria-hidden="true">{icon.name}</span>
	</div>
	<div class="content">
		<div class="head">
			<span class="title">{title}</span>
			{#if date}
				<span class="date">{date}</span>
			{/if}
		</div>
		{#if subtitle}
			<span class="subtitle">{subtitle}</span>
		{/if}
		{#if description}
			<p class="description">{description}</p>
		{/if}
		{#if tags?.length}
			<ul class="tags" aria-label="Tags">
				{#each tags as tag}
					<li>{tag}</li>
				{/each}
			</ul>
		{/if}
		{#if link}
			<a class="link" href={link} target="_blank" rel="noopener noreferrer">{linkLabel}</a>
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
		flex: 1 1 auto;
	}

	.head {
		@apply flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1;
	}

	.title {
		@apply text-zinc-100 font-semibold leading-snug;
	}

	.date {
		@apply text-sm text-zinc-500 whitespace-nowrap;
	}

	.subtitle {
		@apply text-sm text-zinc-400;
	}

	.description {
		@apply text-sm text-zinc-400 leading-relaxed mt-1;
	}

	.tags {
		@apply flex flex-wrap gap-2 p-0 m-0 mt-3;
	}

	.tags li {
		@apply text-xs text-zinc-300 list-none rounded-full px-2.5 py-1;
		background: rgba(255, 255, 255, 0.08);
	}

	.link {
		@apply text-sm text-blue-200 transition-colors mt-1;
		&:hover {
			@apply text-blue-100;
		}
	}
</style>
