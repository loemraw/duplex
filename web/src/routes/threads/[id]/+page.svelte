<script lang="ts">
	import { refreshAll } from '$app/navigation';
	import { untrack } from 'svelte';
	import { act } from '#lib/data/index.ts';
	import type { Organize } from '#lib/data/index.ts';
	import Button from '#lib/design/Button.svelte';
	import EntryInThread from '#lib/design/EntryInThread.svelte';
	import Facts from '#lib/design/Facts.svelte';
	import Notice from '#lib/design/Notice.svelte';
	import Value from '#lib/design/Value.svelte';
	import Values from '#lib/design/Values.svelte';
	import { newId } from '#lib/ids.ts';
	import {
		accepts,
		buttonText,
		entryFacts,
		laidOut,
		offered,
		openStates,
		threadFacts,
		toMarkRead,
		understanding
	} from '#lib/thread.ts';
	import type { Offered } from '#lib/thread.ts';
	import { count, dayAndTime, list } from '#lib/words.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const thread = $derived(data.thread);

	/** The button that was pressed and has not finished, if any. */
	let pressed = $state<Organize | null>(null);
	/** Why the last press changed nothing, if it did not. */
	let failure = $state<string | null>(null);

	/** What is said once an action is done. */
	let said = $state('');

	async function press(button: Offered, event: MouseEvent) {
		if (!accepts(pressed !== null, event.detail)) return;
		pressed = button.kind;
		failure = null;
		said = '';
		try {
			const outcome = await act({ id: newId(), kind: button.kind, entries: button.entries });
			if (outcome.kind === 'failed') {
				failure = outcome.why;
			} else {
				await refreshAll();
				said = button.done;
			}
		} finally {
			pressed = null;
		}
	}

	/** Which entries are open, for the thread shown. A different thread starts afresh. */
	let opened = $state<Record<string, boolean>>({});
	let openedFor = '';
	$effect.pre(() => {
		const shown = thread;
		const earlier = openedFor === shown.id ? untrack(() => opened) : {};
		opened = openStates(shown, earlier);
		openedFor = shown.id;
	});

	// Showing a thread marks its unread entries read, once for each time it comes onto the page.
	let shown: string | null = null;
	$effect(() => {
		const entries = toMarkRead(thread, shown);
		shown = thread.id;
		if (entries.length > 0) void markRead(entries);
	});

	async function markRead(entries: string[]) {
		const outcome = await act({ id: newId(), kind: 'mark-read', entries });
		if (outcome.kind === 'done') await refreshAll();
	}
</script>

<svelte:head>
	<title>{thread.title} · duplex</title>
</svelte:head>

<main>
	<p><a href="/">Back to entries</a></p>

	<h1>{thread.title}</h1>
	<Facts facts={threadFacts(thread)} />

	<div class="actions">
		{#each offered(thread) as button (button.place)}
			<Button working={pressed !== null} onpress={(event) => press(button, event)}>{buttonText(button, pressed)}</Button>
		{/each}
	</div>
	<p class="visually-hidden" role="status">{said}</p>
	{#if failure !== null}
		<Notice kind="problem" announce>
			<p><strong>Nothing was changed.</strong> {failure}</p>
		</Notice>
	{/if}

	{#each laidOut(thread) as { entry, open, snippet } (entry.id)}
		{@const understood = understanding(entry)}
		<EntryInThread
			who={entry.who}
			{snippet}
			when={{ datetime: entry.arrived, text: dayAndTime(entry.arrived, thread.now) }}
			bind:open={() => opened[entry.id] ?? open, (value) => (opened[entry.id] = value)}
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
