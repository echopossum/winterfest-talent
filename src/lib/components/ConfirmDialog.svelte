<script lang="ts">
	import * as AlertDialog from '#lib/components/ui/alert-dialog/index.ts';
	import { buttonVariants } from '#lib/components/ui/button/index.ts';

	// The one confirmation dialog. The confirm button is in the destructive color unless the action
	// is not destructive (`variant="default"`).
	let {
		triggerLabel,
		title,
		description,
		confirmLabel = 'Confirm',
		variant = 'destructive',
		onconfirm,
		triggerSize = 'default',
		disabled = false,
		busy = false,
		open = $bindable(false)
	}: {
		/** Label of the button that opens the dialog. */
		triggerLabel?: string;
		title: string;
		description: string;
		confirmLabel?: string;
		/** `destructive` (the default) for withdraw, delete and revoke; `default` for the rest. */
		variant?: 'default' | 'destructive';
		onconfirm: () => void | Promise<void>;
		/** Size of the trigger button; `lg` matches the page's other large buttons. */
		triggerSize?: 'default' | 'lg';
		/** Disables the trigger while another action on the page is saving. */
		disabled?: boolean;
		/** This dialog's action is the one saving: the trigger is marked busy. */
		busy?: boolean;
		open?: boolean;
	} = $props();

	// bits-ui's Action does not close the dialog. Close it first: progress and errors show on the page.
	function confirm() {
		open = false;
		return onconfirm();
	}
</script>

<AlertDialog.Root bind:open>
	{#if triggerLabel}
		<!-- type="button": inside a <form> a button submits by default, skipping the confirmation. -->
		<AlertDialog.Trigger
			type="button"
			class={buttonVariants({ variant, size: triggerSize })}
			{disabled}
			aria-busy={busy}
		>
			{triggerLabel}{#if busy}<span class="sr-only"> (saving)</span>{/if}
		</AlertDialog.Trigger>
	{/if}
	<AlertDialog.Content>
		<AlertDialog.Header>
			<AlertDialog.Title>{title}</AlertDialog.Title>
			<AlertDialog.Description>{description}</AlertDialog.Description>
		</AlertDialog.Header>
		<AlertDialog.Footer>
			<AlertDialog.Cancel>Cancel</AlertDialog.Cancel>
			<AlertDialog.Action {variant} onclick={confirm}>
				{confirmLabel}
			</AlertDialog.Action>
		</AlertDialog.Footer>
	</AlertDialog.Content>
</AlertDialog.Root>
