<script lang="ts">
	import { refreshAll } from '$app/navigation';
	import { onDestroy, untrack } from 'svelte';
	import { act } from '#lib/data/index.ts';
	import type { Organize, Outcome, Thread } from '#lib/data/index.ts';
	import Button from '#lib/design/Button.svelte';
	import Choice from '#lib/design/Choice.svelte';
	import Choices from '#lib/design/Choices.svelte';
	import EntryInThread from '#lib/design/EntryInThread.svelte';
	import Facts from '#lib/design/Facts.svelte';
	import Notice from '#lib/design/Notice.svelte';
	import Question from '#lib/design/Question.svelte';
	import Value from '#lib/design/Value.svelte';
	import Values from '#lib/design/Values.svelte';
	import { newId } from '#lib/ids.ts';
	import {
		againFailed,
		left,
		maybeSent,
		replyChoices,
		replyGoesTo,
		sendText,
		sendingText,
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

	/** The reply that is not settled, as the data says. Everything about it comes from there. */
	const pending = $derived(thread.pending);
	/** Which send button was pressed and the data has not yet taken over, if any. */
	let local = $state<'send' | 'again' | null>(null);
	/** Whether anything is working: an organizing button, a press just made, or a reply on its way. */
	const working = $derived(pressed !== null || local !== null || pending?.state === 'sending');

	/** The words being typed, and who they go to, while no reply is settled. */
	let words = $state('');
	let to = $state<'one' | 'everyone'>('everyone');
	/** What is wrong with the words, once a press of Send found it. */
	let problem = $state<string | null>(null);
	/** Why a press was turned away by the data, when it left no reply behind. */
	let rejected = $state<string | null>(null);
	let message = $state<HTMLTextAreaElement>();

	/** Whether the words and the choice can no longer be changed. */
	const locked = $derived(working || pending?.state === 'unsure');
	/** The words and the choice as shown: those of a reply on its way or waiting, or those typed. */
	const shownWords = $derived(pending && pending.state !== 'not-sent' ? pending.words : words);
	const shownTo = $derived(pending && pending.state !== 'not-sent' ? pending.to : to);

	function sendAnother() {
		words = '';
		to = 'everyone';
	}

	/** Whether this view has been taken off the page. A press can settle after that. */
	let gone = false;
	onDestroy(() => {
		gone = true;
	});

	/** How many presses have ended not sent. A new notice is made each time. */
	let notSentCount = $state(0);

	// A reply that was sent clears the form once it settles; one that was not sent hands its
	// words back to be changed.
	let seen: 'sending' | 'not-sent' | 'unsure' | null = null;
	$effect(() => {
		const state = thread.pending?.state ?? null;
		if (seen === 'sending' && state === null) {
			sendAnother();
			said = sent();
		}
		if (state === 'not-sent' && seen !== 'not-sent' && thread.pending) {
			words = thread.pending.words;
			to = thread.pending.to;
		}
		seen = state;
	});

	/**
	 * Starts an action that sends, shows what the data says at once, and settles with it. The
	 * page loads the data again when it settles even if this view is gone by then, and a view
	 * that is gone does nothing else.
	 */
	async function sending(which: 'send' | 'again', start: () => Promise<Outcome>) {
		local = which;
		rejected = null;
		said = '';
		let result: Outcome;
		try {
			const started = start();
			await refreshAll();
			result = await started;
			await refreshAll();
		} finally {
			// Whatever happened, the press is over, so the buttons work again.
			if (!gone) local = null;
		}
		if (gone) return;
		if (result.kind === 'done') {
			sendAnother();
			said = sent();
		} else if (thread.pending === null && result.kind === 'failed') {
			rejected = result.why;
		} else if (thread.pending?.state === 'not-sent') {
			notSentCount++;
		}
	}

	function send(event: MouseEvent) {
		const offer = thread.reply;
		if (!offer || !accepts(working, event.detail)) return;
		problem = wordsProblem(words);
		if (problem !== null) {
			message?.focus();
			return;
		}
		void sending('send', () =>
			act({ id: newId(), kind: 'reply', entry: offer.entry, to, words })
		);
	}

	function sendAgain(event: MouseEvent) {
		if (!accepts(working, event.detail)) return;
		void sending('again', () => act({ id: newId(), kind: 'send-again', thread: thread.id }));
	}

	async function leaveIt(event: MouseEvent) {
		if (!accepts(working, event.detail)) return;
		rejected = null;
		said = '';
		const outcome = await act({ id: newId(), kind: 'leave', thread: thread.id });
		await refreshAll();
		if (gone) return;
		if (outcome.kind === 'failed') {
			rejected = outcome.why;
			return;
		}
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
			if (outcome.kind === 'done') await refreshAll();
			// A view that is gone by now does nothing more.
			if (gone) return;
			if (outcome.kind === 'failed') failure = outcome.why;
			else said = button.done;
		} finally {
			if (!gone) pressed = null;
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
			<Button {working} onpress={(event) => press(button, event)}>{buttonText(button, pressed)}</Button>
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

	{#if thread.reply}
		{@const offer = thread.reply}
		{@const choices = replyChoices(offer)}
		<h2>Reply</h2>
		<form onsubmit={(event) => event.preventDefault()}>
			{#if choices.length > 0}
				<Choices legend="Reply to">
					{#each choices as choice (choice.value)}
						<Choice name="to" value={choice.value} checked={shownTo === choice.value} {locked} onchoose={() => (to = choice.value)}>{choice.name}</Choice>
					{/each}
				</Choices>
			{:else}
				<p>{replyGoesTo(offer)}</p>
			{/if}
			<Question label="Message" error={problem}>
				{#snippet control(wiring)}
					<textarea {...wiring} name="message" value={shownWords} bind:this={message} readonly={locked} oninput={(event) => { words = event.currentTarget.value; problem = null; }}></textarea>
				{/snippet}
			</Question>
			{#if rejected !== null && pending === null}
				<Notice kind="problem" announce>
					<p><strong>Your reply was not sent.</strong> {rejected}</p>
				</Notice>
			{/if}
			{#if pending?.state === 'not-sent'}
				{#key notSentCount}
					<Notice kind="problem" announce>
						<p><strong>Your reply was not sent.</strong> {pending.why}</p>
						<div class="actions">
							<Button {working} onpress={leaveIt}>Leave it</Button>
						</div>
					</Notice>
				{/key}
			{/if}
			{#if pending?.state === 'unsure'}
				<Notice kind="decide" announce>
					<p><strong>Your reply may or may not have been sent.</strong> {maybeSent(pending.why ?? '', pending.names)}</p>
					{#if pending.again}
						{#key pending.tries}
							<p role="alert">{pending.again.kind === 'failed' ? againFailed(pending.again.why) : stillUnknown()}</p>
						{/key}
					{/if}
					<div class="actions">
						<Button outward {working} onpress={sendAgain}>{sendText('again', local)}</Button>
						<Button {working} onpress={leaveIt}>Leave it</Button>
					</div>
				</Notice>
			{:else}
				<div class="actions">
					<Button outward {working} onpress={send}>{pending?.state === 'sending' ? sendingText(pending.tries) : sendText('send', local)}</Button>
				</div>
			{/if}
			<p class="note">{sentThrough(offer)}</p>
		</form>
	{/if}
</main>
