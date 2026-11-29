<script lang="ts">
	import type { EntryRow } from '#lib/data/index.ts';
	import Facts from '#lib/Facts.svelte';
	import { facts, opens } from '#lib/rows.ts';
	import { shortDate, time } from '#lib/words.ts';

	let { rows, now }: { rows: EntryRow[]; now?: string | undefined } = $props();
</script>

<ul class="rows">
	{#each rows as row (row.id)}
		<li class={row.unread ? 'unread' : undefined}>
			<span class="who">{#if row.unread}<span class="visually-hidden">Unread.</span>{' '}{/if}{row.who}</span>
			<span class="what"><a href={opens(row)}>{row.title}</a> <span class="snippet">{row.snippet}</span></span>
			<time class="when" datetime={row.arrived}>{now === undefined ? time(row.arrived) : shortDate(row.arrived, now)}</time>
			<Facts facts={facts(row)} />
		</li>
	{/each}
</ul>
