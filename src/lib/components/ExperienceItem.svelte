<script lang="ts">
	import type { Experience } from '$lib/data/types';

	export let experience: Experience;
</script>

<li class="entry glass">
	<div class="icon-wrap">
		<span class="{experience.icon.class} select-none" aria-hidden="true"
			>{experience.icon.name}</span
		>
	</div>
	<div class="content">
		<div class="head">
			<span class="role">{experience.role}</span>
			<span class="date">{experience.date}</span>
		</div>
		<span class="company">
			{experience.company}{#if experience.location}{' · '}{experience.location}{/if}
		</span>
		<ul class="highlights">
			{#each experience.highlights as highlight}
				<li>{highlight}</li>
			{/each}
		</ul>
		{#if experience.stack?.length}
			<ul class="stack" aria-label="Technologies">
				{#each experience.stack as item}
					<li>{item}</li>
				{/each}
			</ul>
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

	.role {
		@apply text-zinc-100 font-semibold leading-snug;
	}

	.date {
		@apply text-sm text-zinc-500 whitespace-nowrap;
	}

	.company {
		@apply text-sm text-zinc-400;
	}

	.highlights {
		@apply flex flex-col gap-2 p-0 m-0 mt-2;
	}

	.highlights li {
		@apply text-sm text-zinc-400 leading-relaxed list-none relative pl-5;
	}

	.highlights li::before {
		content: '';
		@apply absolute left-1 top-2 w-1.5 h-1.5 rounded-full bg-zinc-500;
	}

	.stack {
		@apply flex flex-wrap gap-2 p-0 m-0 mt-3;
	}

	.stack li {
		@apply text-xs text-zinc-300 list-none rounded-full px-2.5 py-1;
		background: rgba(255, 255, 255, 0.08);
	}
</style>
