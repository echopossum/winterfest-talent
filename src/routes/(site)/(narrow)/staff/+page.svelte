<script lang="ts">
	import * as Card from '#lib/components/ui/card/index.ts';
	import { enterArea } from '#lib/remote/account.remote.ts';

	await enterArea('staff');

	const links = [
		{ href: '/staff/check-in', label: 'Check-In', hint: 'Check Acts in as they arrive' },
		{ href: '/staff/backstage', label: 'Backstage', hint: 'Run the show, Act by Act' },
		{ href: '/staff/media-links', label: 'Media Links', hint: "Each Act's Media Links" }
	];
</script>

<svelte:head>
	<title>Staff · Winterfest Talent Show</title>
</svelte:head>

<p><a href="/">← Home</a></p>
<h1>Staff</h1>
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
