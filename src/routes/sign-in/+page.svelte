<script lang="ts">
	import { signIn } from '#lib/remote/account.remote.ts';

	const { email, _password } = signIn.fields;
</script>

<h1>Sign in</h1>

<form {...signIn}>
	{#each signIn.fields.issues() ?? [] as issue (issue.message)}
		<p class="issue" role="alert">{issue.message}</p>
	{/each}

	<label>
		Email
		<input {...email.as('email')} autocomplete="email" required />
		{#each email.issues() ?? [] as issue (issue.message)}
			<span class="issue">{issue.message}</span>
		{/each}
	</label>

	<label>
		Password
		<input {..._password.as('password')} autocomplete="current-password" required />
		{#each _password.issues() ?? [] as issue (issue.message)}
			<span class="issue">{issue.message}</span>
		{/each}
	</label>

	<button class="primary" disabled={!!signIn.pending}>Sign in</button>
</form>

<p>No account yet? <a href="/sign-up">Create one</a>.</p>
