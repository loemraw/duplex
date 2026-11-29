<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { HTMLButtonAttributes } from 'svelte/elements';

	// A button does something. Every button in the interface is drawn here.
	let {
		outward = false,
		submit = false,
		working = false,
		onpress,
		children,
		...rest
	}: Omit<HTMLButtonAttributes, 'type' | 'class' | 'onclick' | 'aria-disabled' | 'children'> & {
		/** Whether others see what a press does: it is carried out through a source. */
		outward?: boolean;
		/** Whether a press sends the form the button is in. */
		submit?: boolean;
		/** Whether something is being carried out. The button keeps the keyboard and ignores presses. */
		working?: boolean;
		/** What a press does. */
		onpress?: ((event: MouseEvent) => void) | undefined;
		children: Snippet;
	} = $props();

	function click(event: MouseEvent) {
		if (working) {
			// A press while something is working does nothing, and sends no form.
			event.preventDefault();
			return;
		}
		onpress?.(event);
	}
</script>

<button {...rest} type={submit ? 'submit' : 'button'} class={outward ? 'outward' : undefined} aria-disabled={working ? 'true' : undefined} onclick={click}>{@render children()}</button>
