<script lang="ts" module>
	/** One link in a row of links. */
	export interface Link {
		name: string;
		href: string;
		/** Whether this is the place the reader is in. */
		current?: boolean | undefined;
	}
</script>

<script lang="ts">
	// A row of links to places of the same kind. The place the reader is in is bold and not blue.
	let {
		label,
		links,
		main = false
	}: {
		/** What the row is, said to a reader who cannot see it. */
		label: string;
		links: Link[];
		/** Whether these are the main links, which sit at the bottom of the screen on a phone. */
		main?: boolean;
	} = $props();
</script>

<nav class={main ? 'site-nav' : undefined} aria-label={label}>
	{#each links as link}
		<a href={link.href} aria-current={link.current ? (main ? 'page' : 'true') : undefined}>{link.name}</a>
	{/each}
</nav>
