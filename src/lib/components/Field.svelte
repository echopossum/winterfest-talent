<script lang="ts">
	import type { Snippet } from 'svelte';
	import { Label } from '#lib/components/ui/label/index.ts';

	// A labelled form control with its hint above and its validation errors beside it.
	let {
		label,
		hint,
		issues,
		class: className = '',
		children
	}: {
		label: string;
		hint?: string;
		issues?: { message: string }[];
		class?: string;
		children: Snippet;
	} = $props();
</script>

<Label class="mb-0 grid content-start gap-1.5 {className}">
	<span>{label}</span>
	{#if hint}<span class="text-sm font-normal text-muted-foreground">{hint}</span>{/if}
	{@render children()}
	{#each issues ?? [] as issue (issue.message)}
		<span class="issue text-sm">{issue.message}</span>
	{/each}
</Label>
