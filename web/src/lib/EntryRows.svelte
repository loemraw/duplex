<script lang="ts">
	import type { EntryRow } from '#lib/data/index.ts';
	import { count, time } from '#lib/words.ts';

	let { rows }: { rows: EntryRow[] } = $props();
</script>

<ul class="rows">
	{#each rows as row (row.id)}
		<li class={row.unread ? 'unread' : undefined}>
			<span class="who">{#if row.unread}<span class="visually-hidden">Unread.</span> {/if}{row.who}</span>
			<span class="what"><a href={row.threadId ? `/threads/${row.threadId}` : `/entries/${row.id}`}>{row.title}</a> <span class="snippet">{row.snippet}</span></span>
			<time class="when" datetime={row.arrived}>{time(row.arrived)}</time>
			<ul class="meta">
				<li>{row.entryType}</li>
				{#if row.inThread > 1}
					<li>{row.inThread} in thread</li>
				{/if}
				{#if row.attachments > 0}
					<li>{count(row.attachments, 'attachment', 'attachments')}</li>
				{/if}
				{#each row.flags as flag (flag.id)}
					<li><span class="flag">{flag.name}</span></li>
				{/each}
				{#if row.starred}
					<li>Starred</li>
				{/if}
				{#each row.cards as card (card.id)}
					<li><a href="/cards/{card.id}">{card.type}: {card.title}</a></li>
				{/each}
			</ul>
		</li>
	{/each}
</ul>
