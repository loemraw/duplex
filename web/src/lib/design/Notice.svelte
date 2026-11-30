<script lang="ts">
	import type { Snippet } from 'svelte';

	// Something the page has to tell the reader. The bar on the left says what kind.
	let {
		kind,
		announce = false,
		children
	}: {
		/** `decide` waits for the reader to decide. `problem` says something is not working. */
		kind?: 'decide' | 'problem' | undefined;
		/** Whether it is read out the moment it appears. */
		announce?: boolean;
		children: Snippet;
	} = $props();
</script>

<div class={['notice', kind]} role={announce ? 'alert' : undefined}>{@render children()}</div>
