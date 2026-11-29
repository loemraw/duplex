<script lang="ts">
	import type { Snippet } from 'svelte';

	// An entry in its thread: folded to one line, or open.
	let {
		who,
		snippet,
		when,
		open = $bindable(),
		children
	}: {
		/** Who it is from. */
		who: string;
		/** The start of what it says, shown while it is folded. */
		snippet: string;
		/** When it arrived: the moment, and the words shown for it. */
		when: { datetime: string; text: string };
		/** Whether it is open. Left out, it starts folded. */
		open?: boolean | undefined;
		/** What is shown once it is open. */
		children: Snippet;
	} = $props();
</script>

<details class="entry" bind:open>
	<summary>
		<span class="who">{who}</span>
		<span class="snippet">{snippet}</span>
		<time class="when" datetime={when.datetime}>{when.text}</time>
	</summary>
	{@render children()}
</details>
