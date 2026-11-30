<script lang="ts">
	import ThreadView from '#lib/ThreadView.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head>
	<title>{data.thread.title} · duplex</title>
</svelte:head>

<!-- A different thread gets a new view, so that nothing the reader did in one reaches another. -->
{#key data.thread.id}
	<ThreadView thread={data.thread} />
{/key}
