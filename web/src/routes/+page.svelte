<script lang="ts">
	import { choices } from '#lib/choices.ts';
	import EntryRows from '#lib/EntryRows.svelte';
	import { waiting } from '#lib/reply.ts';
	import { groupByDay } from '#lib/rows.ts';
	import { waitingEntries } from '#lib/words.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const groups = $derived(groupByDay(data.view.rows, data.view.now));
	const chosenFlag = $derived(data.view.flags.find((f) => f.id === data.flag));
</script>

<svelte:head>
	<title>Entries · duplex</title>
</svelte:head>

<main>
	<h1>Entries</h1>

	{#each data.status.unreachableModels as model (model.name)}
		<div class="notice problem">
			<p><strong>The model {model.name} cannot be reached.</strong> {waitingEntries(model.waiting)} <a href="/status">Status</a></p>
		</div>
	{/each}

	{#each data.status.undecided as undecided (undecided.threadId)}
		{@const said = waiting(undecided.state)}
		<div class="notice decide">
			<p><strong>{said.lead}</strong> {said.before}<a href="/threads/{undecided.threadId}">{undecided.title}</a>{said.after}</p>
		</div>
	{/each}

	<nav aria-label="Show">
		{#each choices(data.view.flags, data.flag, data.archived) as choice (choice.href)}
			<a href={choice.href} aria-current={choice.current ? 'true' : undefined}>{choice.name}</a>
		{/each}
	</nav>

	{#each groups as group (group.day)}
		<h2 class="group">{group.day}</h2>
		<EntryRows rows={group.rows} />
	{/each}

	{#if data.view.rows.length === 0}
		<p class="empty">
			{#if data.archived}No entries are archived.{:else if chosenFlag}No entries have the flag <span class="flag">{chosenFlag.name}</span>.{:else}No entries yet.{/if}
		</p>
	{/if}
</main>
