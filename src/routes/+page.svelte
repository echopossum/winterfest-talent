<script lang="ts">
	import { getViewer } from '#lib/remote/account.remote.ts';

	const viewer = $derived(await getViewer());
</script>

{#if viewer}
	<h1>Welcome, {viewer.name}</h1>
	<p>You're signed in as {viewer.email}.</p>
	<p>Registering your Act is coming soon.</p>
{:else}
	<h1>Winterfest Talent Show</h1>
	<p>Create an account to register your Act, or sign in to get back to it.</p>
	<p><a href="/sign-up">Create an account</a> · <a href="/sign-in">Sign in</a></p>
{/if}
