<script lang="ts">
	import { choices } from '#lib/choices.ts';
	import Links from '#lib/design/Links.svelte';
	import Notice from '#lib/design/Notice.svelte';
	import Rows from '#lib/design/Rows.svelte';
	import { waiting } from '#lib/reply.ts';
	import { asRows, groupByDay } from '#lib/rows.ts';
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
		<Notice kind="problem">
			<p><strong>The model {model.name} cannot be reached.</strong> {waitingEntries(model.waiting)} <a href="/status">Status</a></p>
		</Notice>
	{/each}

	{#each data.status.undecided as undecided (undecided.threadId)}
		{@const said = waiting(undecided.state)}
		<Notice kind="decide">
			<p><strong>{said.lead}</strong> {said.before}<a href="/threads/{undecided.threadId}">{undecided.title}</a>{said.after}</p>
		</Notice>
	{/each}

	<Links label="Show" links={choices(data.view.flags, data.flag, data.archived)} />

	{#each groups as group (group.day)}
		<h2 class="group">{group.day}</h2>
		<Rows rows={asRows(group.rows)} />
	{/each}

	{#if data.view.rows.length === 0}
		<p class="empty">
			{#if data.archived}No entries are archived.{:else if chosenFlag}No entries have the flag <span class="flag">{chosenFlag.name}</span>.{:else}No entries yet.{/if}
		</p>
	{/if}
</main>
