<script lang="ts">
	import type { Snippet } from 'svelte';
	import { Label } from '#lib/components/ui/label/index.ts';

	// A labelled form control with its hint above and its validation errors under it. The errors
	// sit outside the label, so they describe the control instead of adding to its name.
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

	const issuesId = $props.id();
	let labelElement = $state<HTMLElement | null>(null);

	// Connect the control to its errors as its description.
	$effect(() => {
		const control = labelElement?.querySelector('input, select, textarea');
		if (!control) return;
		if (issues?.length) {
			control.setAttribute('aria-describedby', issuesId);
			control.setAttribute('aria-invalid', 'true');
		} else {
			control.removeAttribute('aria-describedby');
			control.removeAttribute('aria-invalid');
		}
	});
</script>

<div class="grid content-start gap-1.5 {className}">
	<Label bind:ref={labelElement} class="mb-0 grid content-start gap-1.5">
		<span>{label}</span>
		{#if hint}<span class="text-sm font-normal text-muted-foreground">{hint}</span>{/if}
		{@render children()}
	</Label>
	{#if issues?.length}
		<div id={issuesId} class="grid gap-1">
			{#each issues as issue (issue.message)}
				<p class="issue text-sm">{issue.message}</p>
			{/each}
		</div>
	{/if}
</div>
