<script lang="ts">
	import '../app.css';
	import favicon from '#lib/assets/favicon.svg';
	import { getViewer, signOut } from '#lib/remote/account.remote.ts';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();

	const areaLinks = {
		staff: { href: '/staff', label: 'Staff' },
		judging: { href: '/judging', label: 'Judging' },
		admin: { href: '/admin', label: 'Admin' }
	};

	const viewer = $derived(await getViewer());
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
	<title>Winterfest Talent Show</title>
</svelte:head>

<header>
	<a class="brand" href="/">Winterfest Talent Show</a>

	{#if viewer}
		<nav aria-label="Main">
			<a href="/">Home</a>
			{#each viewer.areas as area (area)}
				<a href={areaLinks[area].href}>{areaLinks[area].label}</a>
			{/each}
		</nav>

		<div class="account">
			<span>{viewer.name}</span>
			<form {...signOut}>
				<button class="sign-out">Sign out</button>
			</form>
		</div>
	{:else}
		<nav aria-label="Account">
			<a href="/sign-in">Sign in</a>
			<a href="/sign-up">Create account</a>
		</nav>
	{/if}
</header>

<main>
	<!-- No `pending` snippet here: during SSR it would replace the page, and forms must work without JS. -->
	<svelte:boundary>
		{@render children()}

		{#snippet failed(error, reset)}
			<h1>Something went wrong</h1>
			<p>{(error as { message?: string })?.message ?? 'Please try again.'}</p>
			<button class="primary" onclick={reset}>Try again</button>
		{/snippet}
	</svelte:boundary>
</main>

<style>
	header {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.5rem 1.5rem;
		padding: 0.75rem 1rem;
		background: #10325c;
		color: white;
	}

	header a {
		color: inherit;
	}

	.brand {
		font-weight: 700;
		text-decoration: none;
	}

	nav {
		display: flex;
		gap: 1rem;
	}

	.account {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		margin-left: auto;
	}

	.account form {
		margin: 0;
	}

	.sign-out {
		padding: 0.5rem 1rem;
		border: 2px solid white;
		border-radius: 0.375rem;
		background: #c8102e;
		color: white;
		font-weight: 700;
	}

	main {
		max-width: 48rem;
		margin: 0 auto;
		padding: 1.5rem 1rem;
	}
</style>
