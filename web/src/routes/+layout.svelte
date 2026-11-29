<script lang="ts">
	import '../../../design/duplex.css';
	import { page } from '$app/state';
	import { places } from '#lib/places.ts';
	import { arrivedWhen } from '#lib/words.ts';
	import type { LayoutProps } from './$types';

	let { data, children }: LayoutProps = $props();
</script>

<header class="site">
	<a class="site-name" href="/">duplex</a>
	<nav class="site-nav" aria-label="Main">
		{#each places(page.url.pathname) as place (place.href)}
			<a href={place.href} aria-current={place.current ? 'page' : undefined}>{place.name}</a>
		{/each}
	</nav>
	<form class="search" role="search" action="/search">
		<label class="visually-hidden" for="search">Search entries, attachments, contacts and cards</label>
		<input type="search" id="search" name="q">
		<button type="submit">Search</button>
	</form>
</header>

{@render children()}

<footer class="site-foot">
	<p>The newest entry arrived {arrivedWhen(data.status.newestArrived, data.status.now)}. <a href="/status">Status</a></p>
</footer>
