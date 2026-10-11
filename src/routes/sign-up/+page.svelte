<script lang="ts">
	import { signUp } from '#lib/remote/account.remote.ts';

	const { name, email, _password } = signUp.fields;
</script>

<h1>Create an account</h1>

<form {...signUp}>
	{#each signUp.fields.issues() ?? [] as issue (issue.message)}
		<p class="issue" role="alert">{issue.message}</p>
	{/each}

	<label>
		Your name
		<input {...name.as('text')} autocomplete="name" required />
		{#each name.issues() ?? [] as issue (issue.message)}
			<span class="issue">{issue.message}</span>
		{/each}
	</label>

	<label>
		Email
		<input {...email.as('email')} autocomplete="email" required />
		{#each email.issues() ?? [] as issue (issue.message)}
			<span class="issue">{issue.message}</span>
		{/each}
	</label>

	<label>
		Password (at least 8 characters)
		<input {..._password.as('password')} autocomplete="new-password" minlength="8" required />
		{#each _password.issues() ?? [] as issue (issue.message)}
			<span class="issue">{issue.message}</span>
		{/each}
	</label>

	<button class="primary" disabled={!!signUp.pending}>Create account</button>
</form>

<p>Already have an account? <a href="/sign-in">Sign in</a>.</p>
