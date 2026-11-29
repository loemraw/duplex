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
		toMarkRead,
		understanding
	} from '#lib/thread.ts';
	import type { Offered } from '#lib/thread.ts';
	import { maybeSent, recipients, replyChoices, replyGoesTo, sendText, wordsProblem } from '#lib/reply.ts';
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

	/** Which send button was pressed and has not finished, if any. */
	let sending = $state<'send' | 'again' | null>(null);
	/** Whether anything is working: an organizing button or a send. */
	const working = $derived(pressed !== null || sending !== null);

	let words = $state('');
	let to = $state<'one' | 'everyone'>('everyone');
	/** What is wrong with the words, once a press of Send found it. */
	let problem = $state<string | null>(null);
	/** Why the reply was not sent, if it was not. */
	let notSent = $state<string | null>(null);
	/** Why it is not known whether the reply was sent, while it is not known. */
	let unknown = $state<string | null>(null);
	let message = $state<HTMLTextAreaElement>();
	/** Whether the words and the choice can no longer be changed. */
	const locked = $derived(working || unknown !== null);

	async function send(which: 'send' | 'again', event: MouseEvent) {
		const offer = thread.reply;
		if (!offer || !accepts(working, event.detail)) return;
		notSent = null;
		problem = wordsProblem(words);
		if (problem !== null) {
			message?.focus();
			return;
		}
		sending = which;
		said = '';
		try {
			const outcome = await act({ id: newId(), kind: 'reply', entry: offer.entry, to, words });
			unknown = null;
			if (outcome.kind === 'done') {
				await refreshAll();
				words = '';
				to = 'everyone';
				said = 'Sent.';
			} else if (outcome.kind === 'failed') {
				notSent = outcome.why;
			} else {
				unknown = outcome.why;
			}
		} finally {
			sending = null;
		}
	}

	function leaveIt(event: MouseEvent) {
		if (!accepts(working, event.detail)) return;
		words = '';
		to = 'everyone';
		unknown = null;
		said = 'Left as it is.';
	}

	async function press(button: Offered, event: MouseEvent) {
		if (!accepts(working, event.detail)) return;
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
			<button type="button" aria-disabled={working ? 'true' : undefined} onclick={(event) => press(button, event)}>{buttonText(button, pressed)}</button>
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

	{#if thread.reply}
		{@const offer = thread.reply}
		{@const choices = replyChoices(offer)}
		<h2>Reply</h2>
		<form onsubmit={(event) => event.preventDefault()}>
			{#if choices.length > 0}
				<fieldset class="field">
					<legend>Reply to</legend>
					{#each choices as choice (choice.value)}
						<label><input type="radio" name="to" value={choice.value} checked={to === choice.value} aria-disabled={locked ? 'true' : undefined} onclick={(event) => { if (locked) event.preventDefault(); }} onchange={() => (to = choice.value)}> {choice.name}</label>
					{/each}
				</fieldset>
			{:else}
				<p>{replyGoesTo(offer)}</p>
			{/if}
			<div class="field">
				<label for="message">Message</label>
				{#if problem !== null}
					<p class="error" id="message-problem">{problem}</p>
				{/if}
				<textarea id="message" name="message" bind:value={words} bind:this={message} readonly={locked} aria-invalid={problem !== null ? 'true' : undefined} aria-describedby={problem !== null ? 'message-problem' : undefined} oninput={() => (problem = null)}></textarea>
			</div>
			{#if notSent !== null}
				<div class="notice problem" role="alert">
					<p><strong>Your reply was not sent.</strong> {notSent}</p>
				</div>
			{/if}
			{#if unknown !== null}
				<div class="notice decide" role="alert">
					<p><strong>Your reply may or may not have been sent.</strong> {maybeSent(unknown, recipients(offer, to))}</p>
					<div class="actions">
						<button type="button" class="outward" aria-disabled={working ? 'true' : undefined} onclick={(event) => send('again', event)}>{sendText('again', sending)}</button>
						<button type="button" aria-disabled={working ? 'true' : undefined} onclick={leaveIt}>Leave it</button>
					</div>
				</div>
			{:else}
				<div class="actions">
					<button type="button" class="outward" aria-disabled={working ? 'true' : undefined} onclick={(event) => send('send', event)}>{sendText('send', sending)}</button>
				</div>
			{/if}
			<p class="note">Sent through {offer.through} from {offer.from}.</p>
		</form>
	{/if}
</main>
