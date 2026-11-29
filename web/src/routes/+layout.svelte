<script lang="ts">
	import '../../../design/duplex.css';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();
</script>

{@render children()}
