<script lang="ts" module>
	/** What a field hands to its box, so that the label, the hint and the problem belong to it. */
	export interface Wiring {
		id: string;
		'aria-describedby': string | undefined;
		'aria-invalid': 'true' | undefined;
	}
</script>

<script lang="ts">
	import type { Snippet } from 'svelte';

	// One question: its label, a hint, what is wrong with the answer, and the box for the answer.
	let {
		label,
		hint,
		error,
		control
	}: {
		label: string;
		hint?: string | undefined;
		/** What is wrong with the answer, if anything. */
		error?: string | null | undefined;
		/** The box: an input, a textarea or a select that spreads what it is handed. */
		control: Snippet<[Wiring]>;
	} = $props();

	const id = $props.id();

	const wiring = $derived<Wiring>({
		id,
		'aria-describedby':
			[hint ? `${id}-hint` : '', error ? `${id}-error` : ''].filter(Boolean).join(' ') || undefined,
		'aria-invalid': error ? 'true' : undefined
	});
</script>

<div class="field">
	<label for={id}>{label}</label>
	{#if hint}<p class="hint" id="{id}-hint">{hint}</p>{/if}
	{#if error}<p class="error" id="{id}-error">{error}</p>{/if}
	{@render control(wiring)}
</div>
