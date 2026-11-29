<script lang="ts">
	import { refreshAll } from '$app/navigation';
	import { onDestroy } from 'svelte';
	import { act } from '#lib/data/index.ts';
	import type { Card } from '#lib/data/index.ts';
	import { cardFacts, patchSays, provenance, settles, sharedSays } from '#lib/card.ts';
	import type { Settle } from '#lib/card.ts';
	import EntryRows from '#lib/EntryRows.svelte';
	import Facts from '#lib/Facts.svelte';
	import { newId } from '#lib/ids.ts';
	import { accepts } from '#lib/thread.ts';

	// Everything this view remembers belongs to the one card it shows. The page makes a new
	// view for another card, so nothing carries over.
	let { card }: { card: Card } = $props();

	/** The button that was pressed and has not finished, if any. */
	let pressed = $state<Settle['kind'] | null>(null);
	/** Why the last press changed nothing, if it did not. */
	let failure = $state<string | null>(null);
	/** What is said once an action is done. */
	let said = $state('');

	const working = $derived(pressed !== null);

	/** Whether this view has been taken off the page. A press can settle after that. */
	let gone = false;
	onDestroy(() => {
		gone = true;
	});

	async function press(way: Settle, event: MouseEvent) {
		const patch = card.patch;
		if (!patch || !accepts(working, event.detail)) return;
		pressed = way.kind;
		failure = null;
		said = '';
		try {
			const outcome = await act({
				id: newId(),
				kind: way.kind,
				card: card.id,
				patch: patch.id
			});
			await refreshAll();
			if (gone) return;
			if (outcome.kind === 'done') said = way.done;
			else failure = outcome.why;
		} finally {
			if (!gone) pressed = null;
		}
	}
</script>

<main>
	<p><a href="/cards">Back to cards</a></p>

	<h1>{card.title}</h1>
	<Facts facts={cardFacts(card)} />

	{#if card.patch}
		{@const says = patchSays(card.patch)}
		<div class="notice decide">
			<p><strong>{says.lead}</strong> {says.rest}</p>
			<div class="scroll">
				<table>
					<thead>
						<tr><th>Attribute</th><th>Now</th><th>Would be</th></tr>
					</thead>
					<tbody>
						{#each card.patch.changes as change (change.attribute)}
							<tr>
								<th>{change.name}</th>
								<td>{#if change.now === null}<span class="gap">Not found</span>{:else}<del>{change.now}</del>{/if}</td>
								<td><ins>{change.wouldBe}</ins></td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
			<div class="actions">
				{#each settles() as way (way.kind)}
					<button type="button" aria-disabled={working ? 'true' : undefined} onclick={(event) => press(way, event)}>{way.kind === pressed ? way.doing : way.name}</button>
				{/each}
			</div>
		</div>
	{/if}
	<p class="visually-hidden" role="status">{said}</p>
	{#if failure !== null}
		<div class="notice problem" role="alert">
			<p><strong>Nothing was changed.</strong> {failure}</p>
		</div>
	{/if}

	<h2>Attributes</h2>
	<dl class="values">
		{#each card.attributes as attribute (attribute.id)}
			<div>
				<dt>{attribute.name}</dt>
				<dd>{#if attribute.value === null}<span class="gap">Not found</span>{:else}{attribute.value}{/if} <span class="note">{#each provenance(attribute, card.now) as part, i (i)}{#if 'href' in part}<a href={part.href}>{part.text}</a>{:else}{part.text}{/if}{/each}</span></dd>
				<dd class="do"><a href="/cards/{card.id}/attributes/{attribute.id}">Change</a></dd>
			</div>
		{/each}
	</dl>

	<h2>Entries</h2>
	<EntryRows rows={card.entries} now={card.now} />

	{#if card.shared.length > 0}
		<h2>Cards that share an entry</h2>
		<ul>
			{#each card.shared as other (other.id)}
				<li><a href="/cards/{other.id}">{other.type}: {other.title}</a>{sharedSays(other)}</li>
			{/each}
		</ul>
	{/if}
</main>
