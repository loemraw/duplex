<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { HTMLInputAttributes } from 'svelte/elements';

	// One answer inside Choices. The words beside the box are part of it: pressing them is
	// pressing it.
	let {
		several = false,
		checked = false,
		locked = false,
		onchoose,
		children,
		...rest
	}: Omit<
		HTMLInputAttributes,
		'type' | 'class' | 'checked' | 'onclick' | 'onchange' | 'aria-disabled' | 'children'
	> & {
		/** Whether more than one answer can be chosen. Then it is a checkbox, otherwise a radio button. */
		several?: boolean;
		/** Whether it is chosen. */
		checked?: boolean;
		/** Whether the answer can no longer be changed. The box keeps the keyboard and ignores presses. */
		locked?: boolean;
		/**
		 * What happens when the reader chooses it, or with `several` takes the choice back. It is
		 * handed whether it is now chosen.
		 */
		onchoose?: ((chosen: boolean) => void) | undefined;
		/** The words beside the box. */
		children: Snippet;
	} = $props();

	function click(event: MouseEvent) {
		// A press on a locked answer changes nothing.
		if (locked) event.preventDefault();
	}
</script>

<label><input {...rest} type={several ? 'checkbox' : 'radio'} {checked} aria-disabled={locked ? 'true' : undefined} onclick={click} onchange={(event) => onchoose?.(event.currentTarget.checked)}> {@render children()}</label>
