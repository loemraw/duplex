<script lang="ts">
	import type { Snippet } from 'svelte';

	// One named value inside Values. Under the value is where it came from and who decided it.
	let {
		name,
		change,
		note,
		children
	}: {
		name: string;
		/** The address where the value is changed, when it can be. */
		change?: string | undefined;
		/** Where the value came from and who decided it. */
		note?: Snippet | undefined;
		/** The value itself. */
		children: Snippet;
	} = $props();
</script>

<div>
	<dt>{name}</dt>
	<dd>{@render children()}{#if note}{' '}<span class="note">{@render note()}</span>{/if}</dd>
	{#if change}<dd class="do"><a href={change}>Change</a></dd>{/if}
</div>
