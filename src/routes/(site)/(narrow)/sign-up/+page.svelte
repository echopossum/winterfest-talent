<script lang="ts">
	import Field from '#lib/components/Field.svelte';
	import FormIssues from '#lib/components/FormIssues.svelte';
	import { Button } from '#lib/components/ui/button/index.ts';
	import * as Card from '#lib/components/ui/card/index.ts';
	import { Input } from '#lib/components/ui/input/index.ts';
	import { signUp } from '#lib/remote/account.remote.ts';

	const { name, email, _password } = signUp.fields;
</script>

<svelte:head>
	<title>Create an account · Winterfest Talent Show</title>
</svelte:head>

<p><a href="/">← Home</a></p>

<Card.Card class="mx-auto max-w-md">
	<h1>Create an account</h1>

	<form {...signUp} class="grid gap-4">
		<FormIssues issues={signUp.fields.issues()} />

		<Field label="Your name" issues={name.issues()}>
			{#snippet children(control)}
				<Input {...control} {...name.as('text')} autocomplete="name" required />
			{/snippet}
		</Field>

		<Field label="Email" issues={email.issues()}>
			{#snippet children(control)}
				<Input {...control} {...email.as('email')} autocomplete="email" required />
			{/snippet}
		</Field>

		<Field label="Password (at least 8 characters)" issues={_password.issues()}>
			{#snippet children(control)}
				<Input
					{...control}
					{..._password.as('password')}
					autocomplete="new-password"
					minlength={8}
					required
				/>
			{/snippet}
		</Field>

		<Button type="submit" size="lg" disabled={!!signUp.pending}>Create account</Button>
	</form>

	<p class="mb-0">Already have an account? <a href="/sign-in">Sign in</a>.</p>
</Card.Card>
