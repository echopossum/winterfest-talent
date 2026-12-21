<script lang="ts">
	import * as Card from '#lib/components/ui/card/index.ts';
	import { enterArea } from '#lib/remote/account.remote.ts';

	await enterArea('admin');

	const links = [
		{
			href: '/admin/acts',
			label: 'Acts',
			hint: 'Every Act in any state: edit, withdraw, or restore'
		},
		{
			href: '/admin/results',
			label: 'Results',
			hint: 'Acts ranked by Act Score, with Finalist contacts'
		},
		{ href: '/admin/categories', label: 'Categories', hint: 'The Categories Judges score' },
		{ href: '/admin/users', label: 'Users', hint: 'Give accounts the Staff, Judge, or Admin role' },
		{ href: '/admin/settings', label: 'Settings', hint: 'Turn Registration Open on and off' }
	];
</script>

<svelte:head>
	<title>Admin · Winterfest Talent Show</title>
</svelte:head>

<p><a href="/">← Home</a></p>
<h1>Admin</h1>
<div class="grid gap-3 sm:grid-cols-2">
	{#each links as link (link.href)}
		<a href={link.href} class="block no-underline hover:no-underline">
			<Card.Card class="h-full transition-colors hover:border-primary">
				<span class="text-lg font-extrabold tracking-widest text-primary uppercase">
					{link.label}
				</span>
				<span class="text-sm text-muted-foreground">{link.hint}</span>
			</Card.Card>
		</a>
	{/each}
</div>
