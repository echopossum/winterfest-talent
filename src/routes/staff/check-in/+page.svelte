<script lang="ts">
	import { errorMessage } from '#lib/remote-error.ts';
	import { actTitle, formatShortTime, leadName, unitOrOther } from '#lib/act-display.ts';
	import ConfirmDialog from '#lib/components/ConfirmDialog.svelte';
	import DataTable from '#lib/components/DataTable.svelte';
	import { Button } from '#lib/components/ui/button/index.ts';
	import { createPending } from '#lib/pending.svelte.ts';
	import { enterArea } from '#lib/remote/account.remote.ts';
	import {
		checkInAct,
		getCheckInList,
		getRunningOrder,
		undoCheckInAct
	} from '#lib/remote/check-in.remote.ts';
	import type { ColumnDef } from '@tanstack/table-core';

	await enterArea('staff');

	let toast = $state<{ actId: string; label: string } | null>(null);
	let toastTimer: ReturnType<typeof setTimeout> | undefined;
	let failure = $state<string | null>(null);
	const pending = createPending();
	let undoing = $state<{
		id: string;
		stageNumber: number;
		firstName: string;
		lastName: string;
	} | null>(null);
	let undoOpen = $state(false);

	const candidates = $derived(await getCheckInList());
	const runningOrder = $derived(await getRunningOrder());
	type Candidate = (typeof candidates)[number];

	const columns: ColumnDef<Candidate>[] = [
		{ id: 'stageNumber', header: '#', accessorFn: (act) => act.stageNumber },
		{ id: 'name', header: 'Lead Performer', accessorFn: (act) => leadName(act) },
		{
			id: 'unit',
			header: 'Unit',
			meta: { hiddenBelowSm: true },
			accessorFn: (act) => unitOrOther(act)
		},
		{ id: 'action', header: 'Check in', enableSorting: false, accessorFn: () => '' },
		{
			id: 'others',
			meta: { hidden: true },
			accessorFn: (act) =>
				[act.council, act.unitNumber, ...act.performers.map(leadName)].filter(Boolean).join(' ')
		}
	];

	// Keep two desks in sync.
	$effect(() => {
		const timer = setInterval(() => {
			getCheckInList().refresh();
			getRunningOrder().refresh();
		}, 3000);
		return () => clearInterval(timer);
	});

	function run(key: string, action: () => Promise<void>) {
		return pending.run(key, async () => {
			failure = null;
			try {
				await action();
			} catch (e) {
				failure = errorMessage(e);
				getCheckInList().refresh();
				getRunningOrder().refresh();
			}
		});
	}

	function dismissToast() {
		clearTimeout(toastTimer);
		toast = null;
	}

	function checkIn(act: { id: string; stageNumber: number; firstName: string; lastName: string }) {
		return run(`in:${act.id}`, async () => {
			await checkInAct({ actId: act.id }).updates(getCheckInList(), getRunningOrder());
			clearTimeout(toastTimer);
			toast = { actId: act.id, label: `${actTitle(act)} checked in.` };
			toastTimer = setTimeout(() => (toast = null), 8000);
		});
	}

	function undo(actId: string) {
		return run(`undo:${actId}`, async () => {
			if (toast?.actId === actId) dismissToast();
			await undoCheckInAct({ actId }).updates(getCheckInList(), getRunningOrder());
		});
	}
</script>

<svelte:head>
	<title>Check-In · Winterfest Talent Show</title>
</svelte:head>

<p><a href="/staff">Staff</a></p>
<h1>Check-In</h1>

