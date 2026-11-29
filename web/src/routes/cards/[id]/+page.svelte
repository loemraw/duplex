<script lang="ts">
	import CardView from '#lib/CardView.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head>
	<title>{data.card.type}: {data.card.title} · duplex</title>
</svelte:head>

<!-- A different card gets a new view, so that nothing the reader did on one reaches another. -->
{#key data.card.id}
	<CardView card={data.card} />
{/key}
