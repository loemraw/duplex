<script lang="ts">
	import type { Fact } from '#lib/rows.ts';

	let { facts }: { facts: Fact[] } = $props();
</script>

<ul class="meta">
	{#each facts as fact, i (i)}
		<li>
			{#if fact.kind === 'text'}{fact.text}{:else if fact.kind === 'flag'}<span class="flag">{fact.name}</span>{:else}<a href={fact.href}>{fact.text}</a>{/if}
		</li>
	{/each}
</ul>
