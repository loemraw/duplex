<script lang="ts">
	import EntryInThread from '#lib/design/EntryInThread.svelte';
	import Facts from '#lib/design/Facts.svelte';
	import Value from '#lib/design/Value.svelte';
	import Values from '#lib/design/Values.svelte';
	import { entryFacts, laidOut, threadFacts, understanding } from '#lib/thread.ts';
	import { count, dayAndTime, list } from '#lib/words.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const thread = $derived(data.thread);
</script>

<svelte:head>
	<title>{thread.title} · duplex</title>
</svelte:head>

<main>
	<p><a href="/">Back to entries</a></p>

	<h1>{thread.title}</h1>
	<Facts facts={threadFacts(thread)} />

	{#each laidOut(thread) as { entry, open, snippet } (entry.id)}
		{@const understood = understanding(entry)}
		<EntryInThread
			who={entry.who}
			{snippet}
			when={{ datetime: entry.arrived, text: dayAndTime(entry.arrived, thread.now) }}
			{open}
		>
			<p class="note">To {list(entry.to)}</p>
			{#if understood.length > 0}
				<Facts facts={entryFacts(entry)} />
			{/if}
			{#each entry.body as paragraph}
				<p>{paragraph}</p>
			{/each}
			{#if entry.quoted.length > 0}
				<details>
					<summary>Quoted text</summary>
					<blockquote>
						{#each entry.quoted as paragraph}
							<p>{paragraph}</p>
						{/each}
					</blockquote>
				</details>
			{/if}
			{#if entry.attachments.length > 0}
				<p class="note">{count(entry.attachments.length, 'attachment', 'attachments')}</p>
				<ul>
					{#each entry.attachments as attachment (attachment.id)}
						<li><a href="/attachments/{attachment.id}">{attachment.name}</a> ({attachment.kind}, {attachment.size})</li>
					{/each}
				</ul>
			{/if}
			{#if understood.length > 0}
				<details>
					<summary>Understanding</summary>
					<Values>
						{#each understood as item, j (j)}
							<Value name={item.kind === 'flag' ? item.name : 'On card'} change="/entries/{entry.id}/understanding">
								{#if item.kind === 'flag'}Yes{:else}<a href={item.href}>{item.text}</a>{/if}
								{#snippet note()}Decided by {item.decidedBy}{/snippet}
							</Value>
						{/each}
					</Values>
				</details>
			{/if}
		</EntryInThread>
	{/each}
</main>
