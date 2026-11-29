<script lang="ts">
	import EntryRows from '#lib/EntryRows.svelte';
	import { groupByDay } from '#lib/rows.ts';
	import { count } from '#lib/words.ts';
	import type { Flag } from '#lib/data/index.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const groups = $derived(groupByDay(data.view.rows, data.view.now));
	const chosenFlag = $derived(data.view.flags.find((f) => f.id === data.flag));

	/** A flag as a choice: its name, and how many entries wait on the user under it. */
	const choice = (flag: Flag) =>
		flag.name.charAt(0).toUpperCase() +
		flag.name.slice(1) +
		(flag.waiting ? ` (${flag.waiting})` : '');
</script>

<svelte:head>
	<title>Entries · duplex</title>
</svelte:head>

<main>
	<h1>Entries</h1>

	{#each data.status.unreachableModels as model (model.name)}
		<div class="notice problem">
			<p><strong>The model {model.name} cannot be reached.</strong> {count(model.waiting, 'entry', 'entries')} {model.waiting === 1 ? 'is' : 'are'} waiting to be understood, and will be when it returns. <a href="/status">Status</a></p>
		</div>
	{/each}

	<nav aria-label="Show">
		<a href="/" aria-current={!data.archived && !chosenFlag ? 'true' : undefined}>All</a>
		{#each data.view.flags as flag (flag.id)}
			<a href="/?flag={flag.id}" aria-current={flag.id === data.flag ? 'true' : undefined}>{choice(flag)}</a>
		{/each}
		<a href="/?show=archived" aria-current={data.archived ? 'true' : undefined}>Archived</a>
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
