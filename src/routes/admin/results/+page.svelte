<script lang="ts">
	import DataTable from '#lib/components/DataTable.svelte';
	import ResultScorecards from '#lib/components/ResultScorecards.svelte';
	import { Badge } from '#lib/components/ui/badge/index.ts';
	import { enterArea } from '#lib/remote/account.remote.ts';
	import { getResultsPage } from '#lib/remote/results.remote.ts';
	import { leadName } from '#lib/act-display.ts';
	import type { ColumnDef } from '@tanstack/table-core';

	await enterArea('admin');

	const { panelSize, shortCount, rows } = $derived(await getResultsPage());
	type ResultRow = (typeof rows)[number];

	const columns: ColumnDef<ResultRow>[] = [
		{ id: 'rank', header: 'Rank', accessorFn: (row) => row.rank },
		{ id: 'stageNumber', header: 'Stage Number', accessorFn: (row) => row.stageNumber },
		{ id: 'name', header: 'Lead Performer', accessorFn: (row) => leadName(row) },
		{ id: 'actScore', header: 'Act Score', accessorFn: (row) => row.actScore },
		{ id: 'scorecards', header: 'Scorecards', accessorFn: (row) => row.scorecardCount },
		{
			id: 'contact',
			header: 'Contact',
			enableSorting: false,
			accessorFn: (row) => (row.contact ? `${row.contact.email} ${row.contact.phone}` : '')
		}
	];
</script>

<svelte:head>
	<title>Results · Winterfest Talent Show</title>
</svelte:head>

<p><a href="/admin">Admin</a></p>
<h1>Results</h1>

{#if shortCount > 0}
	<p class="alert" role="alert">
		{shortCount}
		{shortCount === 1 ? 'Act is' : 'Acts are'} missing Scorecards. Check these before choosing Finalists.
	</p>
{:else if rows.length > 0}
	<p class="ok" role="status">Every Act has a Scorecard from every Judge.</p>
{/if}

<p>
	The Judging Panel has {panelSize}
	{panelSize === 1 ? 'Judge' : 'Judges'}. The top 5 Acts are the Finalists; Acts tied at the cut-off
	are all shown with contact details, and the team settles the tie.
</p>

{#if rows.length === 0}
	<p>There are no Acts yet.</p>
{:else}
	<DataTable
		data={rows}
		{columns}
		getRowId={(row) => row.id}
		filterLabel="Filter"
		filterPlaceholder="Stage Number or performer name"
		emptyMessage="No Acts match."
	>
		{#snippet cell(row, columnId)}
			{#if columnId === 'rank'}
				{row.rank}
				{#if row.tied}<strong>(tie)</strong>{/if}
			{:else if columnId === 'stageNumber'}
				{row.stageNumber}
			{:else if columnId === 'name'}
				{leadName(row)}
			{:else if columnId === 'actScore'}
				{row.actScore}
			{:else if columnId === 'scorecards'}
				{row.scorecardCount} of {panelSize}
				{#if row.short}<Badge variant="destructive">Short</Badge>{/if}
			{:else if columnId === 'contact' && row.contact}
				<a href="mailto:{row.contact.email}">{row.contact.email}</a>, {row.contact.phone}
			{/if}
		{/snippet}

		{#snippet expanded(row)}
			<svelte:boundary>
				<ResultScorecards actId={row.id} />
				{#snippet pending()}
					<p>Loading Scorecards…</p>
				{/snippet}
			</svelte:boundary>
		{/snippet}
	</DataTable>
{/if}

<style>
	.alert {
		padding: 0.75rem 1rem;
		border: 2px solid #b00020;
		background: #fdecea;
		color: #7a0016;
		font-weight: bold;
	}

	.ok {
		padding: 0.75rem 1rem;
		border: 2px solid #1b7f3b;
		background: #e8f5ec;
	}
</style>
