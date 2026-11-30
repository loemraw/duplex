<script lang="ts" module>
	/** One short fact in the line under a title or a row. A flag is written in square brackets. */
	export type Fact =
		| { kind: 'text'; text: string }
		| { kind: 'flag'; name: string }
		| { kind: 'link'; text: string; href: string };
</script>

<script lang="ts">
	// The line under a title, and under a row: short facts about the thing above, separated by dots.
	let { facts }: { facts: Fact[] } = $props();
</script>

<ul class="meta">
	{#each facts as fact}
		<li>
			{#if fact.kind === 'text'}{fact.text}{:else if fact.kind === 'flag'}<span class="flag">{fact.name}</span>{:else}<a href={fact.href}>{fact.text}</a>{/if}
		</li>
	{/each}
</ul>
