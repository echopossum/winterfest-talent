<script lang="ts">
	import {
		adminStatusLabel,
		adminStatusRank,
		formatPhone,
		formatStageNumber,
		formatTimestamp,
		leadName,
		statusHistory,
		unitOrOther
	} from '#lib/act-display.ts';
	import DataTable from '#lib/components/DataTable.svelte';
	import { Badge } from '#lib/components/ui/badge/index.ts';
	import { buttonVariants } from '#lib/components/ui/button/index.ts';
	import { enterArea } from '#lib/remote/account.remote.ts';
	import { getAllActs } from '#lib/remote/admin-acts.remote.ts';
	import type { ColumnDef } from '@tanstack/table-core';

	await enterArea('admin');

	const acts = await getAllActs();
	type AdminAct = (typeof acts)[number];

	const columns: ColumnDef<AdminAct>[] = [
		{ id: 'stageNumber', header: 'Stage Number', accessorFn: (act) => act.stageNumber },
		{ id: 'name', header: 'Lead Performer', accessorFn: (act) => leadName(act) },
		{ id: 'unit', header: 'Unit', accessorFn: (act) => unitOrOther(act) },
		{
			id: 'status',
			header: 'Status',
			accessorFn: (act) => adminStatusLabel(act),
			sortingFn: (a, b) => adminStatusRank(a.original) - adminStatusRank(b.original)
		},
		{
			id: 'others',
			meta: { hidden: true },
			accessorFn: (act) =>
				[act.council, act.unitNumber, ...act.performers.map(leadName)].filter(Boolean).join(' ')
		}
	];
</script>

<svelte:head>
	<title>Acts · Winterfest Talent Show</title>
</svelte:head>

<p><a href="/admin">← Admin</a></p>
<h1>Acts</h1>

<DataTable
	stageNumberColumn="stageNumber"
	data={acts}
	{columns}
	getRowId={(act) => act.id}
	filterLabel="Filter"
	filterPlaceholder="Stage Number, performer name, or unit number"
	emptyMessage="No Acts match."
>
	{#snippet cell(act, columnId)}
		{#if columnId === 'stageNumber'}
			<a href="/admin/acts/{act.id}">{formatStageNumber(act.stageNumber)}</a>
		{:else if columnId === 'name'}
			{leadName(act)}
		{:else if columnId === 'unit'}
			{unitOrOther(act)}
		{:else if columnId === 'status'}
			<Badge variant={act.status === 'withdrawn' ? 'destructive' : 'secondary'}>
				{adminStatusLabel(act)}
			</Badge>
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

			<dt class="font-bold">Contact</dt>
			<dd>
				<a href="mailto:{act.email}">{act.email}</a> ·
				<a href="tel:{act.phone}">{formatPhone(act.phone)}</a>
			</dd>

			<dt class="font-bold">Media Link</dt>
			<dd>
				{#if act.mediaLink}
					<a href={act.mediaLink} target="_blank" rel="noopener noreferrer">{act.mediaLink}</a>
				{:else}
					None
				{/if}
			</dd>

			<dt class="font-bold">History (times in ET)</dt>
			<dd>
				<ul>
					{#each statusHistory(act) as step (step.label)}
						<li>{step.label}: {formatTimestamp(step.at)}</li>
					{/each}
				</ul>
			</dd>
		</dl>
		<p class="mt-3 flex gap-2">
			<a href="/admin/acts/{act.id}" class={buttonVariants({ variant: 'outline', size: 'sm' })}>
				Details
			</a>
			<a
				href="/admin/acts/{act.id}/edit"
				class={buttonVariants({ variant: 'outline', size: 'sm' })}
			>
				Edit
			</a>
		</p>
	{/snippet}
</DataTable>
