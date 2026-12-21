<script lang="ts">
	import type { Snippet } from 'svelte';
	import { Label } from '#lib/components/ui/label/index.ts';

	/** What the control spreads on itself so its validation errors describe it. */
	type FieldControl = { 'aria-describedby'?: string; 'aria-invalid'?: true };

	// A labelled form control with its hint above and its validation errors under it. The errors
	// sit outside the label, so they describe the control instead of adding to its name. The
	// control spreads the props the snippet receives; declarative, so it also works without JS.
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
		children: Snippet<[FieldControl]>;
	} = $props();

	const issuesId = $props.id();
	const control = $derived<FieldControl>(
		issues?.length ? { 'aria-describedby': issuesId, 'aria-invalid': true } : {}
	);
</script>

<div class="grid content-start gap-1.5 {className}">
	<Label class="mb-0 grid content-start gap-1.5">
		<span>{label}</span>
		{#if hint}<span class="text-sm font-normal text-muted-foreground">{hint}</span>{/if}
		{@render children(control)}
	</Label>
	{#if issues?.length}
		<div id={issuesId} class="grid gap-1">
			{#each issues as issue (issue.message)}
				<p class="issue text-sm">{issue.message}</p>
			{/each}
		</div>
	{/if}
</div>
