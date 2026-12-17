<script lang="ts">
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
			failure = (e as { body?: { message?: string } })?.body?.message ?? 'That didn’t work.';
		}
	}
</script>

<p><a href="/admin">← Admin</a></p>
<h1>Settings</h1>

<section>
	<h2>Registration Open</h2>
	<p role="status">
		Registration is <strong>{open ? 'open' : 'closed'}</strong>.
		{open ? 'New Acts can register.' : 'New Acts can’t register.'}
		This switch controls new registrations only. It doesn’t lock existing Acts: Lead Performers can still
		edit or withdraw their Registered Act.
	</p>

	<button class="primary" onclick={toggle} disabled={setRegistrationOpen.pending > 0}>
		{open ? 'Close registration' : 'Open registration'}
	</button>

	{#if failure}
		<p class="issue" role="alert">{failure}</p>
	{/if}
</section>
