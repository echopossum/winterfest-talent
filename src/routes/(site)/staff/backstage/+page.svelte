<script lang="ts">
	import Alert from '#lib/components/Alert.svelte';
	import { errorMessage } from '#lib/remote-error.ts';
	import { actTitle, leadName } from '#lib/act-display.ts';
	import { Button } from '#lib/components/ui/button/index.ts';
	import { createPending } from '#lib/pending.svelte.ts';
	import * as Card from '#lib/components/ui/card/index.ts';
	import { enterArea } from '#lib/remote/account.remote.ts';
	import {
		getBackstage,
		markActPerformed,
		sendActToBack,
		undoActPerformed
	} from '#lib/remote/backstage.remote.ts';
	import { getRunningOrder } from '#lib/remote/check-in.remote.ts';

	await enterArea('staff');

	// 48 px tall: easy to hit in a dark wing.
	const tapTarget = 'h-12 min-w-32 px-6 text-base';

	let failure = $state<string | null>(null);
	const pending = createPending();

	const backstage = $derived(await getBackstage());

	// Keep the desks and the stage in sync.
	$effect(() => {
		const timer = setInterval(() => getBackstage().refresh(), 3000);
		return () => clearInterval(timer);
	});

	function run(key: string, action: () => Promise<void>) {
		return pending.run(key, async () => {
			failure = null;
			try {
				await action();
			} catch (e) {
				failure = errorMessage(e);
				getBackstage().refresh();
			}
		});
	}

	const markPerformed = (actId: string) =>
		run(`mark:${actId}`, () =>
			markActPerformed({ actId }).updates(getBackstage(), getRunningOrder())
		);
	const sendToBack = (actId: string) =>
		run(`back:${actId}`, () => sendActToBack({ actId }).updates(getBackstage(), getRunningOrder()));
	const undoPerformed = (actId: string) =>
		run(`undo:${actId}`, () =>
			undoActPerformed({ actId }).updates(getBackstage(), getRunningOrder())
		);
</script>

<svelte:head>
	<title>Backstage · Winterfest Talent Show</title>
</svelte:head>

{#snippet who(act: { stageNumber: number; firstName: string; lastName: string })}
	<span class="text-xl font-extrabold text-primary">#{act.stageNumber}</span>
	<strong>{leadName(act)}</strong>
{/snippet}

<p><a href="/staff">← Staff</a></p>
<h1>Backstage</h1>

{#if failure}
	<Alert>{failure}</Alert>
{/if}

<h2>On Stage</h2>
{#if backstage.onStage}
	{const act = $derived(backstage.onStage)}
	<Card.Card class="mb-6 border-2 border-primary">
		<div class="flex flex-wrap items-baseline gap-x-3 text-xl">
			{@render who(act)}
			{#if act.performers.length > 0}
				<span class="text-sm text-muted-foreground">
					With {act.performers.map(leadName).join(', ')}
				</span>
			{/if}
		</div>
		<div class="grid gap-3 sm:grid-cols-2">
			<Button
				class={tapTarget}
				disabled={pending.busy}
				aria-busy={pending.is(`mark:${act.id}`)}
				onclick={() => markPerformed(act.id)}
			>
				Mark Performed<span class="sr-only">
					{actTitle(act)}
				</span>{#if pending.is(`mark:${act.id}`)}<span class="sr-only"> (saving)</span>{/if}
			</Button>
			<Button
				variant="outline"
				class={tapTarget}
				disabled={pending.busy}
				aria-busy={pending.is(`back:${act.id}`)}
				onclick={() => sendToBack(act.id)}
			>
				Send to Back<span class="sr-only">
					{actTitle(act)}
				</span>{#if pending.is(`back:${act.id}`)}<span class="sr-only"> (saving)</span>{/if}
			</Button>
		</div>
	</Card.Card>
{:else}
	<p>No Acts are waiting to perform.</p>
{/if}

<h2>Up next</h2>
{#if backstage.next.length === 0}
	<p>No more Acts in the Running Order.</p>
{/if}
<ol class="mb-6 grid list-none gap-3 p-0">
	{#each backstage.next as act (act.id)}
		<li>
			<Card.Card class="flex-row flex-wrap items-center justify-between gap-3 p-4">
				<div class="flex flex-wrap items-baseline gap-x-3">{@render who(act)}</div>
				<Button
					variant="outline"
					class={tapTarget}
					disabled={pending.busy}
					aria-busy={pending.is(`back:${act.id}`)}
					onclick={() => sendToBack(act.id)}
				>
					Send to Back<span class="sr-only">
						{actTitle(act)}
					</span>{#if pending.is(`back:${act.id}`)}<span class="sr-only"> (saving)</span>{/if}
				</Button>
			</Card.Card>
		</li>
	{/each}
</ol>

<h2>Recently performed</h2>
{#if backstage.recentlyPerformed.length === 0}
	<p>No Acts have performed yet.</p>
{/if}
<ul class="grid list-none gap-3 p-0">
	{#each backstage.recentlyPerformed as act (act.id)}
		<li>
			<Card.Card class="flex-row flex-wrap items-center justify-between gap-3 p-4">
				<div class="flex flex-wrap items-baseline gap-x-3">{@render who(act)}</div>
				<Button
					variant="outline"
					class={tapTarget}
					disabled={pending.busy}
					aria-busy={pending.is(`undo:${act.id}`)}
					onclick={() => undoPerformed(act.id)}
				>
					Undo<span class="sr-only">
						performed for {actTitle(act)}
					</span>{#if pending.is(`undo:${act.id}`)}<span class="sr-only"> (saving)</span>{/if}
				</Button>
			</Card.Card>
		</li>
	{/each}
</ul>
