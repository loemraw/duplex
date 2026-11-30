<script lang="ts">
	import '#lib/design/duplex.css';
	import { page } from '$app/state';
	import Links from '#lib/design/Links.svelte';
	import Search from '#lib/design/Search.svelte';
	import { repeated } from '#lib/presses.ts';
	import { places } from '#lib/places.ts';
	import { arrivedWhen } from '#lib/words.ts';
	import type { LayoutProps } from './$types';

	let { data, children }: LayoutProps = $props();

	// The second click of a double click does nothing anywhere: after a press, what was under
	// the pointer may have changed, and the click must not land on it.
	function ignoreRepeats(event: MouseEvent) {
		if (!repeated(event.detail)) return;
		event.preventDefault();
		event.stopImmediatePropagation();
	}
</script>

<svelte:document onclickcapture={ignoreRepeats} />

<header class="site">
	<a class="site-name" href="/">duplex</a>
	<Links label="Main" links={places(page.url.pathname)} main />
	<Search label="Search entries, attachments, contacts and cards" action="/search" />
</header>

{@render children()}

<footer class="site-foot">
	<p>The newest entry arrived {arrivedWhen(data.status.newestArrived, data.status.now)}. <a href="/status">Status</a></p>
	<p><a href="/design">Design language</a></p>
</footer>
