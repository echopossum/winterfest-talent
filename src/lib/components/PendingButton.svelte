<script lang="ts">
	import type { ComponentProps } from 'svelte';
	import { Button } from '#lib/components/ui/button/index.ts';
	import type { createPending } from '#lib/pending.svelte.ts';

	// An action button wired to the page's one in-flight action: disabled while any action runs
	// (unless `disabled` says otherwise), and marked busy, with "(saving)" for screen readers,
	// while its own action is the one running.
	let {
		pending,
		key,
		disabled,
		children,
		...rest
	}: ComponentProps<typeof Button> & {
		pending: ReturnType<typeof createPending>;
		key: string;
	} = $props();

	const saving = $derived(pending.is(key));
</script>

<Button {...rest} disabled={disabled ?? pending.busy} aria-busy={saving}>
	{@render children?.()}{#if saving}<span class="sr-only"> (saving)</span>{/if}
</Button>
