<script lang="ts">
	import * as AlertDialog from '#lib/components/ui/alert-dialog/index.ts';
	import { buttonVariants } from '#lib/components/ui/button/index.ts';
	import type { Snippet } from 'svelte';

	// The one confirmation dialog. The confirm button is in the destructive color unless the action
	// is not destructive (`variant="default"`).
	let {
		triggerLabel,
		title,
		description,
		confirmLabel = 'Confirm',
		variant = 'destructive',
		onconfirm,
		open = $bindable(false),
		trigger
	}: {
		/** Label of the button that opens the dialog; ignored when `trigger` is given. */
		triggerLabel?: string;
		title: string;
		description: string;
		confirmLabel?: string;
		/** `destructive` (the default) for withdraw, delete and revoke; `default` for the rest. */
		variant?: 'default' | 'destructive';
		onconfirm: () => void | Promise<void>;
		open?: boolean;
		trigger?: Snippet;
	} = $props();
</script>

<AlertDialog.Root bind:open>
	{#if trigger}
		{@render trigger()}
	{:else if triggerLabel}
		<AlertDialog.Trigger class={buttonVariants({ variant })}>
			{triggerLabel}
		</AlertDialog.Trigger>
	{/if}
	<AlertDialog.Content>
		<AlertDialog.Header>
			<AlertDialog.Title>{title}</AlertDialog.Title>
			<AlertDialog.Description>{description}</AlertDialog.Description>
		</AlertDialog.Header>
		<AlertDialog.Footer>
			<AlertDialog.Cancel>Cancel</AlertDialog.Cancel>
			<AlertDialog.Action {variant} onclick={onconfirm}>
				{confirmLabel}
			</AlertDialog.Action>
		</AlertDialog.Footer>
	</AlertDialog.Content>
</AlertDialog.Root>
