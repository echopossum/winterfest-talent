<script lang="ts">
	import { enterArea } from '#lib/remote/account.remote.ts';
	import {
		checkInAct,
		getCheckInList,
		getRunningOrder,
		undoCheckInAct
	} from '#lib/remote/check-in.remote.ts';

	await enterArea('staff');

	let search = $state('');
	let toast = $state<{ actId: string; label: string } | null>(null);
	let toastTimer: ReturnType<typeof setTimeout> | undefined;
	let failure = $state<string | null>(null);

	const candidates = $derived(await getCheckInList(search));
	const runningOrder = $derived(await getRunningOrder());

	// Keep two desks in sync.
	$effect(() => {
		const timer = setInterval(() => {
			getCheckInList(search).refresh();
			getRunningOrder().refresh();
		}, 3000);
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
			getCheckInList(search).refresh();
			getRunningOrder().refresh();
		}
	}

	function dismissToast() {
		clearTimeout(toastTimer);
		toast = null;
	}

	function checkIn(act: { id: string; stageNumber: number; firstName: string; lastName: string }) {
		return run(async () => {
			await checkInAct({ actId: act.id }).updates(getCheckInList(search), getRunningOrder());
			clearTimeout(toastTimer);
			toast = { actId: act.id, label: `#${act.stageNumber} ${leadName(act)} checked in.` };
			toastTimer = setTimeout(() => (toast = null), 8000);
		});
	}

	function undo(actId: string) {
		return run(async () => {
			if (toast?.actId === actId) dismissToast();
			await undoCheckInAct({ actId }).updates(getCheckInList(search), getRunningOrder());
		});
	}

	const timeFormat = new Intl.DateTimeFormat(undefined, { timeStyle: 'short' });
</script>

<svelte:head>
	<title>Check-In · Winterfest Talent Show</title>
</svelte:head>

<p><a href="/staff">Staff</a></p>
<h1>Check-In</h1>

{#if failure}
	<p class="issue" role="alert">{failure}</p>
{/if}

<label>
	Search
	<input
		type="search"
		bind:value={search}
		placeholder="Stage number, name, or unit number"
		autocomplete="off"
	/>
</label>

<h2>To check in</h2>
{#if candidates.length === 0}
	<p>{search.trim() ? 'No Acts match that search.' : 'Every Act is checked in.'}</p>
{/if}

<ul class="acts">
	{#each candidates as act (act.id)}
		<li>
			<div class="who">
				<span class="stage">#{act.stageNumber}</span>
				<strong>{leadName(act)}</strong>
				<span class="unit"
					>{act.unitType}{act.unitNumber ? ` ${act.unitNumber}` : ''} · {act.council}</span
				>
				{#if act.performers.length > 0}
					<span class="performers">With {act.performers.map(leadName).join(', ')}</span>
				{/if}
			</div>
			<button class="primary" onclick={() => checkIn(act)}>
				Check in<span class="visually-hidden"> #{act.stageNumber} {leadName(act)}</span>
			</button>
		</li>
	{/each}
</ul>

<h2>Checked in</h2>
{#if runningOrder.length === 0}
	<p>No Acts are checked in.</p>
{/if}

<ol class="acts">
	{#each runningOrder as act (act.id)}
		<li>
			<div class="who">
				<span class="stage">#{act.stageNumber}</span>
				<strong>{leadName(act)}</strong>
				<span class="unit">
					Position {act.position}{act.position === 1 ? ' (On Stage)' : ''}
					· Checked in at {timeFormat.format(act.checkedInAt!)}
				</span>
			</div>
			<button class="secondary" onclick={() => undo(act.id)}>
				Undo<span class="visually-hidden"> check-in of #{act.stageNumber} {leadName(act)}</span>
			</button>
		</li>
	{/each}
</ol>

{#if toast}
	<div class="toast" role="status">
		<span>{toast.label}</span>
		<button onclick={() => undo(toast!.actId)}>Undo</button>
	</div>
{/if}

<style>
	.acts {
		display: grid;
		gap: 0.5rem;
		padding: 0;
		list-style: none;
	}

	.acts li {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 1rem;
		padding: 0.75rem 1rem;
		border: 1px solid #d0d0cc;
		border-radius: 0.5rem;
		background: white;
	}

	.who {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 0 0.75rem;
	}

	.stage {
		font-weight: 700;
		color: #10325c;
	}

	.unit,
	.performers {
		color: #555;
		font-size: 0.9rem;
	}

	.acts button {
		min-width: 5.5rem;
		min-height: 2.75rem;
	}

	.secondary {
		padding: 0.5rem 1rem;
		border: 1px solid #8a8a8a;
		border-radius: 0.375rem;
		background: white;
	}

	.toast {
		position: fixed;
		right: 1rem;
		bottom: 1rem;
		left: 1rem;
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 1rem;
		max-width: 28rem;
		margin-inline: auto;
		padding: 0.75rem 1rem;
		border-radius: 0.5rem;
		background: #1a1a1a;
		color: white;
	}

	.toast button {
		min-height: 2.75rem;
		padding: 0.5rem 1rem;
		border: 2px solid white;
		border-radius: 0.375rem;
		background: transparent;
		color: white;
		font-weight: 700;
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
