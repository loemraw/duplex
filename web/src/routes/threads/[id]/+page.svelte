<script lang="ts">
	import { refreshAll } from '$app/navigation';
	import { untrack } from 'svelte';
	import { act } from '#lib/data/index.ts';
	import type { Organize } from '#lib/data/index.ts';
	import Facts from '#lib/Facts.svelte';
	import { newId } from '#lib/ids.ts';
	import {
		accepts,
		buttonText,
		entryFacts,
		laidOut,
		offered,
		openStates,
		threadFacts,
		understanding,
		unreadIn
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

	// Showing a thread marks its unread entries read, once for each showing of that thread.
	let markedRead: string | null = null;
	$effect(() => {
		const id = thread.id;
		const unread = unreadIn(thread);
		if (unread.length === 0 || markedRead === id) return;
		markedRead = id;
		void markRead(unread);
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
			<button type="button" aria-disabled={pressed !== null ? 'true' : undefined} onclick={(event) => press(button, event)}>{buttonText(button, pressed)}</button>
		{/each}
	</div>
	<p class="visually-hidden" role="status">{said}</p>
	{#if failure !== null}
		<div class="notice problem" role="alert">
			<p><strong>Nothing was changed.</strong> {failure}</p>
		</div>
	{/if}

	{#each laidOut(thread) as { entry, open, snippet } (entry.id)}
		{@const understood = understanding(entry)}
		<details class="entry" open={opened[entry.id] ?? open} ontoggle={(event) => (opened[entry.id] = event.currentTarget.open)}>
			<summary>
				<span class="who">{entry.who}</span>
				<span class="snippet">{snippet}</span>
				<time class="when" datetime={entry.arrived}>{dayAndTime(entry.arrived, thread.now)}</time>
			</summary>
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
					<dl class="values">
						{#each understood as item, j (j)}
							<div>
								{#if item.kind === 'flag'}
									<dt>{item.name}</dt>
									<dd>Yes <span class="note">Decided by {item.decidedBy}</span></dd>
								{:else}
									<dt>On card</dt>
									<dd><a href={item.href}>{item.text}</a> <span class="note">Decided by {item.decidedBy}</span></dd>
								{/if}
								<dd class="do"><a href="/entries/{entry.id}/understanding">Change</a></dd>
							</div>
						{/each}
					</dl>
				</details>
			{/if}
		</details>
	{/each}
</main>
