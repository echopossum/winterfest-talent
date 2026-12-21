<script lang="ts">
	import MyAct from '#lib/components/MyAct.svelte';
	import ActForm from '#lib/components/ActForm.svelte';
	import { buttonVariants } from '#lib/components/ui/button/index.ts';
	import { getViewer } from '#lib/remote/account.remote.ts';
	import { getMyAct, register } from '#lib/remote/act.remote.ts';
	import { getRegistrationOpen } from '#lib/remote/settings.remote.ts';

	const viewer = $derived(await getViewer());
</script>

{#if viewer}
	{const act = $derived(await getMyAct())}
	{#if act}
		<MyAct {act} />
	{:else if await getRegistrationOpen()}
		<h1>Register your Act</h1>
		<p>You'll get your Stage Number as soon as you register.</p>
		<ActForm remote={register} accountEmail={viewer.email} submitLabel="Register" />
	{:else}
		<h1>Welcome, {viewer.name}</h1>
		<p class="border-l-4 border-destructive bg-card p-4" role="status">
			Registration is closed right now, so new Acts can't sign up. Check back later.
		</p>
	{/if}
{:else}
	<h1>Winterfest Talent Show</h1>
	<p>Create an account to register your Act, or sign in to get back to it.</p>
	<div class="flex flex-wrap gap-3">
		<a class={buttonVariants({ size: 'lg' })} href="/sign-up">Create an account</a>
		<a class={buttonVariants({ variant: 'outline', size: 'lg' })} href="/sign-in">Sign in</a>
	</div>
{/if}
