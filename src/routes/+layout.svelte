<script lang="ts">
	import '../app.css';
	import { Button } from '#lib/components/ui/button/index.ts';
	import { getViewer, signOut } from '#lib/remote/account.remote.ts';
	import { page } from '$app/state';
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
	<link rel="icon" type="image/png" sizes="32x32" href="/favicon.png" />
	<link rel="apple-touch-icon" href="/apple-touch-icon.png" />
	<title>Winterfest Talent Show</title>
</svelte:head>

<header class="border-b bg-card">
	<div class="mx-auto flex max-w-5xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
		<a class="flex items-center gap-3 text-foreground no-underline hover:no-underline" href="/">
			<img src="/winterfest-roundel-white.png" alt="" class="size-10" />
			<span class="text-sm font-extrabold tracking-widest uppercase">Winterfest Talent Show</span>
		</a>

		{#if viewer}
			<nav aria-label="Main" class="flex gap-4 text-sm font-semibold">
				<a href="/">Home</a>
				{#each viewer.areas as area (area)}
					<a href={areaLinks[area].href}>{areaLinks[area].label}</a>
				{/each}
			</nav>

			<div class="ml-auto flex items-center gap-3 text-sm">
				<span class="text-muted-foreground">{viewer.name}</span>
				<form {...signOut} class="m-0">
					<Button type="submit" variant="outline" size="sm">Sign out</Button>
				</form>
			</div>
		{:else}
			<nav aria-label="Account" class="ml-auto flex gap-4 text-sm font-semibold">
				<a href="/sign-in">Sign in</a>
				<a href="/sign-up">Create account</a>
			</nav>
		{/if}
	</div>
</header>

<main class={['mx-auto px-4 py-6', page.data.wide ? 'max-w-6xl' : 'max-w-3xl']}>
	<!-- No `pending` snippet here: during SSR it would replace the page, and forms must work without JS. -->
	<svelte:boundary>
		{@render children()}

		{#snippet failed(error, reset)}
			<h1>Something went wrong</h1>
			<p>{(error as { message?: string })?.message ?? 'Please try again.'}</p>
			<Button onclick={reset}>Try again</Button>
		{/snippet}
	</svelte:boundary>
</main>
