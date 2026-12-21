<script lang="ts">
	import Alert from '#lib/components/Alert.svelte';
	import { errorMessage } from '#lib/remote-error.ts';
	import ConfirmDialog from '#lib/components/ConfirmDialog.svelte';
	import { Button } from '#lib/components/ui/button/index.ts';
	import * as Card from '#lib/components/ui/card/index.ts';
	import { enterArea } from '#lib/remote/account.remote.ts';
	import { getRegistrationOpen, setRegistrationOpen } from '#lib/remote/settings.remote.ts';

	await enterArea('admin');

	const open = $derived(await getRegistrationOpen());
	let failure = $state<string | null>(null);

	async function toggle() {
		failure = null;
		try {
			await setRegistrationOpen(!open);
		} catch (e) {
			failure = errorMessage(e, 'That didn’t work.');
		}
	}
</script>

<svelte:head>
	<title>Settings · Winterfest Talent Show</title>
</svelte:head>

<p><a href="/admin">← Admin</a></p>
<h1>Settings</h1>

<Card.Card>
	<h2 class="mb-0">Registration Open</h2>
	{#if failure}<Alert>{failure}</Alert>{/if}
	<p class="mb-0" role="status">
		Registration is <strong>{open ? 'open' : 'closed'}</strong>.
		{open ? 'New Acts can register.' : 'New Acts can’t register.'}
		This switch controls new registrations only. It doesn’t lock existing Acts: Lead Performers can still
		edit or withdraw their Registered Act.
	</p>

	<div>
		{#if open}
			<ConfirmDialog
				triggerLabel="Close registration"
				title="Close registration?"
				description="New Acts won’t be able to register. Existing Acts are not affected, and you can open registration again at any time."
				confirmLabel="Close registration"
				variant="default"
				onconfirm={toggle}
			/>
		{:else}
			<Button size="lg" onclick={toggle} disabled={setRegistrationOpen.pending > 0}>
				Open registration
			</Button>
		{/if}
	</div>
</Card.Card>