{#if failure}
	<p class="my-3 rounded-md border border-destructive p-3 text-destructive" role="alert">
		{failure}
	</p>
{/if}

<ConfirmDialog
	bind:open={undoOpen}
	title={undoing ? `Undo check-in for ${actTitle(undoing)}?` : 'Undo check-in?'}
	description="It leaves the Running Order and goes to the back if checked in again."
	confirmLabel="Undo check-in"
	onconfirm={async () => {
		if (undoing) await undo(undoing.id);
	}}
/>

<h2 class="my-4">To check in</h2>
{#if candidates.length === 0}
	<p>Every Act is checked in.</p>
{:else}
	<DataTable
		stageNumberColumn="stageNumber"
		data={candidates}
		{columns}
		getRowId={(act) => act.id}
		filterLabel="Search"
		filterPlaceholder="Stage number, name, or unit number"
		emptyMessage="No Acts match that search."
		tall
	>
		{#snippet cell(act, columnId)}
			{#if columnId === 'stageNumber'}
				#{act.stageNumber}
			{:else if columnId === 'name'}
				<strong>{leadName(act)}</strong>
			{:else if columnId === 'unit'}
				{unitOrOther(act)}
			{:else if columnId === 'action'}
				<Button
					size="lg"
					class="min-h-11 min-w-24"
					disabled={pending.busy}
					aria-busy={pending.is(`in:${act.id}`)}
					onclick={() => checkIn(act)}
				>
					Check in<span class="sr-only"> {actTitle(act)}</span>{#if pending.is(`in:${act.id}`)}<span
							class="sr-only"
						>
							(saving)
						</span>{/if}
				</Button>
			{/if}
		{/snippet}

		{#snippet expanded(act)}
			<dl class="grid gap-x-6 gap-y-2 sm:grid-cols-[max-content_1fr]">
				<dt class="font-bold">Performers</dt>
				<dd>
					{leadName(act)} (Lead){#each act.performers as performer, index (index)}, {leadName(
							performer
						)}{/each}
				</dd>
				<dt class="font-bold">Unit and Council</dt>
				<dd>{unitOrOther(act)} · {act.council}</dd>
			</dl>
		{/snippet}
	</DataTable>
{/if}

<h2 class="my-4">Checked in <span class="text-sm font-normal">(times in ET)</span></h2>
{#if runningOrder.length === 0}
	<p>No Acts are checked in.</p>
{/if}

<ol class="grid list-none gap-2 p-0">
	{#each runningOrder as act (act.id)}
		<li
			class="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-lg border bg-card px-4 py-3"
		>
			<div class="flex flex-wrap items-baseline gap-x-3">
				<span class="font-bold">#{act.stageNumber}</span>
				<strong>{leadName(act)}</strong>
				<span class="text-sm text-muted-foreground">
					Position {act.position}{act.position === 1 ? ' (On Stage)' : ''}
					· Checked in at {formatShortTime(act.checkedInAt!)}
				</span>
			</div>
			{#if !act.hasScorecard}
				<Button
					variant="outline"
					size="lg"
					class="min-h-11 min-w-24"
					disabled={pending.busy}
					aria-busy={pending.is(`undo:${act.id}`)}
					onclick={() => {
						undoing = act;
						undoOpen = true;
					}}
				>
					Undo<span class="sr-only">
						check-in of {actTitle(act)}
					</span>{#if pending.is(`undo:${act.id}`)}<span class="sr-only"> (saving)</span>{/if}
				</Button>
			{/if}
		</li>
	{/each}
</ol>

{#if toast}
	<div
		class="fixed right-4 bottom-4 left-4 mx-auto flex max-w-md items-center justify-between gap-4 rounded-lg border bg-popover px-4 py-3 text-popover-foreground shadow-lg"
		role="status"
	>
		<span>{toast.label}</span>
		<Button
			variant="outline"
			size="lg"
			class="min-h-11"
			disabled={pending.busy}
			aria-busy={pending.is(`undo:${toast.actId}`)}
			onclick={() => undo(toast!.actId)}
		>
			Undo{#if pending.is(`undo:${toast.actId}`)}<span class="sr-only"> (saving)</span>{/if}
		</Button>
	</div>
{/if}
