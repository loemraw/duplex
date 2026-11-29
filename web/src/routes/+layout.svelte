<script lang="ts">
	import '../../../design/duplex.css';
	import { page } from '$app/state';
	import { day, time } from '#lib/words.ts';
	import type { LayoutProps } from './$types';

	let { data, children }: LayoutProps = $props();

	const path = $derived(page.url.pathname);
	const here = (address: string) => path === address || path.startsWith(`${address}/`);

	const newest = $derived(data.status.newestArrived);
	const newestDay = $derived(day(newest, data.status.now));
</script>

<header class="site">
	<a class="site-name" href="/">duplex</a>
	<nav class="site-nav" aria-label="Main">
		<a href="/" aria-current={path === '/' ? 'page' : undefined}>Entries</a>
		<a href="/cards" aria-current={here('/cards') ? 'page' : undefined}>Cards</a>
		<a href="/contacts" aria-current={here('/contacts') ? 'page' : undefined}>Contacts</a>
		<a href="/ahead" aria-current={here('/ahead') ? 'page' : undefined}>Ahead</a>
	</nav>
	<form class="search" role="search" action="/search">
		<label class="visually-hidden" for="search">Search entries, attachments, contacts and cards</label>
		<input type="search" id="search" name="q">
		<button type="submit">Search</button>
	</form>
</header>

{@render children()}

<footer class="site-foot">
	<p>{#if newestDay === 'Today'}The newest entry arrived at {time(newest)}.{:else}The newest entry arrived on {newestDay} at {time(newest)}.{/if} <a href="/status">Status</a></p>
</footer>
