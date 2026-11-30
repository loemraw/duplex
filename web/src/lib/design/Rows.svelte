<script lang="ts" module>
	import type { Fact } from '#lib/design/Facts.svelte';

	/** One row in a list of entries or cards. */
	export interface Row {
		id: string;
		/** Who it is from. */
		who: string;
		title: string;
		/** Where the title, and so the whole row, leads. */
		href: string;
		snippet: string;
		/** When it arrived: the moment, and the words shown for it. */
		when: { datetime: string; text: string };
		unread: boolean;
		facts: Fact[];
	}
</script>

<script lang="ts">
	import Facts from '#lib/design/Facts.svelte';

	// A list of entries or cards. What is unread is bold. The whole row opens what its title
	// links to.
	let { rows }: { rows: Row[] } = $props();
</script>

<ul class="rows">
	{#each rows as row (row.id)}
		<li class={row.unread ? 'unread' : undefined}>
			<span class="who">{#if row.unread}<span class="visually-hidden">Unread.</span>{' '}{/if}{row.who}</span>
			<span class="what"><a href={row.href}>{row.title}</a> <span class="snippet">{row.snippet}</span></span>
			<time class="when" datetime={row.when.datetime}>{row.when.text}</time>
			<Facts facts={row.facts} />
		</li>
	{/each}
</ul>
