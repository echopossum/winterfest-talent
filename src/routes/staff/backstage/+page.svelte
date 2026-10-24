<script lang="ts">
	import { enterArea } from '#lib/remote/account.remote.ts';
	import {
		getBackstage,
		markActPerformed,
		sendActToBack,
		undoActPerformed
	} from '#lib/remote/backstage.remote.ts';
	import { getRunningOrder } from '#lib/remote/check-in.remote.ts';

	await enterArea('staff');

	let failure = $state<string | null>(null);

	const backstage = $derived(await getBackstage());

	// Keep the desks and the stage in sync.
	$effect(() => {
		const timer = setInterval(() => getBackstage().refresh(), 3000);
		return () => clearInterval(timer);
	});

	const leadName = (act: { firstName: string; lastName: string }) =>
		`${act.firstName} ${act.lastName}`;

	async function run(action: () => Promise<void>) {
		failure = null;
		try {
			await action();
		} catch (e) {
			failure = (e as { body?: { message?: string } })?.body?.message ?? 'Something went wrong.';
			getBackstage().refresh();
		}
	}

	const markPerformed = (actId: string) =>
		run(() => markActPerformed({ actId }).updates(getBackstage(), getRunningOrder()));
	const sendToBack = (actId: string) =>
		run(() => sendActToBack({ actId }).updates(getBackstage(), getRunningOrder()));
	const undoPerformed = (actId: string) =>
		run(() => undoActPerformed({ actId }).updates(getBackstage(), getRunningOrder()));
</script>

<svelte:head>
	<title>Backstage · Winterfest Talent Show</title>
</svelte:head>

<p><a href="/staff">Staff</a></p>
<h1>Backstage</h1>

{#if failure}
	<p class="issue" role="alert">{failure}</p>
{/if}

<h2>On Stage</h2>
{#if backstage.onStage}
	{@const act = backstage.onStage}
	<div class="on-stage">
		<div class="who">
			<span class="stage">#{act.stageNumber}</span>
			<strong>{leadName(act)}</strong>
			{#if act.performers.length > 0}
				<span class="performers">With {act.performers.map(leadName).join(', ')}</span>
			{/if}
		</div>
		<div class="buttons">
			<button class="primary" onclick={() => markPerformed(act.id)}>
				Mark Performed<span class="visually-hidden"> #{act.stageNumber} {leadName(act)}</span>
			</button>
			<button class="secondary" onclick={() => sendToBack(act.id)}>
				Send to Back<span class="visually-hidden"> #{act.stageNumber} {leadName(act)}</span>
			</button>
		</div>
	</div>
{:else}
	<p>No Acts are waiting to perform.</p>
{/if}

<h2>Up next</h2>
{#if backstage.next.length === 0}
	<p>No more Acts in the Running Order.</p>
{/if}
<ol class="acts">
	{#each backstage.next as act (act.id)}
		<li>
			<div class="who">
				<span class="stage">#{act.stageNumber}</span>
				<strong>{leadName(act)}</strong>
			</div>
			<button class="secondary" onclick={() => sendToBack(act.id)}>
				Send to Back<span class="visually-hidden"> #{act.stageNumber} {leadName(act)}</span>
			</button>
		</li>
	{/each}
</ol>

<h2>Recently performed</h2>
{#if backstage.recentlyPerformed.length === 0}
	<p>No Acts have performed yet.</p>
{/if}
<ul class="acts">
	{#each backstage.recentlyPerformed as act (act.id)}
		<li>
			<div class="who">
				<span class="stage">#{act.stageNumber}</span>
				<strong>{leadName(act)}</strong>
			</div>
			<button class="secondary" onclick={() => undoPerformed(act.id)}>
				Undo<span class="visually-hidden"> performed for #{act.stageNumber} {leadName(act)}</span>
			</button>
		</li>
	{/each}
</ul>

<style>
	.acts {
		display: grid;
		gap: 0.5rem;
		padding: 0;
		list-style: none;
	}

	.acts li,
	.on-stage {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 1rem;
		padding: 0.75rem 1rem;
		border: 1px solid #d0d0cc;
		border-radius: 0.5rem;
		background: white;
	}

	.on-stage {
		flex-wrap: wrap;
		border-width: 2px;
		border-color: #10325c;
		font-size: 1.25rem;
	}

	.who {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 0 0.75rem;
	}

	.buttons {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
	}

	.stage {
		font-weight: 700;
		color: #10325c;
	}

	.performers {
		color: #555;
		font-size: 0.9rem;
	}

	button {
		min-width: 5.5rem;
		min-height: 2.75rem;
	}

	.secondary {
		padding: 0.5rem 1rem;
		border: 1px solid #8a8a8a;
		border-radius: 0.375rem;
		background: white;
	}

	.visually-hidden {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
</style>
