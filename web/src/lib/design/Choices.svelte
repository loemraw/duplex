<script lang="ts">
	import type { Snippet } from 'svelte';

	// One question on a form that is answered by choosing: what is asked, and a Choice for each
	// answer.
	let {
		legend,
		children
	}: {
		/** What is asked. */
		legend: string;
		/** The answers, each a Choice. */
		children: Snippet;
	} = $props();
</script>

<fieldset class="question">
	<legend>{legend}</legend>
	{@render children()}
</fieldset>
