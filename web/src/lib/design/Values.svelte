<script lang="ts">
	import type { Snippet } from 'svelte';

	// Named values: the fields of an entry, the attributes of a card. Each one is a Value.
	let { children }: { children: Snippet } = $props();
</script>

<dl class="values">{@render children()}</dl>
