<script lang="ts">
	export let icon: string;
	export let name: string;
</script>

<li class="skill glass">
	<span class="{icon} skill-icon" aria-hidden="true" />
	<span class="skill-name">{name}</span>
</li>

<style lang="postcss">
	.skill {
		@apply flex items-center gap-3 px-4 py-3 list-none;
	}

	.skill-icon {
		@apply text-zinc-300 flex-shrink-0;
		font-size: 18px;
		width: 20px;
		text-align: center;
	}

	.skill-name {
		@apply text-zinc-200 font-medium;
	}
</style>
