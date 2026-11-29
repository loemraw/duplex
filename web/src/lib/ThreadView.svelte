<script lang="ts">
	import { refreshAll } from '$app/navigation';
	import { untrack } from 'svelte';
	import { act } from '#lib/data/index.ts';
	import type { Organize, Thread } from '#lib/data/index.ts';
	import Facts from '#lib/Facts.svelte';
	import { newId } from '#lib/ids.ts';
	import {
		againFailed,
		left,
		maybeSent,
		replyChoices,
		replyGoesTo,
		sendText,
		sent,
		sentThrough,
		stillUnknown,
		wordsProblem
	} from '#lib/reply.ts';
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

	// Everything this view remembers belongs to the one thread it shows. The page makes a new
	// view for another thread, so nothing carries over.
	let { thread }: { thread: Thread } = $props();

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
	/** What sending again came to, while the reply is still waiting to be decided. */
	let again = $state<{ text: string; n: number } | null>(null);
	let againCount = 0;
	let message = $state<HTMLTextAreaElement>();

	/** Whether the words and the choice can no longer be changed. */
	const locked = $derived(working || thread.unsure !== null);
	/** The words and the choice as shown: those of the reply that waits, or those being written. */
	const shownWords = $derived(thread.unsure?.words ?? words);
	const shownTo = $derived(thread.unsure?.to ?? to);

	function sendAnother() {
		words = '';
		to = 'everyone';
	}

	async function send(event: MouseEvent) {
		const offer = thread.reply;
		if (!offer || !accepts(working, event.detail)) return;
		notSent = null;
		problem = wordsProblem(words);
		if (problem !== null) {
			message?.focus();
			return;
		}
		sending = 'send';
		said = '';
		try {
			const outcome = await act({ id: newId(), kind: 'reply', entry: offer.entry, to, words });
			if (outcome.kind === 'failed') {
				notSent = outcome.why;
			} else {
				await refreshAll();
				if (outcome.kind === 'done') {
					sendAnother();
					said = sent();
				}
			}
		} finally {
			sending = null;
		}
	}

	async function sendAgain(event: MouseEvent) {
		if (!accepts(working, event.detail)) return;
		notSent = null;
		again = null;
		sending = 'again';
		said = '';
		try {
			const outcome = await act({ id: newId(), kind: 'send-again', thread: thread.id });
			if (outcome.kind === 'done') {
				await refreshAll();
				sendAnother();
				said = sent();
			} else if (outcome.kind === 'failed') {
				again = { text: againFailed(outcome.why), n: ++againCount };
			} else {
				await refreshAll();
				again = { text: stillUnknown(), n: ++againCount };
			}
		} finally {
			sending = null;
		}
	}

	async function leaveIt(event: MouseEvent) {
		if (!accepts(working, event.detail)) return;
		notSent = null;
		again = null;
		said = '';
		const outcome = await act({ id: newId(), kind: 'leave', thread: thread.id });
		if (outcome.kind === 'failed') {
			notSent = outcome.why;
			return;
		}
		await refreshAll();
		sendAnother();
		said = left();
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

	/** Which entries are open. Entries already known keep the state they have. */
	let opened = $state<Record<string, boolean>>({});
	$effect.pre(() => {
		opened = openStates(thread, untrack(() => opened));
	});

	// Showing a thread marks the entries unread when it came onto the page as read.
	$effect(() => {
		const entries = unreadIn(untrack(() => thread));
		if (entries.length > 0) void markRead(entries);
	});

	async function markRead(entries: string[]) {
		const outcome = await act({ id: newId(), kind: 'mark-read', entries });
		if (outcome.kind === 'done') await refreshAll();
	}
</script>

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
						<label><input type="radio" name="to" value={choice.value} checked={shownTo === choice.value} aria-disabled={locked ? 'true' : undefined} onclick={(event) => { if (locked) event.preventDefault(); }} onchange={() => (to = choice.value)}> {choice.name}</label>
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
				<textarea id="message" name="message" value={shownWords} bind:this={message} readonly={locked} aria-invalid={problem !== null ? 'true' : undefined} aria-describedby={problem !== null ? 'message-problem' : undefined} oninput={(event) => { words = event.currentTarget.value; problem = null; }}></textarea>
			</div>
			{#if notSent !== null}
				<div class="notice problem" role="alert">
					<p><strong>Your reply was not sent.</strong> {notSent}</p>
				</div>
			{/if}
			{#if thread.unsure}
				<div class="notice decide" role="alert">
					<p><strong>Your reply may or may not have been sent.</strong> {maybeSent(thread.unsure.why, thread.unsure.names)}</p>
					{#if again}
						{#key again.n}
							<p role="alert">{again.text}</p>
						{/key}
					{/if}
					<div class="actions">
						<button type="button" class="outward" aria-disabled={working ? 'true' : undefined} onclick={sendAgain}>{sendText('again', sending)}</button>
						<button type="button" aria-disabled={working ? 'true' : undefined} onclick={leaveIt}>Leave it</button>
					</div>
				</div>
			{:else}
				<div class="actions">
					<button type="button" class="outward" aria-disabled={working ? 'true' : undefined} onclick={send}>{sendText('send', sending)}</button>
				</div>
			{/if}
			<p class="note">{sentThrough(offer)}</p>
		</form>
	{/if}
</main>
