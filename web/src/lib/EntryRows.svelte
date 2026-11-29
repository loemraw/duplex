<script lang="ts">
	import type { EntryRow } from '#lib/data/index.ts';
	import { facts, opens } from '#lib/rows.ts';
	import { time } from '#lib/words.ts';

	let { rows }: { rows: EntryRow[] } = $props();
</script>

<ul class="rows">
	{#each rows as row (row.id)}
		<li class={row.unread ? 'unread' : undefined}>
			<span class="who">{#if row.unread}<span class="visually-hidden">Unread.</span>{' '}{/if}{row.who}</span>
			<span class="what"><a href={opens(row)}>{row.title}</a> <span class="snippet">{row.snippet}</span></span>
			<time class="when" datetime={row.arrived}>{time(row.arrived)}</time>
			<ul class="meta">
				{#each facts(row) as fact, i (i)}
					<li>
						{#if fact.kind === 'text'}{fact.text}{:else if fact.kind === 'flag'}<span class="flag">{fact.name}</span>{:else}<a href={fact.href}>{fact.text}</a>{/if}
					</li>
				{/each}
			</ul>
		</li>
	{/each}
</ul>
