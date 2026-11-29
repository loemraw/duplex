<script lang="ts">
	import { page } from '$app/state';

	const heading = $derived(page.status === 404 ? 'Not found' : 'Something went wrong');
</script>

<svelte:head>
	<title>{heading} · duplex</title>
</svelte:head>

<main>
	<h1>{heading}</h1>
	<p>{page.error?.message}</p>
	<p><a href="/">Back to entries</a></p>
</main>
