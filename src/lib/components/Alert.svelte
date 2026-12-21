<script lang="ts">
	import type { Snippet } from 'svelte';

	// An error about a whole action, announced to screen readers. Put it at the top of its section.
	let { children }: { children: Snippet } = $props();
</script>

<p class="issue my-3" role="alert">{@render children()}</p>
