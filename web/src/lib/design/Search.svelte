<script lang="ts">
	import Button from '#lib/design/Button.svelte';

	// One box and its button on one line.
	let {
		label,
		action
	}: {
		/** What the box searches, said to a reader who cannot see it. */
		label: string;
		/** The address the words are sent to, as `q`. */
		action: string;
	} = $props();

	const id = $props.id();
</script>

<form class="search" role="search" {action}>
	<label class="visually-hidden" for={id}>{label}</label>
	<input type="search" {id} name="q">
	<Button submit>Search</Button>
</form>
