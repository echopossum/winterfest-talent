<script lang="ts">
	import Field from '#lib/components/Field.svelte';
	import FormIssues from '#lib/components/FormIssues.svelte';
	import { Button } from '#lib/components/ui/button/index.ts';
	import * as Card from '#lib/components/ui/card/index.ts';
	import { Input } from '#lib/components/ui/input/index.ts';
	import { signIn } from '#lib/remote/account.remote.ts';

	const { email, _password } = signIn.fields;
</script>

<svelte:head>
	<title>Sign in · Winterfest Talent Show</title>
</svelte:head>

<p><a href="/">← Home</a></p>

<Card.Card class="mx-auto max-w-md">
	<h1>Sign in</h1>

	<form {...signIn} class="grid gap-4">
		<FormIssues issues={signIn.fields.issues()} />

		<Field label="Email" issues={email.issues()}>
			{#snippet children(control)}
				<Input {...control} {...email.as('email')} autocomplete="email" required />
			{/snippet}
		</Field>

		<Field label="Password" issues={_password.issues()}>
			{#snippet children(control)}
				<Input
					{...control}
					{..._password.as('password')}
					autocomplete="current-password"
					required
				/>
			{/snippet}
		</Field>

		<Button type="submit" size="lg" disabled={!!signIn.pending}>Sign in</Button>
	</form>

	<p class="mb-0">No account yet? <a href="/sign-up">Create one</a>.</p>
</Card.Card>
